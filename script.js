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


 // 카운트다운 및 사진 4장 자동 촬영 (v4)
const intervalButtons = document.querySelectorAll('[data-seconds]');
const captureButton = document.querySelector('#capture-button');
const slots = document.querySelectorAll('.capture-slots > div');
const progress = document.querySelector('.sidebar-title span');

state.photos = [];
let shooting = false;
let session = 0;

const countdown = document.createElement('div');

Object.assign(countdown.style, {
  position: 'absolute',
  inset: '0',
  display: 'grid',
  placeItems: 'center',
  fontSize: '120px',
  color: 'white',
  fontWeight: 'bold',
  zIndex: '10',
  textShadow: '0 2px 15px black',
  pointerEvents: 'none'
});

countdown.hidden = true;
panel.appendChild(countdown);

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// 촬영 간격 선택
intervalButtons.forEach(button => {
  button.addEventListener('click', () => {
    if (shooting) return;

    state.seconds = Number(button.dataset.seconds);

    intervalButtons.forEach(item => {
      item.setAttribute('aria-pressed', String(item === button));
    });

    status.textContent = `촬영 간격: ${state.seconds}초`;
  });
});

// 사진 초기화
function resetShots() {
  state.photos = [];

  slots.forEach((slot, i) => {
    slot.textContent = String(i + 1).padStart(2, '0');
  });

  progress.textContent = '0 / 4';
}

// 촬영 종료
function finishShooting() {
  shooting = false;
  countdown.hidden = true;
  captureButton.disabled = false;
  intervalButtons.forEach(button => button.disabled = false);

  captureButton.textContent = state.photos.length === 4
    ? '다시 촬영하기' : '촬영하기';
}

// 촬영 취소
function cancelShooting() {
  session++;
  resetShots();
  finishShooting();
}

window.addEventListener('hashchange', () => {
  if (location.hash !== '#shoot') cancelShooting();
});

window.addEventListener('pagehide', cancelShooting);

// 촬영 버튼
captureButton.addEventListener('click', async () => {

  if (shooting) return;

  if (!cameraStream || video.readyState < 2 || !video.videoWidth) {
    status.textContent = '카메라 연결을 먼저 확인해 주세요.';
    return;
  }

  const current = ++session;
  const cameraAtStart = cameraVersion;
  const seconds = state.seconds;

  resetShots();

  shooting = true;
  captureButton.disabled = true;
  captureButton.textContent = '촬영 중...';
  intervalButtons.forEach(button => button.disabled = true);

  try {

    // 총 4장 촬영
    for (let i = 0; i < 4; i++) {

      // 카운트다운
      for (let sec = seconds; sec > 0; sec--) {

        if (current !== session) return;

        countdown.hidden = false;
        countdown.textContent = sec;

        status.textContent = `${i + 1}번째 사진 촬영 준비`;

        await wait(1000);
      }

      if (current !== session) return;

      if (cameraAtStart !== cameraVersion || !cameraStream || video.readyState < 2) {
        throw new Error('카메라 연결이 끊어졌습니다.');
      }

      countdown.hidden = true;

      // 사진 촬영
      const canvas = document.createElement('canvas');

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const ctx = canvas.getContext('2d');

      // 좌우 반전
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);

      ctx.drawImage(video, 0, 0);

      const photo = canvas.toDataURL('image/jpeg', 0.95);

      state.photos.push(photo);

      // 오른쪽에 촬영 사진 표시
      const img = new Image();

      img.src = photo;
      img.alt = `${i + 1}번째 사진`;

      Object.assign(slots[i].style, {
        position: 'relative',
        overflow: 'hidden'
      });

      Object.assign(img.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        objectFit: 'contain'
      });

      slots[i].replaceChildren(img);

      progress.textContent = `${i + 1} / 4`;
    }

    status.textContent = '사진 4장 촬영 완료!';

  } catch (error) {

    status.textContent = error.message;

  } finally {

    if (current === session) finishShooting();

  }
});

renderScreen();

