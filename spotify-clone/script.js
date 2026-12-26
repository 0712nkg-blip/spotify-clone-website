/* ==================================================
   Spotify Clone — player functionality
   Play/pause, next/prev, seek, volume, shuffle, repeat, like
   ================================================== */

// NOTE: No actual song audio files were provided in the project,
// so each track below is wired to a free demo track (SoundHelix)
// purely so playback actually works end to end. Swap `src` for
// your own mp3 files whenever you have them — everything else
// (play/pause, seek bar, next/prev, volume) will keep working
// exactly the same way.
const DEMO_TRACKS = [
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
];

// ---------- Build the playlist from the "Recently Played" cards ----------
const cardEls = document.querySelectorAll('#recently-played .card');
const playlist = Array.from(cardEls).map((card, i) => ({
  title: card.querySelector('.card-title').textContent.trim(),
  artist: card.querySelector('.card-info').textContent.trim(),
  img: card.querySelector('.card-img').getAttribute('src').trim(),
  src: DEMO_TRACKS[i % DEMO_TRACKS.length],
  el: card,
}));

let currentIndex = 0;
let isPlaying = false;
let isShuffle = false;
let isRepeat = false;

// ---------- Elements ----------
const audio = document.getElementById('audio-player');
const playBtn = document.getElementById('play-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const shuffleBtn = document.getElementById('shuffle-btn');
const repeatBtn = document.getElementById('repeat-btn');
const progressBar = document.getElementById('progress-bar');
const currTimeEl = document.getElementById('curr-time');
const tolTimeEl = document.getElementById('tol-time');
const volumeSlider = document.getElementById('volume-slider');
const volumeIcon = document.getElementById('volume-icon');
const likeBtn = document.getElementById('like-btn');
const nowImg = document.getElementById('now-playing-img');
const nowTitle = document.getElementById('now-playing-title');
const nowArtist = document.getElementById('now-playing-artist');

const PLAY_ICON = './assets/player_icon3.png';
// Simple inline pause icon (two white bars) generated as a data URI,
// since the project only shipped a single play-triangle asset.
const PAUSE_ICON = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 101 100"><circle cx="50" cy="50" r="50" fill="white"/><rect x="30" y="28" width="14" height="44" fill="black"/><rect x="58" y="28" width="14" height="44" fill="black"/></svg>'
);

const formatTime = (seconds) => {
  if (!isFinite(seconds)) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

// ---------- Load & play a track ----------
const loadTrack = (index, autoplay = true) => {
  currentIndex = (index + playlist.length) % playlist.length;
  const track = playlist[currentIndex];

  audio.src = track.src;
  nowImg.src = track.img;
  nowTitle.textContent = track.title;
  nowArtist.textContent = track.artist;

  cardEls.forEach(c => c.classList.remove('playing'));
  track.el.classList.add('playing');

  if (autoplay) {
    audio.play().catch(() => {});
  }
};

const setPlayingUI = (playing) => {
  isPlaying = playing;
  playBtn.src = playing ? PAUSE_ICON : PLAY_ICON;
  playBtn.title = playing ? 'Pause' : 'Play';
};

const togglePlay = () => {
  if (audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
};

const playNext = () => {
  const nextIndex = isShuffle
    ? Math.floor(Math.random() * playlist.length)
    : currentIndex + 1;
  loadTrack(nextIndex);
};

const playPrev = () => {
  // if more than 3s into the song, restart it instead of going back a track
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  loadTrack(currentIndex - 1);
};

// ---------- Wire up controls ----------
playBtn.addEventListener('click', togglePlay);
nextBtn.addEventListener('click', playNext);
prevBtn.addEventListener('click', playPrev);

shuffleBtn.addEventListener('click', () => {
  isShuffle = !isShuffle;
  shuffleBtn.classList.toggle('active-toggle', isShuffle);
});

repeatBtn.addEventListener('click', () => {
  isRepeat = !isRepeat;
  repeatBtn.classList.toggle('active-toggle', isRepeat);
});

likeBtn.addEventListener('click', () => {
  likeBtn.classList.toggle('liked');
  likeBtn.classList.toggle('fa-regular', !likeBtn.classList.contains('liked'));
  likeBtn.classList.toggle('fa-solid', likeBtn.classList.contains('liked'));
});

// Click any card in Recently Played to play it
cardEls.forEach((card, i) => {
  card.addEventListener('click', () => loadTrack(i));
});

// ---------- Audio element events ----------
audio.addEventListener('play', () => setPlayingUI(true));
audio.addEventListener('pause', () => setPlayingUI(false));

audio.addEventListener('loadedmetadata', () => {
  tolTimeEl.textContent = formatTime(audio.duration);
  progressBar.max = Math.floor(audio.duration) || 100;
});

audio.addEventListener('timeupdate', () => {
  currTimeEl.textContent = formatTime(audio.currentTime);
  if (!progressBar.dragging) {
    progressBar.value = audio.currentTime;
  }
});

audio.addEventListener('ended', () => {
  if (isRepeat) {
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } else {
    playNext();
  }
});

// ---------- Seek bar ----------
progressBar.addEventListener('input', () => {
  progressBar.dragging = true;
  currTimeEl.textContent = formatTime(progressBar.value);
});
progressBar.addEventListener('change', () => {
  audio.currentTime = Number(progressBar.value);
  progressBar.dragging = false;
});

// ---------- Volume ----------
volumeSlider.addEventListener('input', () => {
  audio.volume = volumeSlider.value / 100;
  updateVolumeIcon();
});

const updateVolumeIcon = () => {
  const v = audio.volume;
  volumeIcon.className = v === 0
    ? 'fa-solid fa-volume-xmark'
    : v < 0.5
      ? 'fa-solid fa-volume-low'
      : 'fa-solid fa-volume-high';
};

let lastVolume = 0.7;
volumeIcon.addEventListener('click', () => {
  if (audio.volume > 0) {
    lastVolume = audio.volume;
    audio.volume = 0;
    volumeSlider.value = 0;
  } else {
    audio.volume = lastVolume;
    volumeSlider.value = lastVolume * 100;
  }
  updateVolumeIcon();
});

// ---------- Sidebar nav (Home / Search) just for visual active state ----------
const navHome = document.getElementById('nav-home');
const navSearch = document.getElementById('nav-search');
[navHome, navSearch].forEach(opt => {
  opt.querySelector('a').addEventListener('click', (e) => {
    e.preventDefault();
    [navHome, navSearch].forEach(o => o.style.opacity = '');
    opt.style.opacity = '1';
  });
});

// ---------- Init ----------
audio.volume = volumeSlider.value / 100;
loadTrack(0, false);
