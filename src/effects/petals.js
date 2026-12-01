// 화면 위로 붉은 장미 꽃잎이 천천히 떨어지는 효과 (유리나의 상징: 붉은 장미)
import { STAGE_WIDTH, STAGE_HEIGHT } from '../systems/stage.js';

const COLORS = ['#7a0f1f', '#9b1426', '#b3203a', '#5e0a17'];

function createPetal(startAnywhere) {
  return {
    x: Math.random() * STAGE_WIDTH,
    y: startAnywhere ? Math.random() * STAGE_HEIGHT : -20 - Math.random() * 100,
    size: 6 + Math.random() * 8,
    speed: 0.35 + Math.random() * 0.6,
    sway: 0.6 + Math.random() * 1.2,
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    alpha: 0.55 + Math.random() * 0.4,
  };
}

export function startPetals(canvas, count = 28) {
  canvas.width = STAGE_WIDTH;
  canvas.height = STAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  const petals = Array.from({ length: count }, () => createPetal(true));
  let running = true;

  const draw = (time) => {
    if (!running) return;
    ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    for (const p of petals) {
      p.y += p.speed;
      p.x += Math.sin(time / 1400 + p.phase) * p.sway * 0.5;
      p.angle += p.spin;

      if (p.y > STAGE_HEIGHT + 20) Object.assign(p, createPetal(false));

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      // 꽃잎 모양: 한쪽이 뾰족한 타원
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.6, p.size * 0.7, p.size * 0.8, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.7, p.size * 0.8, -p.size * 0.9, -p.size * 0.6, 0, -p.size);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  return () => {
    running = false;
  };
}
