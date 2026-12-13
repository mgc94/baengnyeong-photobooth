# 백령네컷 · PHOTO BOOTH

학교 행사용 인생네컷 웹 프로그램의 초기 UI 버전입니다. HTML, CSS, JavaScript만 사용하며 외부 라이브러리 및 서버가 필요하지 않습니다.

## GitHub Pages 배포
1. GitHub에서 새 Repository를 생성합니다. 일반적인 무료 Pages 사용 환경에서는 Public으로 설정합니다.
2. `index.html`, `style.css`, `script.js`를 Repository 최상위 경로에 업로드하고 Commit합니다. 이 README도 함께 올려도 됩니다.
3. Settings → Pages → Build and deployment → Source: Deploy from a branch 를 선택합니다.
4. Branch를 `main` / `/(root)`로 선택하고 Save합니다. 기본 브랜치명이 다르다면 그 이름을 선택합니다.
5. 배포 완료 후 Pages 설정에 표시되는 주소로 접속합니다.

## 현재 기능
- 메인 화면과 반응형 레이아웃
- 촬영 시작 / 홈으로 이동, 브라우저 뒤로 가기
- 이용 방법 팝업
- 촬영 준비 화면, 촬영 간격 선택(3/5/10초, 기본 5초)
- 촬영하기 버튼의 미구현 안내

## 다음 개발 단계
- `navigator.mediaDevices.getUserMedia()` 웹캠 연결 및 좌우 반전
- 4회 자동 촬영, 카운트다운, 미리보기
- Canvas 사진 합성, PNG 프레임 선택, 1200×1800px 저장
- 인쇄 기능

현재는 웹캠에 접근하지 않고 사진을 촬영하거나 저장하지 않습니다. 실제 카메라를 연결할 때는 HTTPS(GitHub Pages) 또는 localhost에서 실행해야 합니다.

## 수정 위치
- 홈페이지 이름, 문구, 버튼: `index.html`
- 색상과 레이아웃: `style.css`의 `:root` 및 관련 선택자
- 화면 전환과 버튼 동작: `script.js`
