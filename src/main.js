import './style.css';
import { fitStage } from './systems/stage.js';
import { showTitle } from './scenes/title.js';
import { showGame } from './scenes/game.js';

const stage = document.getElementById('stage');

fitStage(stage);

// 화면 전환: 시작 화면 ↔ 게임 화면
function goTitle() {
  showTitle(stage, {
    onNewGame: () => goGame(null),
    onLoad: (save) => goGame(save),
  });
}

function goGame(save) {
  showGame(stage, { save, onExit: goTitle });
}

goTitle();
