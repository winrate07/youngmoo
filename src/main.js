import './style.css';
import { fitStage } from './systems/stage.js';
import { showTitle } from './scenes/title.js';

const stage = document.getElementById('stage');

fitStage(stage);
showTitle(stage);
