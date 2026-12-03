// 저장 / 불러오기 창 (세이브 슬롯 6칸). 시작 화면과 게임 화면이 함께 쓴다.
import { storage } from '../systems/storage.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function formatDate(time) {
  const d = new Date(time);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// layer: .modal-layer 요소, mode: 'save' | 'load'
// onPick(슬롯번호, 슬롯데이터) 는 칸을 눌렀을 때 불린다.
export function openSlots(layer, { mode, onPick, onClose }) {
  const saves = storage.getSaves();
  const isSave = mode === 'save';

  layer.innerHTML = `
    <div class="modal slots-modal" role="dialog" aria-modal="true">
      <h2 class="modal-title">${isSave ? '저장하기' : '불러오기'}</h2>
      <p class="modal-desc">${isSave ? '저장할 칸을 고르세요. 이미 있는 칸은 덮어씁니다.' : '이어서 할 기록을 고르세요.'}</p>
      <div class="slot-grid">
        ${saves
          .map(
            (s, i) => `
          <button class="slot" data-i="${i}" ${!isSave && !s ? 'disabled' : ''}>
            <span class="slot-no">${i + 1}</span>
            ${
              s
                ? `<span class="slot-chapter">${esc(s.chapter || '')}</span>
                   <span class="slot-text">${esc(s.preview || '')}</span>
                   <span class="slot-date">${formatDate(s.date)}</span>`
                : '<span class="slot-empty">빈 칸</span>'
            }
          </button>`,
          )
          .join('')}
      </div>
      <div class="modal-actions">
        <button type="button" class="btn ghost" data-close>닫기</button>
      </div>
    </div>`;

  layer.hidden = false;
  requestAnimationFrame(() => layer.classList.add('show'));

  const close = () => {
    layer.classList.remove('show');
    layer.hidden = true;
    layer.innerHTML = '';
    onClose?.();
  };

  layer.querySelector('[data-close]').addEventListener('click', close);
  layer.querySelectorAll('.slot').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.i);
      close();
      onPick(i, saves[i]);
    });
  });
  (layer.querySelector('.slot:not(:disabled)') || layer.querySelector('[data-close]')).focus();
  return close;
}
