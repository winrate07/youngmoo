import { defineConfig } from 'vite';

// GitHub Pages 주소가 https://winrate07.github.io/youngmoo/ 이므로
// 모든 파일 경로를 /youngmoo/ 기준으로 만든다.
// (내 컴퓨터에서 실행할 때도 http://localhost:5173/youngmoo/ 로 열린다)
export default defineConfig({
  base: '/youngmoo/',
});
