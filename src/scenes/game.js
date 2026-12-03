// 게임(대사·선택지) 화면 — 대본(src/story/script.js)을 한 줄씩 읽어 보여주는 엔진
//
// 조작: 클릭 / Space / Enter = 다음 대사, Esc = 창 닫기
// 메뉴: 로그 · 자동 · 스킵 · 저장 · 불러오기 · 타이틀
import { storage } from '../systems/storage.js';
import { SCRIPT } from '../story/script.js';
import { openSlots } from '../ui/slots.js';

const ASSET = import.meta.env.BASE_URL + 'assets/';

// 캐릭터 그림 (새 캐릭터는 여기에 추가)
const CHARACTERS = {
  yurina: 'title/yurina.png',
};

const BACKGROUNDS = ['black', 'theater', 'backstage', 'garden'];

// 대본의 이름표(label) 위치를 미리 찾아둔다
const LABELS = {};
SCRIPT.forEach((cmd, i) => {
  if (cmd.label) LABELS[cmd.label] = i;
});

export function showGame(stage, { save = null, onExit }) {
  const player = save?.player || storage.getPlayerName() || '당신';
  const state = save
    ? { ...save.state, vars: { ...save.state.vars } }
    : { index: 0, vars: {}, bg: 'black', chara: null, chapter: '' };

  stage.innerHTML = `
    <section class="game-screen">
      <div class="bg"></div>
      <img class="chara" alt="" draggable="false" />
      <div class="chapter-card" hidden><span class="chapter-text"></span></div>

      <div class="textbox">
        <div class="namebox" hidden></div>
        <p class="line"></p>
        <span class="next-mark">▼</span>
      </div>
      <div class="choices" hidden></div>

      <nav class="sys-menu" aria-label="게임 메뉴">
        <button data-act="log">로그</button>
        <button data-act="auto">자동</button>
        <button data-act="skip">스킵</button>
        <button data-act="save">저장</button>
        <button data-act="load">불러오기</button>
        <button data-act="title">타이틀</button>
      </nav>

      <div class="ending" hidden>
        <p class="ending-over">— Ending —</p>
        <h2 class="ending-name"></h2>
        <p class="ending-desc">막이 내립니다.</p>
        <button class="btn">타이틀로</button>
      </div>

      <div class="modal-layer" hidden></div>
      <div class="toast" role="status"></div>
    </section>`;

  const $ = (sel) => stage.querySelector(sel);
  const screen = $('.game-screen');
  const bgEl = $('.bg');
  const charaEl = $('.chara');
  const cardEl = $('.chapter-card');
  const textbox = $('.textbox');
  const namebox = $('.namebox');
  const lineEl = $('.line');
  const choicesEl = $('.choices');
  const endingEl = $('.ending');
  const modalLayer = $('.modal-layer');
  const toastEl = $('.toast');
  const autoBtn = $('[data-act="auto"]');
  const skipBtn = $('[data-act="skip"]');

  const log = []; // 지나간 대사 기록
  let typing = false;
  let fullText = '';
  let typeTimer = null;
  let waitTimer = null;
  let mode = null; // null | 'auto' | 'skip'
  let waitingChoice = false;
  let inCard = false;
  let ended = false;
  const listeners = new AbortController();

  const fill = (s) => String(s).replaceAll('{player}', player);

  // ---------- 화면 요소 ----------
  function setBg(name) {
    state.bg = BACKGROUNDS.includes(name) ? name : 'black';
    bgEl.className = `bg bg-${state.bg}`;
  }

  function setChara(id) {
    state.chara = id && CHARACTERS[id] ? id : null;
    if (state.chara) {
      charaEl.src = ASSET + CHARACTERS[state.chara];
      charaEl.classList.add('show');
    } else {
      charaEl.classList.remove('show');
    }
  }

  function applySet(set) {
    for (const [key, value] of Object.entries(set)) {
      state.vars[key] = (state.vars[key] || 0) + value;
    }
  }

  const passes = (cond) => Object.entries(cond).every(([k, v]) => (state.vars[k] || 0) >= v);

  function jumpTo(label) {
    if (!(label in LABELS)) {
      console.warn(`대본에 없는 이름표: ${label}`);
      state.index++;
      return;
    }
    state.index = LABELS[label];
  }

  // ---------- 대본 실행 ----------
  // 대사·선택지·장 카드·엔딩을 만날 때까지 명령을 차례로 실행한다.
  function run() {
    while (state.index < SCRIPT.length) {
      const cmd = SCRIPT[state.index];

      if (cmd.bg !== undefined) setBg(cmd.bg);
      if (cmd.hide) setChara(null);
      if (cmd.show !== undefined) setChara(cmd.show);
      if (cmd.set) applySet(cmd.set);

      if (cmd.if) {
        if (passes(cmd.if)) jumpTo(cmd.jump);
        else state.index++;
        continue;
      }
      if (cmd.chapter) {
        showChapter(cmd.chapter);
        return;
      }
      if (cmd.choice) {
        showChoices(cmd.choice);
        return;
      }
      if (cmd.end) {
        showEnding(cmd.end);
        return;
      }
      if (cmd.text !== undefined) {
        say(cmd.name, cmd.text);
        return;
      }
      if (cmd.jump) {
        jumpTo(cmd.jump);
        continue;
      }
      state.index++;
    }
    showEnding('');
  }

  function next() {
    state.index++;
    run();
  }

  // ---------- 대사 ----------
  function say(name, text) {
    const n = name ? fill(name) : '';
    fullText = fill(text);
    namebox.textContent = n;
    namebox.hidden = !n;
    textbox.classList.toggle('narration', !n);
    textbox.classList.remove('done');
    log.push({ name: n, text: fullText });
    if (log.length > 300) log.shift();

    clearInterval(typeTimer);
    const speed = storage.getSettings().textSpeed; // 0(느림) ~ 100(즉시)
    const delay = mode === 'skip' || speed >= 100 ? 0 : Math.round(70 - speed * 0.65);
    if (delay === 0) {
      finishTyping();
      return;
    }
    typing = true;
    let i = 0;
    lineEl.textContent = '';
    typeTimer = setInterval(() => {
      i++;
      lineEl.textContent = fullText.slice(0, i);
      if (i >= fullText.length) finishTyping();
    }, delay);
  }

  function finishTyping() {
    clearInterval(typeTimer);
    typing = false;
    lineEl.textContent = fullText;
    textbox.classList.add('done');
    scheduleNext();
  }

  // 자동 / 스킵 모드일 때 다음 대사로 넘어가는 예약
  function scheduleNext() {
    clearTimeout(waitTimer);
    if (mode === 'skip') waitTimer = setTimeout(advance, 70);
    else if (mode === 'auto') waitTimer = setTimeout(advance, 1400 + fullText.length * 45);
  }

  const blocked = () => ended || waitingChoice || inCard || !modalLayer.hidden;

  function advance() {
    if (blocked()) return;
    if (typing) {
      finishTyping();
      return;
    }
    next();
  }

  // ---------- 장 제목 카드 ----------
  function showChapter(title) {
    state.chapter = title;
    inCard = true;
    cardEl.querySelector('.chapter-text').textContent = title;
    cardEl.hidden = false;
    requestAnimationFrame(() => cardEl.classList.add('show'));
    clearTimeout(waitTimer);
    waitTimer = setTimeout(endChapter, mode === 'skip' ? 300 : 2600);
  }

  function endChapter() {
    if (!inCard) return;
    clearTimeout(waitTimer);
    inCard = false;
    cardEl.classList.remove('show');
    setTimeout(() => (cardEl.hidden = true), 500);
    next();
  }

  // ---------- 선택지 ----------
  function showChoices(options) {
    waitingChoice = true;
    setMode(null); // 선택지에서는 자동·스킵을 멈춘다
    choicesEl.innerHTML = options
      .map((o, i) => `<button class="choice" data-i="${i}"><span class="choice-rose">❦</span></button>`)
      .join('');
    choicesEl.querySelectorAll('.choice').forEach((btn, i) => {
      btn.append(fill(options[i].text));
      btn.addEventListener('click', () => pick(options[i]));
    });
    choicesEl.hidden = false;
    requestAnimationFrame(() => choicesEl.classList.add('show'));
    choicesEl.querySelector('.choice').focus({ preventScroll: true });
  }

  function pick(option) {
    waitingChoice = false;
    choicesEl.classList.remove('show');
    choicesEl.hidden = true;
    choicesEl.innerHTML = '';
    log.push({ name: '', text: `▶ ${fill(option.text)}`, choice: true });
    if (option.set) applySet(option.set);
    if (option.jump) {
      jumpTo(option.jump);
      run();
    } else {
      next();
    }
  }

  // ---------- 엔딩 ----------
  function showEnding(name) {
    ended = true;
    setMode(null);
    if (name) storage.addEnding(name);
    endingEl.querySelector('.ending-name').textContent = name || 'Fin';
    endingEl.hidden = false;
    requestAnimationFrame(() => endingEl.classList.add('show'));
    endingEl.querySelector('.btn').focus({ preventScroll: true });
  }
  endingEl.querySelector('.btn').addEventListener('click', exit);

  // ---------- 자동 / 스킵 ----------
  function setMode(m) {
    mode = m;
    autoBtn.classList.toggle('on', m === 'auto');
    skipBtn.classList.toggle('on', m === 'skip');
    clearTimeout(waitTimer);
    if (m && !typing && !blocked()) scheduleNext();
    if (m === 'skip' && typing) finishTyping();
  }

  // ---------- 저장 / 불러오기 / 로그 ----------
  function saveTo(i) {
    storage.setSave(i, {
      player,
      date: Date.now(),
      chapter: state.chapter,
      preview: fullText.slice(0, 40),
      state: { ...state, vars: { ...state.vars } },
    });
    toast(`${i + 1}번 칸에 저장했습니다.`);
  }

  function openLog() {
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    modalLayer.innerHTML = `
      <div class="modal log-modal" role="dialog" aria-modal="true">
        <h2 class="modal-title">로그</h2>
        <div class="log-list">
          ${
            log
              .map(
                (l) => `<div class="log-row${l.choice ? ' is-choice' : ''}">
                  <span class="log-name">${esc(l.name)}</span><span class="log-text">${esc(l.text)}</span></div>`,
              )
              .join('') || '<p class="modal-desc">아직 지나간 대사가 없습니다.</p>'
          }
        </div>
        <div class="modal-actions"><button class="btn ghost" data-close>닫기</button></div>
      </div>`;
    modalLayer.hidden = false;
    requestAnimationFrame(() => modalLayer.classList.add('show'));
    const list = modalLayer.querySelector('.log-list');
    list.scrollTop = list.scrollHeight;
    const btn = modalLayer.querySelector('[data-close]');
    btn.addEventListener('click', closeModal);
    btn.focus();
  }

  function closeModal() {
    modalLayer.classList.remove('show');
    modalLayer.hidden = true;
    modalLayer.innerHTML = '';
  }

  modalLayer.addEventListener('click', (e) => {
    if (e.target === modalLayer) closeModal();
  });

  // ---------- 메뉴 버튼 ----------
  screen.querySelector('.sys-menu').addEventListener('click', (e) => {
    const act = e.target.closest('button')?.dataset.act;
    if (!act) return;
    e.stopPropagation();
    if (act === 'log') openLog();
    else if (act === 'auto') setMode(mode === 'auto' ? null : 'auto');
    else if (act === 'skip') setMode(mode === 'skip' ? null : 'skip');
    else if (act === 'save') {
      if (ended) return toast('엔딩에서는 저장할 수 없습니다.');
      if (waitingChoice || inCard) return toast('대사가 나올 때 저장할 수 있습니다.');
      setMode(null);
      openSlots(modalLayer, { mode: 'save', onPick: (i) => saveTo(i) });
    } else if (act === 'load') {
      setMode(null);
      openSlots(modalLayer, {
        mode: 'load',
        onPick: (i, data) => {
          if (data) {
            cleanup();
            showGame(stage, { save: data, onExit });
          }
        },
      });
    } else if (act === 'title') exit();
  });

  // ---------- 클릭 / 키보드 ----------
  screen.addEventListener('click', (e) => {
    if (e.target.closest('.sys-menu, .choices, .modal-layer, .ending')) return;
    if (inCard) return endChapter();
    if (mode === 'skip') setMode(null);
    advance();
  });

  document.addEventListener(
    'keydown',
    (e) => {
      if (!modalLayer.hidden) {
        if (e.key === 'Escape') closeModal();
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        if (waitingChoice || ended) return; // 선택지·버튼은 기본 동작(누르기)에 맡긴다
        e.preventDefault();
        if (inCard) endChapter();
        else advance();
      }
    },
    { signal: listeners.signal },
  );

  // ---------- 알림 ----------
  let toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  function cleanup() {
    clearInterval(typeTimer);
    clearTimeout(waitTimer);
    clearTimeout(toastTimer);
    listeners.abort();
  }

  function exit() {
    cleanup();
    onExit();
  }

  // ---------- 시작 ----------
  setBg(state.bg);
  setChara(state.chara);
  if (save) toast('기록을 불러왔습니다.');
  run();
}
