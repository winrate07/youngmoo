// 브라우저에 설정과 세이브 데이터를 저장한다.
// 일부 환경(시크릿 모드 등)에서는 저장소를 쓸 수 없으므로 실패해도 게임이 멈추지 않게 한다.
const PREFIX = 'tlw:';
export const SLOT_COUNT = 6;

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* 저장할 수 없는 환경이면 무시 */
  }
}

const DEFAULT_SETTINGS = { bgm: 70, se: 80, textSpeed: 50 };

export const storage = {
  getSettings: () => ({ ...DEFAULT_SETTINGS, ...read('settings', {}) }),
  setSettings: (settings) => write('settings', settings),

  getPlayerName: () => read('playerName', ''),
  setPlayerName: (name) => write('playerName', name),

  // 세이브 슬롯 6개 (빈 칸은 null)
  getSaves: () => {
    const saves = read('saves', []);
    return Array.from({ length: SLOT_COUNT }, (_, i) => saves[i] || null);
  },
  setSave: (index, data) => {
    const saves = storage.getSaves();
    saves[index] = data;
    write('saves', saves);
  },
  // 세이브 슬롯 6개 중 하나라도 있으면 '이어하기'를 활성화한다.
  hasAnySave: () => read('saves', []).some(Boolean),

  // 본 엔딩 목록 (갤러리 열기용)
  getEndings: () => read('endings', []),
  addEnding: (name) => {
    const endings = read('endings', []);
    if (!endings.includes(name)) write('endings', [...endings, name]);
  },
};
