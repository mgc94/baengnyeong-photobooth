'use strict';

// Camera preview. Still capture, compositing and printing will be added later.
const state = { seconds: 5 };
const home = document.querySelector('#home');
const shoot = document.querySelector('#shoot');
const guide = document.querySelector('#guide-dialog');
const status = document.querySelector('#shoot-status');

// USB webcam preview: no microphone, no upload, no recording.
const panel = document.querySelector('#camera-panel');
const placeholder = document.createElement('div');
Object.assign(placeholder.style, {display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '13px'});
placeholder.append(...panel.childNodes);
panel.append(placeholder);
const cameraMessage = placeholder.querySelector('small');
const retry = document.createElement('button');
retry.type = 'button';
retry.className = 'button button-outline';
retry.style.color = 'inherit';
retry.textContent = '카메라 다시 연결';
retry.hidden = true;
placeholder.append(retry);
const video = document.createElement('video');
video.id = 'camera-preview';
video.autoplay = true;
video.muted = true;
video.playsInline = true;
video.setAttribute('aria-label', '실시간 웹캠 미리보기');
Object.assign(panel.style, {position: 'relative', overflow: 'hidden', minWidth: '0'});
Object.assign(video.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'contain', transform: 'scaleX(-1)'});
video.hidden = true;
panel.append(video);
let cameraStream = null;
let cameraVersion = 0;
let connecting = false;

function stopCamera() {
  cameraVersion++;
  connecting = false;
  if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
  cameraStream = null;
  video.srcObject = null;
  video.hidden = true;
  placeholder.hidden = false;
  retry.hidden = true;
}

async function startCamera() {
  if (connecting || cameraStream) return;
  const version = ++cameraVersion;
  connecting = true;
  retry.hidden = true;
  cameraMessage.textContent = '카메라 연결 중입니다. 카메라 사용 권한을 허용해 주세요.';
  status.textContent = '';
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('HTTPS 주소에서 접속해야 카메라를 사용할 수 있습니다.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false
    });
    // If the user returned home while permission was pending, release the device.
    if (version !== cameraVersion || shoot.hidden) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    cameraStream = stream;
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    if (version !== cameraVersion) return;
    placeholder.hidden = true;
    status.textContent = '카메라가 연결되었습니다.';
    stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => {
      if (version !== cameraVersion) return;
      stopCamera();
      cameraMessage.textContent = '카메라 연결이 끊어졌습니다. USB 연결을 확인해 주세요.';
      retry.hidden = false;
      status.textContent = '카메라 연결이 끊어졌습니다.';
    }));
  } catch (error) {
    if (version !== cameraVersion) return;
    stopCamera();
    const messages = {
      NotAllowedError: '카메라 사용 권한이 차단되었습니다. 브라우저의 사이트 권한을 확인해 주세요.',
      NotFoundError: '카메라를 찾을 수 없습니다. USB 웹캠 연결을 확인해 주세요.',
      NotReadableError: '카메라를 열 수 없습니다. 카메라 앱 등 다른 프로그램을 종료해 주세요.',
      OverconstrainedError: '카메라 설정이 지원되지 않습니다.'
    };
    cameraMessage.textContent = messages[error.name] || error.message || '카메라 연결에 실패했습니다.';
    status.textContent = cameraMessage.textContent;
    retry.hidden = false;
  } finally {
    if (version === cameraVersion) connecting = false;
  }
}
retry.addEventListener('click', startCamera);
window.addEventListener('pagehide', stopCamera);
window.addEventListener('pageshow', event => {
  if (event.persisted && !shoot.hidden) startCamera();
});


function renderScreen(focusHeading = false) {
  const isShooting = window.location.hash === '#shoot';
  home.hidden = isShooting;
  shoot.hidden = !isShooting;
  document.title = isShooting ? '촬영 준비 | 백령네컷' : '백령네컷 | PHOTO BOOTH';
  status.textContent = '';
  if (isShooting) startCamera();
  else stopCamera();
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
  status.textContent = cameraStream ? '카메라 연결 완료! 사진 4장 자동 촬영 기능은 다음 단계에서 추가됩니다.' : '먼저 카메라를 연결해 주세요.';
});
renderScreen();
