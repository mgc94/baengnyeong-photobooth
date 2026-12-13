'use strict';

// Initial UI only. Camera capture, compositing and printing will be added later.
const state = { seconds: 5 };
const home = document.querySelector('#home');
const shoot = document.querySelector('#shoot');
const guide = document.querySelector('#guide-dialog');
const status = document.querySelector('#shoot-status');

function renderScreen(focusHeading = false) {
  const isShooting = window.location.hash === '#shoot';
  home.hidden = isShooting;
  shoot.hidden = !isShooting;
  document.title = isShooting ? '촬영 준비 | 백령네컷' : '백령네컷 | PHOTO BOOTH';
  status.textContent = '';
  if (focusHeading) {
    document.querySelector(isShooting ? '#shoot-title' : '#home-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
function navigate(screen) {
  if (window.location.hash === `#${screen}`) renderScreen(true);
  else window.location.hash = screen;
}
window.addEventListener('hashchange', () => renderScreen(true));
document.querySelector('#start-button').addEventListener('click', () => navigate('shoot'));
document.querySelector('#home-button').addEventListener('click', () => navigate('home'));

// The native dialog supports Escape and restores keyboard focus on close.
document.querySelectorAll('[data-guide]').forEach(button => {
  button.addEventListener('click', () => guide.showModal());
});
['#close-guide', '#confirm-guide'].forEach(selector => {
  document.querySelector(selector).addEventListener('click', () => guide.close());
});
guide.addEventListener('click', event => {
  if (event.target === guide) {
    const rect = guide.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) guide.close();
  }
});

// Store the interval choice for the future automatic capture sequence.
const intervalButtons = document.querySelectorAll('[data-seconds]');
intervalButtons.forEach(button => {
  button.addEventListener('click', () => {
    state.seconds = Number(button.dataset.seconds);
    intervalButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    status.textContent = `촬영 간격을 ${state.seconds}초로 설정했습니다.`;
  });
});
document.querySelector('#capture-button').addEventListener('click', () => {
  status.textContent = '현재는 화면 구현 단계입니다. 웹캠 촬영 기능은 아직 연결되지 않았습니다.';
});
renderScreen();
