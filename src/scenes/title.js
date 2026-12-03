// 시작(타이틀) 화면
// 흐름: 닫힌 커튼 + "클릭하여 시작" → 커튼이 열림 → 제목과 메뉴가 나타남
import { startPetals } from '../effects/petals.js';
import { storage } from '../systems/storage.js';
import { openSlots } from '../ui/slots.js';

const ASSET = import.meta.env.BASE_URL + 'assets/';

const MENU = [
  { id: 'new', label: '새로 시작', sub: 'New Game' },
  { id: 'continue', label: '이어하기', sub: 'Continue' },
  { id: 'gallery', label: '갤러리', sub: 'Gallery' },
  { id: 'settings', label: '설정', sub: 'Settings' },
];

// 깨진 시계 장식 (로마 숫자 시계판 + 금 간 자국)
function clockSvg() {
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const labels = numerals
    .map((n, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const x = 280 + Math.cos(a) * 218;
      const y = 280 + Math.sin(a) * 218;
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${n}</text>`;
    })
    .join('');
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2;
    const r1 = i % 5 === 0 ? 236 : 244;
    return `<line x1="${(280 + Math.cos(a) * r1).toFixed(1)}" y1="${(280 + Math.sin(a) * r1).toFixed(1)}" x2="${(280 + Math.cos(a) * 252).toFixed(1)}" y2="${(280 + Math.sin(a) * 252).toFixed(1)}"/>`;
  }).join('');

  return `
    <svg class="clock" viewBox="0 0 560 560" aria-hidden="true">
      <circle cx="280" cy="280" r="270" class="ring"/>
      <circle cx="280" cy="280" r="190" class="ring thin"/>
      <g class="ticks">${ticks}</g>
      <g class="numerals">${labels}</g>
      <path class="crack" d="M300 40 L286 120 L310 168 L272 236 L296 300 L258 372"/>
      <g class="hand hour"><line x1="280" y1="280" x2="280" y2="170"/></g>
      <g class="hand minute"><line x1="280" y1="280" x2="280" y2="110"/></g>
      <circle cx="280" cy="280" r="7" class="pin"/>
    </svg>`;
}

// onNewGame(): 새로 시작, onLoad(세이브): 이어하기
export function showTitle(stage, { onNewGame, onLoad }) {
  stage.innerHTML = `
    <section class="title-screen is-closed">
      <div class="title-bg"></div>
      ${clockSvg()}
      <img class="heroine" src="${ASSET}title/yurina.png" alt="유리나" draggable="false" />
      <canvas class="petals"></canvas>
      <div class="vignette"></div>

      <div class="title-left">
      <header class="title-block">
        <p class="overline">A Visual Novel</p>
        <h1 class="logo">The Last Waltz</h1>
        <div class="divider"><span></span>❦<span></span></div>
        <p class="subtitle">영원한 무대</p>
      </header>

      <nav class="menu" aria-label="메인 메뉴">
        ${MENU.map(
          (m) => `
          <button class="menu-item" data-id="${m.id}">
            <span class="menu-rose">❦</span>
            <span class="menu-label">${m.label}</span>
            <span class="menu-sub">${m.sub}</span>
          </button>`,
        ).join('')}
      </nav>
      </div>

      <p class="quote">「…또, 시작이네요. 이번엔 어떤 무대일까요?」</p>
      <p class="version">v0.2.0</p>

      <div class="curtain left"></div>
      <div class="curtain right"></div>
      <div class="valance"></div>

      <button class="press-start">
        <span class="press-logo">The Last Waltz</span>
        <span class="press-hint">클릭하여 막을 올리기</span>
      </button>

      <div class="modal-layer" hidden></div>
      <div class="toast" role="status"></div>
    </section>`;

  const screen = stage.querySelector('.title-screen');
  const pressStart = screen.querySelector('.press-start');
  const buttons = [...screen.querySelectorAll('.menu-item')];
  const modalLayer = screen.querySelector('.modal-layer');
  const toastEl = screen.querySelector('.toast');

  const stopPetals = startPetals(screen.querySelector('.petals'));
  const listeners = new AbortController();

  // 다른 화면으로 넘어갈 때 효과와 키보드 연결을 정리한다
  function leave() {
    stopPetals();
    listeners.abort();
  }

  // 저장된 게임이 없으면 '이어하기'를 비활성화
  const continueBtn = buttons.find((b) => b.dataset.id === 'continue');
  if (!storage.hasAnySave()) continueBtn.disabled = true;

  // ---------- 커튼 열기 ----------
  let opened = false;
  const openCurtain = () => {
    if (opened) return;
    opened = true;
    screen.classList.remove('is-closed');
    screen.classList.add('is-open');
    setTimeout(() => focusItem(0), 1900);
  };
  pressStart.addEventListener('click', openCurtain);

  // ---------- 메뉴 선택 (마우스 + 키보드) ----------
  let selected = 0;
  const enabled = () => buttons.filter((b) => !b.disabled);

  function focusItem(index) {
    const list = enabled();
    selected = (index + list.length) % list.length;
    list[selected].focus({ preventScroll: true });
  }

  buttons.forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      if (!btn.disabled) focusItem(enabled().indexOf(btn));
    });
    btn.addEventListener('click', () => onSelect(btn.dataset.id));
  });

  document.addEventListener('keydown', (e) => {
    if (!opened) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCurtain();
      }
      return;
    }
    if (!modalLayer.hidden) {
      if (e.key === 'Escape') closeModal();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusItem(selected + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusItem(selected - 1);
    }
  }, { signal: listeners.signal });

  function onSelect(id) {
    if (id === 'new') openNameModal();
    else if (id === 'continue') {
      lastFocus = document.activeElement;
      openSlots(modalLayer, {
        mode: 'load',
        onPick: (i, data) => {
          if (!data) return;
          leave();
          onLoad(data);
        },
      });
    }
    else if (id === 'gallery') openGalleryModal();
    else if (id === 'settings') openSettingsModal();
  }

  // ---------- 알림 ----------
  let toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  // ---------- 창(모달) ----------
  let lastFocus = null;
  function openModal(html) {
    lastFocus = document.activeElement;
    modalLayer.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
    modalLayer.hidden = false;
    requestAnimationFrame(() => modalLayer.classList.add('show'));
    modalLayer.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
    return modalLayer.querySelector('.modal');
  }

  function closeModal() {
    modalLayer.classList.remove('show');
    modalLayer.hidden = true;
    modalLayer.innerHTML = '';
    lastFocus?.focus({ preventScroll: true });
  }

  modalLayer.addEventListener('click', (e) => {
    if (e.target === modalLayer) closeModal();
  });

  // 새로 시작: 주인공 이름 입력 (고정 이름 없음)
  function openNameModal() {
    const modal = openModal(`
      <h2 class="modal-title">당신의 이름은?</h2>
      <p class="modal-desc">무대 위에서 불릴 이름을 적어주세요.</p>
      <form class="name-form">
        <input class="name-input" type="text" maxlength="8" placeholder="이름 (최대 8자)" autocomplete="off" />
        <p class="form-error" aria-live="polite"></p>
        <div class="modal-actions">
          <button type="button" class="btn ghost" data-close>취소</button>
          <button type="submit" class="btn">막을 올린다</button>
        </div>
      </form>`);

    const input = modal.querySelector('.name-input');
    const error = modal.querySelector('.form-error');
    input.value = storage.getPlayerName();
    input.focus();

    modal.querySelector('.name-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) {
        error.textContent = '이름을 입력해주세요.';
        input.focus();
        return;
      }
      storage.setPlayerName(name);
      closeModal();
      leave();
      onNewGame();
    });
  }

  // 설정: 배경음 / 효과음 / 글자 속도
  function openSettingsModal() {
    const s = storage.getSettings();
    const row = (key, label) => `
      <label class="setting-row">
        <span class="setting-label">${label}</span>
        <input type="range" min="0" max="100" step="5" value="${s[key]}" data-key="${key}" />
        <span class="setting-value">${s[key]}</span>
      </label>`;

    const modal = openModal(`
      <h2 class="modal-title">설정</h2>
      ${row('bgm', '배경음')}
      ${row('se', '효과음')}
      ${row('textSpeed', '글자 속도')}
      <div class="modal-actions">
        <button type="button" class="btn" data-close>닫기</button>
      </div>`);

    modal.querySelectorAll('input[type="range"]').forEach((slider) => {
      slider.addEventListener('input', () => {
        s[slider.dataset.key] = Number(slider.value);
        slider.nextElementSibling.textContent = slider.value;
        storage.setSettings(s);
      });
    });
    modal.querySelector('input').focus();
  }

  // 갤러리: 엔딩을 보면 열리는 CG 칸
  function openGalleryModal() {
    const seen = storage.getEndings();
    const modal = openModal(`
      <h2 class="modal-title">갤러리</h2>
      <p class="modal-desc">엔딩을 보면 장면이 열립니다.</p>
      <div class="gallery-grid">
        ${['첫 만남', '장미 정원', '진짜 이야기', '커튼콜']
          .map((t) =>
            seen.includes(t)
              ? `<div class="gallery-cell unlocked"><span class="lock">❦</span><span class="cell-name">${t}</span></div>`
              : `<div class="gallery-cell"><span class="lock">?</span><span class="cell-name">${t}</span></div>`,
          )
          .join('')}
      </div>
      <div class="modal-actions">
        <button type="button" class="btn" data-close>닫기</button>
      </div>`);
    modal.querySelector('[data-close]').focus();
  }
}
