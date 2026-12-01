# The Last Waltz : 영원한 무대

반복되는 연극 속, 우연히 무대에 들어온 피아니스트가 무대 끝에서 기다리는 소녀 유리나를 만나는 PC 웹 비주얼 노벨(미소녀 연애 시뮬레이션)입니다.

**플레이하기**: https://winrate07.github.io/youngmoo/

## 현재 진행 상황 (v0.1.0)

- [x] 시작 화면: 커튼이 열리는 연출, 제목, 메뉴(새로 시작 / 이어하기 / 갤러리 / 설정)
- [x] 주인공 이름 입력
- [x] 설정 저장 (배경음 · 효과음 · 글자 속도)
- [ ] 대사 · 선택지 엔진
- [ ] 프롤로그 ~ 3막, 엔딩 3종

## 내 컴퓨터에서 실행하기

[Node.js](https://nodejs.org) 를 설치한 뒤 터미널에서:

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:5173/youngmoo/ 를 엽니다.

## 폴더 구조

```
public/assets/   그림·소리 파일 (title/yurina.png 등)
src/main.js      게임 시작점
src/scenes/      화면별 코드 (title.js = 시작 화면)
src/systems/     화면 크기 맞추기, 저장 기능
src/effects/     장미 꽃잎 등 연출 효과
src/style.css    디자인
```

## 기술

- 직접 만든 웹 비주얼 노벨 엔진 (JavaScript, Vite)
- GitHub Actions 로 `main` 에 올리면 GitHub Pages 에 자동 배포

---

기획 · 시나리오 · 아트: winrate07 · 코드: Claude 와 협업
