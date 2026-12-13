'use strict';

const state = {
  seconds: 5,
  photos: [],
  frame: 'classic',
  stream: null,
  isShooting: false,
  sessionId: 0
};

const screens = {
  home: document.querySelector('#home'),
  shoot: document.querySelector('#shoot'),
  preview: document.querySelector('#preview')
};
const headings = {
  home: document.querySelector('#home-title'),
  shoot: document.querySelector('#shoot-title'),
  preview: document.querySelector('#preview-title')
};

const guide = document.querySelector('#guide-dialog');
const status = document.querySelector('#shoot-status');
const video = document.querySelector('#camera-video');
const cameraPlaceholder = document.querySelector('#camera-placeholder');
const countdown = document.querySelector('#countdown');
const flash = document.querySelector('#flash');
const shotProgress = document.querySelector('#shot-progress');
const captureSlots = [...document.querySelectorAll('#capture-slots > div')];
const intervalButtons = [...document.querySelectorAll('[data-seconds]')];
const captureButton = document.querySelector('#capture-button');
const previewButton = document.querySelector('#go-preview-button');
const resetButton = document.querySelector('#reset-button');
const frameButtons = [...document.querySelectorAll('.frame-option')];
const resultCanvas = document.querySelector('#result-canvas');
const resultPreview = document.querySelector('#result-preview');

function renderScreen(focusHeading = false) {
  const hash = window.location.hash.replace('#', '') || 'home';
  const current = ['home', 'shoot', 'preview'].includes(hash) ? hash : 'home';

  Object.entries(screens).forEach(([key, element]) => {
    element.hidden = key !== current;
  });

  const titles = {
    home: '백령네컷 | PHOTO BOOTH',
    shoot: '촬영 준비 | 백령네컷',
    preview: '결과물 미리보기 | 백령네컷'
  };
  document.title = titles[current];

  if (current === 'shoot') ensureCamera();
  if (current !== 'shoot') stopPendingCountdownOnly();

  if (focusHeading) {
    headings[current].focus({ preventScroll: true });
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
document.querySelector('#back-to-shoot-button').addEventListener('click', () => navigate('shoot'));
document.querySelector('#retake-button').addEventListener('click', () => {
  resetShots();
  navigate('shoot');
});

// Guide dialog
[...document.querySelectorAll('[data-guide]')].forEach(button => button.addEventListener('click', () => guide.showModal()));
['#close-guide', '#confirm-guide'].forEach(selector => {
  document.querySelector(selector).addEventListener('click', () => guide.close());
});
guide.addEventListener('click', event => {
  if (event.target === guide) {
    const rect = guide.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) guide.close();
  }
});

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function ensureCamera() {
  if (state.stream) return;

  try {
    status.textContent = '카메라를 연결하는 중입니다...';
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1080 },
        height: { ideal: 1440 },
        facingMode: 'user'
      },
      audio: false
    });

    video.srcObject = state.stream;
    await video.play();
    cameraPlaceholder.hidden = true;
    status.textContent = '카메라가 연결되었습니다. 촬영 간격을 선택한 뒤 촬영해 주세요.';
  } catch (error) {
    cameraPlaceholder.hidden = false;
    status.textContent = '카메라 연결에 실패했습니다. 브라우저 권한을 확인해 주세요.';
    console.error(error);
  }
}

function stopCamera() {
  if (!state.stream) return;
  state.stream.getTracks().forEach(track => track.stop());
  state.stream = null;
  video.srcObject = null;
  cameraPlaceholder.hidden = false;
}

function stopPendingCountdownOnly() {
  state.sessionId += 1;
  state.isShooting = false;
  countdown.hidden = true;
  flash.hidden = true;
  captureButton.disabled = false;
  intervalButtons.forEach(button => button.disabled = false);
}

function resetShots() {
  state.photos = [];
  state.sessionId += 1;
  state.isShooting = false;
  shotProgress.textContent = '0 / 4';
  previewButton.disabled = true;
  captureButton.disabled = false;
  captureButton.textContent = '촬영하기';
  intervalButtons.forEach(button => button.disabled = false);
  countdown.hidden = true;
  flash.hidden = true;
  resultPreview.hidden = true;

  captureSlots.forEach((slot, index) => {
    slot.replaceChildren(document.createTextNode(String(index + 1).padStart(2, '0')));
  });

  status.textContent = '초기화되었습니다. 다시 촬영할 수 있어요.';
}

intervalButtons.forEach(button => {
  button.addEventListener('click', () => {
    if (state.isShooting) return;
    state.seconds = Number(button.dataset.seconds);
    intervalButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    status.textContent = `촬영 간격을 ${state.seconds}초로 설정했습니다.`;
  });
});

resetButton.addEventListener('click', resetShots);

async function flashEffect() {
  flash.hidden = false;
  await wait(140);
  flash.hidden = true;
}

function updateShotSlot(index, dataUrl) {
  const img = new Image();
  img.src = dataUrl;
  img.alt = `${index + 1}번째 사진`;
  captureSlots[index].replaceChildren(img);
  shotProgress.textContent = `${index + 1} / 4`;
}

function captureCurrentFrame() {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');

  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL('image/jpeg', 0.96);
}

captureButton.addEventListener('click', async () => {
  if (state.isShooting) return;
  if (!state.stream || video.readyState < 2 || !video.videoWidth) {
    status.textContent = '카메라가 아직 준비되지 않았습니다. 잠시 후 다시 시도해 주세요.';
    await ensureCamera();
    return;
  }

  resetShots();
  state.isShooting = true;
  const session = ++state.sessionId;
  captureButton.disabled = true;
  captureButton.textContent = '촬영 중...';
  intervalButtons.forEach(button => button.disabled = true);

  try {
    for (let i = 0; i < 4; i += 1) {
      for (let sec = state.seconds; sec > 0; sec -= 1) {
        if (session !== state.sessionId) return;
        countdown.textContent = String(sec);
        countdown.hidden = false;
        status.textContent = `${i + 1}번째 사진 촬영 준비 중...`;
        await wait(1000);
      }

      if (session !== state.sessionId) return;
      countdown.hidden = true;
      await flashEffect();

      const photo = captureCurrentFrame();
      state.photos.push(photo);
      updateShotSlot(i, photo);
      status.textContent = `${i + 1}번째 사진 촬영 완료`;
      await wait(250);
    }

    previewButton.disabled = false;
    captureButton.textContent = '다시 촬영하기';
    captureButton.disabled = false;
    state.isShooting = false;
    intervalButtons.forEach(button => button.disabled = false);
    status.textContent = '사진 4장 촬영이 완료되었습니다. 결과물 보기를 눌러 합성해 보세요.';
  } catch (error) {
    captureButton.disabled = false;
    captureButton.textContent = '촬영하기';
    state.isShooting = false;
    intervalButtons.forEach(button => button.disabled = false);
    status.textContent = '촬영 중 오류가 발생했습니다. 다시 시도해 주세요.';
    console.error(error);
  }
});

previewButton.addEventListener('click', () => {
  if (state.photos.length !== 4) {
    status.textContent = '먼저 사진 4장을 모두 촬영해 주세요.';
    return;
  }
  composeResult();
  navigate('preview');
});

frameButtons.forEach(button => {
  button.addEventListener('click', () => {
    state.frame = button.dataset.frame;
    frameButtons.forEach(item => item.classList.toggle('is-active', item === button));
    if (state.photos.length === 4) composeResult();
  });
});

function getFrameTheme(frame) {
  const themes = {
    classic: {
      outer: '#ffffff',
      inner: '#ffffff',
      accent: '#ddd3cb',
      title: '#5f4c42',
      caption: '#806a5c'
    },
    sky: {
      outer: '#ffffff',
      inner: '#d8f3fa',
      accent: '#7ec9de',
      title: '#356171',
      caption: '#547886'
    },
    peach: {
      outer: '#ffffff',
      inner: '#fff1ea',
      accent: '#efbfae',
      title: '#754739',
      caption: '#94675b'
    }
  };
  return themes[frame] || themes.classic;
}

async function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function composeResult() {
  if (state.photos.length !== 4) return;

  const ctx = resultCanvas.getContext('2d');
  const theme = getFrameTheme(state.frame);
  const width = resultCanvas.width;
  const height = resultCanvas.height;

  ctx.clearRect(0, 0, width, height);

  // background card
  ctx.fillStyle = '#efe7df';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-4 * Math.PI / 180);
  ctx.fillStyle = theme.outer;
  roundRect(ctx, -340, -790, 680, 1580, 18);
  ctx.fill();
  ctx.strokeStyle = '#d4c7bb';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = theme.inner;
  roundRect(ctx, -288, -706, 576, 1158, 8);
  ctx.fill();

  const positions = [
    { x: -276, y: -694, w: 270, h: 558 },
    { x: 6, y: -694, w: 270, h: 558 },
    { x: -276, y: -124, w: 270, h: 558 },
    { x: 6, y: -124, w: 270, h: 558 }
  ];

  const images = await Promise.all(state.photos.map(loadImage));

  for (let i = 0; i < 4; i += 1) {
    drawCoverImage(ctx, images[i], positions[i]);
  }

  ctx.fillStyle = theme.accent;
  ctx.fillRect(-288, 484, 576, 198);

  ctx.fillStyle = theme.title;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Pretendard, Noto Sans KR, sans-serif';
  ctx.fillText('백령네컷', 0, 560);
  ctx.font = '28px Pretendard, Noto Sans KR, sans-serif';
  ctx.fillStyle = theme.caption;
  ctx.fillText('BAENGNYEONG PHOTO BOOTH', 0, 612);
  ctx.font = '24px Pretendard, Noto Sans KR, sans-serif';
  const today = new Date();
  const stamp = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
  ctx.fillText(stamp, 0, 650);
  ctx.restore();

  resultPreview.src = resultCanvas.toDataURL('image/png');
  resultPreview.hidden = false;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawCoverImage(ctx, image, rect) {
  const { x, y, w, h } = rect;
  const imageRatio = image.width / image.height;
  const rectRatio = w / h;

  let drawWidth;
  let drawHeight;
  let offsetX;
  let offsetY;

  if (imageRatio > rectRatio) {
    drawHeight = h;
    drawWidth = h * imageRatio;
    offsetX = x - (drawWidth - w) / 2;
    offsetY = y;
  } else {
    drawWidth = w;
    drawHeight = w / imageRatio;
    offsetX = x;
    offsetY = y - (drawHeight - h) / 2;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();
}

document.querySelector('#download-button').addEventListener('click', async () => {
  if (state.photos.length !== 4) return;
  await composeResult();
  const link = document.createElement('a');
  link.href = resultCanvas.toDataURL('image/png');
  link.download = 'baengnyeong-photo-booth.png';
  link.click();
});

window.addEventListener('beforeunload', stopCamera);
renderScreen();
