// 게임 화면(1280x720)을 브라우저 창 크기에 맞춰 비율을 유지한 채 확대/축소한다.
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

export function fitStage(stage) {
  const resize = () => {
    const scale = Math.min(
      window.innerWidth / STAGE_WIDTH,
      window.innerHeight / STAGE_HEIGHT,
    );
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  };
  window.addEventListener('resize', resize);
  resize();
}
