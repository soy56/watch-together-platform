// ========================================
// Watch Together Platform - Client App
// Created by: Souvik Patra
// ========================================

// Configuration
const API_URL = 'http://localhost:5000';
let socket = null;
let currentUser = null;
let currentRoom = null;
let videoPlayer = null;
let isYouTube = false;
let isSyncing = false; // Prevent sync loops

// ========================================
// DOM Elements
// ========================================
const elements = {
  // Pages
  landingPage: document.getElementById('landingPage'),
  roomControls: document.getElementById('roomControls'),
  roomView: document.getElementById('roomView'),

  // Auth
  authModal: document.getElementById('authModal'),
  authModalTitle: document.getElementById('authModalTitle'),
  loginForm: document.getElementById('loginForm'),
  registerForm: document.getElementById('registerForm'),
  loginBtn: document.getElementById('loginBtn'),
  logoutBtn: document.getElementById('logoutBtn'),

  // User Info
  userInfo: document.getElementById('userInfo'),
  userName: document.getElementById('userName'),
  userBadge: document.getElementById('userBadge'),

  // Room Controls
  createRoomForm: document.getElementById('createRoomForm'),
  joinRoomForm: document.getElementById('joinRoomForm'),
  isPrivateCheckbox: document.getElementById('isPrivate'),
  passwordGroup: document.getElementById('passwordGroup'),

  // Room View
  currentRoomName: document.getElementById('currentRoomName'),
  currentRoomId: document.getElementById('currentRoomId'),
  participantCount: document.getElementById('participantCount'),
  videoPlayerContainer: document.getElementById('videoPlayer'),
  videoPlaceholder: document.getElementById('videoPlaceholder'),
  leaveRoomBtn: document.getElementById('leaveRoomBtn'),

  // Chat
  chatMessages: document.getElementById('chatMessages'),
  chatForm: document.getElementById('chatForm'),
  chatInput: document.getElementById('chatInput'),

  // Toast
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toastMessage'),

  // Dark Mode
  darkModeToggle: document.getElementById('darkModeToggle')
};

// ========================================
// Initialization
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
  setupEventListeners();
  checkAuthStatus();
});

function initializeApp() {
  // Check for saved dark mode preference
  const isDarkMode = localStorage.getItem('darkMode') !== 'false';
  if (!isDarkMode) {
    document.body.classList.remove('dark-mode');
    elements.darkModeToggle.querySelector('.icon').textContent = '‚òÄÔ∏è';
  }
}

function setupEventListeners() {
  // Auth
  elements.loginBtn.addEventListener('click', () => openAuthModal('login'));
  elements.logoutBtn.addEventListener('click', logout);
  document.getElementById('getStartedBtn').addEventListener('click', () => openAuthModal('register'));
  document.getElementById('joinRoomBtnHero').addEventListener('click', () => {
    if (!currentUser) {
      openAuthModal('login');
    } else {
      showPage('roomControls');
    }
  });

  // Auth Modal
  document.querySelector('.modal-close').addEventListener('click', closeAuthModal);
  document.querySelector('.modal-overlay').addEventListener('click', closeAuthModal);
  document.getElementById('showRegisterLink').addEventListener('click', (e) => {
    e.preventDefault();
    switchAuthForm('register');
  });
  document.getElementById('showLoginLink').addEventListener('click', (e) => {
    e.preventDefault();
    switchAuthForm('login');
  });

  // Forms
  elements.loginForm.addEventListener('submit', handleLogin);
  elements.registerForm.addEventListener('submit', handleRegister);
  elements.createRoomForm.addEventListener('submit', handleCreateRoom);
  elements.joinRoomForm.addEventListener('submit', handleJoinRoom);
  elements.chatForm.addEventListener('submit', handleSendMessage);

  // Room
  elements.leaveRoomBtn.addEventListener('click', leaveRoom);
  elements.isPrivateCheckbox.addEventListener('change', (e) => {
    elements.passwordGroup.style.display = e.target.checked ? 'block' : 'none';
  });

  // Dark Mode
  elements.darkModeToggle.addEventListener('click', toggleDarkMode);
}

// ========================================
// Authentication
// ========================================
function checkAuthStatus() {
  const token = localStorage.getItem('authToken');
  const user = localStorage.getItem('user');

  if (token && user) {
    currentUser = JSON.parse(user);
    updateUIForLoggedInUser();
  }
}

async function handleLogin(e) {
  e.preventDefault();

  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();
    console.log('Login response:', data);

    if (data.success) {
      console.log('Setting localStorage with token:', data.token);
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      console.log('localStorage set. Token:', localStorage.getItem('authToken'));

      currentUser = data.user;
      updateUIForLoggedInUser();
      closeAuthModal();
      elements.loginForm.reset();
      showToast('Login successful!', 'success');
      showPage('roomControls');
    } else {
      showToast(data.message || 'Login failed', 'error');
    }
  } catch (error) {
    console.error('Login error:', error);
    showToast('Connection error. Please try again.', 'error');
  }
}

async function handleRegister(e) {
  e.preventDefault();

  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;
  const accountType = document.getElementById('accountType').value;

  try {
    const response = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, accountType })
    });

    const data = await response.json();
    console.log('Registration response:', data);

    if (data.success) {
      console.log('Setting localStorage with token:', data.token);
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      console.log('localStorage set. Token:', localStorage.getItem('authToken'));

      currentUser = data.user;
      updateUIForLoggedInUser();
      closeAuthModal();
      elements.registerForm.reset();
      showToast('Registration successful!', 'success');
      showPage('roomControls');
    } else {
      showToast(data.message || 'Registration failed', 'error');
    }
  } catch (error) {
    console.error('Registration error:', error);
    showToast('Connection error. Please try again.', 'error');
  }
}

function logout() {
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
  currentUser = null;

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  elements.loginBtn.classList.remove('hidden');
  elements.userInfo.classList.add('hidden');

  showPage('landing');
  showToast('Logged out successfully', 'success');
}

function updateUIForLoggedInUser() {
  elements.loginBtn.classList.add('hidden');
  elements.userInfo.classList.remove('hidden');
  elements.userName.textContent = currentUser.name;

  if (currentUser.accountType === 'premium') {
    elements.userBadge.classList.remove('hidden');
  }

  initializeSocket();
}

// ========================================
// Socket.io
// ========================================
function initializeSocket() {
  if (socket) return;

  socket = io(API_URL);

  socket.on('connect', () => {
    console.log('‚úÖ Connected to server');
  });

  socket.on('disconnect', () => {
    console.log('‚ùå Disconnected from server');
  });

  socket.on('user-joined', (data) => {
    addSystemMessage(`${data.userName} joined the room`);
  });

  socket.on('room-state', (data) => {
    if (data.currentVideoState) {
      syncVideoState(data.currentVideoState);
    }
  });

  socket.on('video-play', (data) => {
    syncPlay(data.currentTime);
  });

  socket.on('video-pause', (data) => {
    syncPause(data.currentTime);
  });

  socket.on('video-seek', (data) => {
    syncSeek(data.currentTime);
  });

  socket.on('new-message', (data) => {
    addChatMessage(data.userName, data.message, data.timestamp);
  });
}

// ========================================
// Room Management
// ========================================
async function handleCreateRoom(e) {
  e.preventDefault();

  const name = document.getElementById('roomName').value;
  const videoUrl = document.getElementById('videoUrl').value;
  const isPrivate = elements.isPrivateCheckbox.checked;
  const password = document.getElementById('roomPassword').value;

  try {
    const token = localStorage.getItem('authToken');
    const response = await fetch(`${API_URL}/api/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name, videoUrl, isPrivate, password })
    });

    const data = await response.json();

    if (data.success) {
      currentRoom = data.room;
      joinSocketRoom(data.room.roomId);
      loadVideo(data.room.videoUrl);
      showRoomView(data.room);
      showToast('Room created successfully!', 'success');
    } else {
      showToast(data.message || 'Failed to create room', 'error');
    }
  } catch (error) {
    console.error('Create room error:', error);
    showToast('Connection error. Please try again.', 'error');
  }
}

async function handleJoinRoom(e) {
  e.preventDefault();

  const roomId = document.getElementById('joinRoomId').value.toUpperCase();
  const password = document.getElementById('joinRoomPassword').value;

  try {
    const token = localStorage.getItem('authToken');
    const response = await fetch(`${API_URL}/api/rooms/join/${roomId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ password })
    });

    const data = await response.json();

    if (data.success) {
      currentRoom = data.room;
      joinSocketRoom(data.room.roomId);
      loadVideo(data.room.videoUrl);
      showRoomView(data.room);
      showToast('Joined room successfully!', 'success');
    } else {
      showToast(data.message || 'Failed to join room', 'error');
    }
  } catch (error) {
    console.error('Join room error:', error);
    showToast('Connection error. Please try again.', 'error');
  }
}

function joinSocketRoom(roomId) {
  if (socket) {
    socket.emit('join-room', {
      roomId,
      userId: currentUser.id,
      userName: currentUser.name
    });
  }
}

function leaveRoom() {
  if (videoPlayer) {
    if (isYouTube && videoPlayer.destroy) {
      videoPlayer.destroy();
    } else if (videoPlayer.pause) {
      videoPlayer.pause();
    }
    videoPlayer = null;
  }

  elements.videoPlayerContainer.innerHTML = '';
  elements.videoPlaceholder.style.display = 'flex';
  elements.chatMessages.innerHTML = '';

  currentRoom = null;
  showPage('roomControls');
  showToast('Left the room', 'success');
}

function showRoomView(room) {
  elements.currentRoomName.textContent = room.name;
  elements.currentRoomId.textContent = room.roomId;
  elements.participantCount.textContent = room.participants.length;

  showPage('room');
}

// ========================================
// Video Player
// ========================================
function loadVideo(url) {
  elements.videoPlaceholder.style.display = 'none';

  // Check if YouTube URL
  const youtubeRegex = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/;
  const match = url.match(youtubeRegex);

  if (match) {
    isYouTube = true;
    loadYouTubeVideo(match[1]);
  } else {
    isYouTube = false;
    loadDirectVideo(url);
  }
}

function loadYouTubeVideo(videoId) {
  // Create YouTube iframe
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${window.location.origin}`;
  iframe.width = '100%';
  iframe.height = '100%';
  iframe.frameBorder = '0';
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
  iframe.allowFullscreen = true;
  iframe.id = 'youtube-player';

  elements.videoPlayerContainer.innerHTML = '';
  elements.videoPlayerContainer.appendChild(iframe);

  // Initialize YouTube API
  if (window.YT) {
    initYouTubePlayer();
  } else {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    window.onYouTubeIframeAPIReady = initYouTubePlayer;
  }
}

function initYouTubePlayer() {
  videoPlayer = new YT.Player('youtube-player', {
    events: {
      onReady: onPlayerReady,
      onStateChange: onPlayerStateChange
    }
  });
}

function onPlayerReady(event) {
  console.log('YouTube player ready');
}

function onPlayerStateChange(event) {
  if (isSyncing) return;

  const currentTime = videoPlayer.getCurrentTime();

  if (event.data === YT.PlayerState.PLAYING) {
    socket.emit('video-play', {
      roomId: currentRoom.roomId,
      currentTime
    });
  } else if (event.data === YT.PlayerState.PAUSED) {
    socket.emit('video-pause', {
      roomId: currentRoom.roomId,
      currentTime
    });
  }
}

function loadDirectVideo(url) {
  const video = document.createElement('video');
  video.src = url;
  video.controls = true;
  video.style.width = '100%';
  video.style.height = '100%';
  video.style.borderRadius = 'var(--radius-md)';

  elements.videoPlayerContainer.innerHTML = '';
  elements.videoPlayerContainer.appendChild(video);
  videoPlayer = video;

  // Add event listeners
  video.addEventListener('play', () => {
    if (isSyncing) return;
    socket.emit('video-play', {
      roomId: currentRoom.roomId,
      currentTime: video.currentTime
    });
  });

  video.addEventListener('pause', () => {
    if (isSyncing) return;
    socket.emit('video-pause', {
      roomId: currentRoom.roomId,
      currentTime: video.currentTime
    });
  });

  video.addEventListener('seeked', () => {
    if (isSyncing) return;
    socket.emit('video-seek', {
      roomId: currentRoom.roomId,
      currentTime: video.currentTime
    });
  });
}

// ========================================
// Video Synchronization
// ========================================
function syncVideoState(state) {
  if (!videoPlayer) return;

  isSyncing = true;

  if (isYouTube) {
    videoPlayer.seekTo(state.currentTime, true);
    if (state.isPlaying) {
      videoPlayer.playVideo();
    } else {
      videoPlayer.pauseVideo();
    }
  } else {
    videoPlayer.currentTime = state.currentTime;
    if (state.isPlaying) {
      videoPlayer.play();
    } else {
      videoPlayer.pause();
    }
  }

  setTimeout(() => { isSyncing = false; }, 500);
}

function syncPlay(currentTime) {
  if (!videoPlayer || isSyncing) return;

  isSyncing = true;

  if (isYouTube) {
    videoPlayer.seekTo(currentTime, true);
    videoPlayer.playVideo();
  } else {
    videoPlayer.currentTime = currentTime;
    videoPlayer.play();
  }

  setTimeout(() => { isSyncing = false; }, 500);
}

function syncPause(currentTime) {
  if (!videoPlayer || isSyncing) return;

  isSyncing = true;

  if (isYouTube) {
    videoPlayer.seekTo(currentTime, true);
    videoPlayer.pauseVideo();
  } else {
    videoPlayer.currentTime = currentTime;
    videoPlayer.pause();
  }

  setTimeout(() => { isSyncing = false; }, 500);
}

function syncSeek(currentTime) {
  if (!videoPlayer || isSyncing) return;

  isSyncing = true;

  if (isYouTube) {
    videoPlayer.seekTo(currentTime, true);
  } else {
    videoPlayer.currentTime = currentTime;
  }

  setTimeout(() => { isSyncing = false; }, 500);
}

// ========================================
// Chat
// ========================================
function handleSendMessage(e) {
  e.preventDefault();

  const message = elements.chatInput.value.trim();
  if (!message) return;

  socket.emit('send-message', {
    roomId: currentRoom.roomId,
    userId: currentUser.id,
    userName: currentUser.name,
    message
  });

  elements.chatInput.value = '';
}

function addChatMessage(userName, message, timestamp) {
  const messageDiv = document.createElement('div');
  messageDiv.className = 'chat-message';

  const time = new Date(timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });

  messageDiv.innerHTML = `
    <div class="chat-message-header">
      <span class="chat-username">${escapeHtml(userName)}</span>
      <span class="chat-timestamp">${time}</span>
    </div>
    <div class="chat-text">${escapeHtml(message)}</div>
  `;

  elements.chatMessages.appendChild(messageDiv);
  elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

function addSystemMessage(message) {
  const messageDiv = document.createElement('div');
  messageDiv.className = 'chat-message';
  messageDiv.style.borderLeftColor = 'var(--accent-secondary)';

  messageDiv.innerHTML = `
    <div class="chat-message-header">
      <span class="chat-username">System</span>
      <span class="chat-timestamp">${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
    </div>
    <div class="chat-text">${escapeHtml(message)}</div>
  `;

  elements.chatMessages.appendChild(messageDiv);
  elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

// ========================================
// UI Helpers
// ========================================
function showPage(page) {
  elements.landingPage.classList.add('hidden');
  elements.roomControls.classList.add('hidden');
  elements.roomView.classList.add('hidden');

  switch (page) {
    case 'landing':
      elements.landingPage.classList.remove('hidden');
      break;
    case 'roomControls':
      elements.roomControls.classList.remove('hidden');
      break;
    case 'room':
      elements.roomView.classList.remove('hidden');
      break;
  }
}

function openAuthModal(mode) {
  elements.authModal.classList.remove('hidden');
  switchAuthForm(mode);
}

function closeAuthModal() {
  elements.authModal.classList.add('hidden');
}

function switchAuthForm(mode) {
  if (mode === 'login') {
    elements.authModalTitle.textContent = 'Login';
    elements.loginForm.classList.remove('hidden');
    elements.registerForm.classList.add('hidden');
  } else {
    elements.authModalTitle.textContent = 'Register';
    elements.loginForm.classList.add('hidden');
    elements.registerForm.classList.remove('hidden');
  }
}

function showToast(message, type = 'success') {
  elements.toastMessage.textContent = message;
  elements.toast.className = `toast ${type}`;
  elements.toast.classList.remove('hidden');

  setTimeout(() => {
    elements.toast.classList.add('hidden');
  }, 3000);
}

function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  const isDarkMode = document.body.classList.contains('dark-mode');

  localStorage.setItem('darkMode', isDarkMode);
  elements.darkModeToggle.querySelector('.icon').textContent = isDarkMode ? 'üåô' : '‚òÄÔ∏è';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
/ /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 / /   A d m i n   V i d e o   S y s t e m   -   A d d i t i o n a l   C o d e  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
  
 / /   A d d   n e w   D O M   e l e m e n t s   t o   e x i s t i n g   e l e m e n t s   o b j e c t  
 e l e m e n t s . b r o w s e V i d e o s   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' b r o w s e V i d e o s ' ) ;  
 e l e m e n t s . b r o w s e V i d e o s B t n   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' b r o w s e V i d e o s B t n ' ) ;  
 e l e m e n t s . a d m i n P a n e l B t n   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' a d m i n P a n e l B t n ' ) ;  
 e l e m e n t s . a d m i n M o d a l   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' a d m i n M o d a l ' ) ;  
 e l e m e n t s . v i d e o M o d a l   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' v i d e o M o d a l ' ) ;  
 e l e m e n t s . v i d e o s G r i d   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' v i d e o s G r i d ' ) ;  
 e l e m e n t s . v i d e o s L o a d i n g   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' v i d e o s L o a d i n g ' ) ;  
 e l e m e n t s . v i d e o s E m p t y   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' v i d e o s E m p t y ' ) ;  
 e l e m e n t s . a d m i n P o s t V i d e o F o r m   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' a d m i n P o s t V i d e o F o r m ' ) ;  
 e l e m e n t s . v i d e o D e t a i l C o n t e n t   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' v i d e o D e t a i l C o n t e n t ' ) ;  
  
 / /   A d d   e v e n t   l i s t e n e r s   f o r   a d m i n   v i d e o   s y s t e m  
 f u n c t i o n   s e t u p A d m i n V i d e o L i s t e n e r s ( )   {  
         e l e m e n t s . b r o w s e V i d e o s B t n . a d d E v e n t L i s t e n e r ( ' c l i c k ' ,   ( )   = >   {  
                 s h o w P a g e ( ' b r o w s e V i d e o s ' ) ;  
                 l o a d V i d e o s ( ) ;  
         } ) ;  
  
         e l e m e n t s . a d m i n P a n e l B t n . a d d E v e n t L i s t e n e r ( ' c l i c k ' ,   o p e n A d m i n P a n e l ) ;  
  
         d o c u m e n t . q u e r y S e l e c t o r ( ' . a d m i n - m o d a l - c l o s e ' ) . a d d E v e n t L i s t e n e r ( ' c l i c k ' ,   c l o s e A d m i n P a n e l ) ;  
         d o c u m e n t . q u e r y S e l e c t o r ( ' . v i d e o - m o d a l - c l o s e ' ) . a d d E v e n t L i s t e n e r ( ' c l i c k ' ,   c l o s e V i d e o M o d a l ) ;  
  
         e l e m e n t s . a d m i n P o s t V i d e o F o r m . a d d E v e n t L i s t e n e r ( ' s u b m i t ' ,   h a n d l e A d m i n P o s t V i d e o ) ;  
 }  
  
 / /   C a l l   t h i s   i n   t h e   m a i n   s e t u p E v e n t L i s t e n e r s   f u n c t i o n  
 s e t u p A d m i n V i d e o L i s t e n e r s ( ) ;  
  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 / /   V i d e o   G a l l e r y   F u n c t i o n s  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 a s y n c   f u n c t i o n   l o a d V i d e o s ( )   {  
         t r y   {  
                 e l e m e n t s . v i d e o s L o a d i n g . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
                 e l e m e n t s . v i d e o s G r i d . i n n e r H T M L   =   ' ' ;  
                 e l e m e n t s . v i d e o s E m p t y . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
  
                 c o n s t   r e s p o n s e   =   a w a i t   f e t c h ( ` $ { A P I _ U R L } / a p i / v i d e o s ` ) ;  
                 c o n s t   d a t a   =   a w a i t   r e s p o n s e . j s o n ( ) ;  
  
                 e l e m e n t s . v i d e o s L o a d i n g . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
  
                 i f   ( d a t a . s u c c e s s   & &   d a t a . v i d e o s . l e n g t h   >   0 )   {  
                         d i s p l a y V i d e o s ( d a t a . v i d e o s ) ;  
                 }   e l s e   {  
                         e l e m e n t s . v i d e o s E m p t y . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
                 }  
         }   c a t c h   ( e r r o r )   {  
                 c o n s o l e . e r r o r ( ' L o a d   v i d e o s   e r r o r : ' ,   e r r o r ) ;  
                 e l e m e n t s . v i d e o s L o a d i n g . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
                 s h o w T o a s t ( ' F a i l e d   t o   l o a d   v i d e o s ' ,   ' e r r o r ' ) ;  
         }  
 }  
  
 f u n c t i o n   d i s p l a y V i d e o s ( v i d e o s )   {  
         e l e m e n t s . v i d e o s G r i d . i n n e r H T M L   =   ' ' ;  
  
         v i d e o s . f o r E a c h ( v i d e o   = >   {  
                 c o n s t   v i d e o C a r d   =   c r e a t e V i d e o C a r d ( v i d e o ) ;  
                 e l e m e n t s . v i d e o s G r i d . a p p e n d C h i l d ( v i d e o C a r d ) ;  
         } ) ;  
 }  
  
 f u n c t i o n   c r e a t e V i d e o C a r d ( v i d e o )   {  
         c o n s t   c a r d   =   d o c u m e n t . c r e a t e E l e m e n t ( ' d i v ' ) ;  
         c a r d . c l a s s N a m e   =   ' v i d e o - c a r d ' ;  
         c a r d . o n c l i c k   =   ( )   = >   o p e n V i d e o D e t a i l ( v i d e o . _ i d ) ;  
  
         c a r d . i n n e r H T M L   =   `  
         < i m g   s r c = " $ { e s c a p e H t m l ( v i d e o . t h u m b n a i l ) } "   a l t = " $ { e s c a p e H t m l ( v i d e o . t i t l e ) } "   c l a s s = " v i d e o - t h u m b n a i l "   o n e r r o r = " t h i s . s r c = ' h t t p s : / / v i a . p l a c e h o l d e r . c o m / 6 4 0 x 3 6 0 ? t e x t = V i d e o + T h u m b n a i l ' " >  
         < d i v   c l a s s = " v i d e o - i n f o " >  
             < h 3   c l a s s = " v i d e o - t i t l e " > $ { e s c a p e H t m l ( v i d e o . t i t l e ) } < / h 3 >  
             < p   c l a s s = " v i d e o - d e s c r i p t i o n " > $ { e s c a p e H t m l ( v i d e o . d e s c r i p t i o n ) } < / p >  
             < d i v   c l a s s = " v i d e o - m e t a " >  
                 < s p a n   c l a s s = " v i d e o - a u t h o r " > B y   $ { e s c a p e H t m l ( v i d e o . p o s t e d B y ? . n a m e   | |   ' A d m i n ' ) } < / s p a n >  
                 < d i v   c l a s s = " v i d e o - s t a t s " >  
                     < s p a n   c l a s s = " v i d e o - s t a t " > ‚ ù § Ô ∏ è   $ { v i d e o . l i k e C o u n t   | |   0 } < / s p a n >  
                     < s p a n   c l a s s = " v i d e o - s t a t " >  x Å Ô ∏ è   $ { v i d e o . v i e w s   | |   0 } < / s p a n >  
                 < / d i v >  
             < / d i v >  
         < / d i v >  
     ` ;  
  
         r e t u r n   c a r d ;  
 }  
  
 a s y n c   f u n c t i o n   o p e n V i d e o D e t a i l ( v i d e o I d )   {  
         t r y   {  
                 c o n s t   r e s p o n s e   =   a w a i t   f e t c h ( ` $ { A P I _ U R L } / a p i / v i d e o s / $ { v i d e o I d } ` ) ;  
                 c o n s t   d a t a   =   a w a i t   r e s p o n s e . j s o n ( ) ;  
  
                 i f   ( d a t a . s u c c e s s )   {  
                         d i s p l a y V i d e o D e t a i l ( d a t a . v i d e o ) ;  
                         e l e m e n t s . v i d e o M o d a l . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
                 }  
         }   c a t c h   ( e r r o r )   {  
                 c o n s o l e . e r r o r ( ' O p e n   v i d e o   d e t a i l   e r r o r : ' ,   e r r o r ) ;  
                 s h o w T o a s t ( ' F a i l e d   t o   l o a d   v i d e o   d e t a i l s ' ,   ' e r r o r ' ) ;  
         }  
 }  
  
 f u n c t i o n   d i s p l a y V i d e o D e t a i l ( v i d e o )   {  
         c o n s t   i s L i k e d   =   v i d e o . l i k e s ? . i n c l u d e s ( c u r r e n t U s e r ? . i d ) ;  
  
         e l e m e n t s . v i d e o D e t a i l C o n t e n t . i n n e r H T M L   =   `  
         < d i v   c l a s s = " v i d e o - d e t a i l " >  
             < d i v   c l a s s = " v i d e o - d e t a i l - h e a d e r " >  
                 < h 2 > $ { e s c a p e H t m l ( v i d e o . t i t l e ) } < / h 2 >  
                 < d i v   c l a s s = " v i d e o - d e t a i l - m e t a " >  
                     < s p a n > B y   $ { e s c a p e H t m l ( v i d e o . p o s t e d B y ? . n a m e   | |   ' A d m i n ' ) } < / s p a n >  
                     < s p a n > ‚ ù § Ô ∏ è   $ { v i d e o . l i k e C o u n t   | |   0 }   l i k e s < / s p a n >  
                     < s p a n >  x Å Ô ∏ è   $ { v i d e o . v i e w s   | |   0 }   v i e w s < / s p a n >  
                 < / d i v >  
             < / d i v >  
             < p   c l a s s = " v i d e o - d e t a i l - d e s c r i p t i o n " > $ { e s c a p e H t m l ( v i d e o . d e s c r i p t i o n ) } < / p >  
             < d i v   c l a s s = " v i d e o - d e t a i l - a c t i o n s " >  
                 < b u t t o n   c l a s s = " l i k e - b t n   $ { i s L i k e d   ?   ' l i k e d '   :   ' ' } "   o n c l i c k = " t o g g l e L i k e ( ' $ { v i d e o . _ i d } ' ) " >  
                     $ { i s L i k e d   ?   ' ‚ ù § Ô ∏ è   L i k e d '   :   '  x§ ç   L i k e ' }  
                 < / b u t t o n >  
                 < b u t t o n   c l a s s = " b t n   b t n - p r i m a r y "   o n c l i c k = " c r e a t e R o o m F r o m V i d e o ( ' $ { e s c a p e H t m l ( v i d e o . t i t l e ) } ' ,   ' $ { e s c a p e H t m l ( v i d e o . v i d e o U r l ) } ' ) " >  
                      x}¨   W a t c h   T o g e t h e r  
                 < / b u t t o n >  
             < / d i v >  
         < / d i v >  
     ` ;  
 }  
  
 a s y n c   f u n c t i o n   t o g g l e L i k e ( v i d e o I d )   {  
         i f   ( ! c u r r e n t U s e r )   {  
                 s h o w T o a s t ( ' P l e a s e   l o g i n   t o   l i k e   v i d e o s ' ,   ' w a r n i n g ' ) ;  
                 r e t u r n ;  
         }  
  
         t r y   {  
                 c o n s t   t o k e n   =   l o c a l S t o r a g e . g e t I t e m ( ' a u t h T o k e n ' ) ;  
                 c o n s t   r e s p o n s e   =   a w a i t   f e t c h ( ` $ { A P I _ U R L } / a p i / v i d e o s / $ { v i d e o I d } / l i k e ` ,   {  
                         m e t h o d :   ' P O S T ' ,  
                         h e a d e r s :   {  
                                 ' A u t h o r i z a t i o n ' :   ` B e a r e r   $ { t o k e n } `  
                         }  
                 } ) ;  
  
                 c o n s t   d a t a   =   a w a i t   r e s p o n s e . j s o n ( ) ;  
  
                 i f   ( d a t a . s u c c e s s )   {  
                         s h o w T o a s t ( d a t a . l i k e d   ?   ' V i d e o   l i k e d ! '   :   ' V i d e o   u n l i k e d ' ,   ' s u c c e s s ' ) ;  
                         o p e n V i d e o D e t a i l ( v i d e o I d ) ;   / /   R e f r e s h   v i d e o   d e t a i l s  
                 }  
         }   c a t c h   ( e r r o r )   {  
                 c o n s o l e . e r r o r ( ' T o g g l e   l i k e   e r r o r : ' ,   e r r o r ) ;  
                 s h o w T o a s t ( ' F a i l e d   t o   l i k e   v i d e o ' ,   ' e r r o r ' ) ;  
         }  
 }  
  
 f u n c t i o n   c r e a t e R o o m F r o m V i d e o ( t i t l e ,   v i d e o U r l )   {  
         c l o s e V i d e o M o d a l ( ) ;  
         s h o w P a g e ( ' r o o m C o n t r o l s ' ) ;  
  
         / /   P r e - f i l l   t h e   c r e a t e   r o o m   f o r m  
         d o c u m e n t . g e t E l e m e n t B y I d ( ' r o o m N a m e ' ) . v a l u e   =   t i t l e ;  
         d o c u m e n t . g e t E l e m e n t B y I d ( ' v i d e o U r l ' ) . v a l u e   =   v i d e o U r l ;  
  
         s h o w T o a s t ( ' R o o m   d e t a i l s   p r e - f i l l e d !   C l i c k   C r e a t e   R o o m   t o   s t a r t . ' ,   ' s u c c e s s ' ) ;  
 }  
  
 f u n c t i o n   c l o s e V i d e o M o d a l ( )   {  
         e l e m e n t s . v i d e o M o d a l . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
 }  
  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 / /   A d m i n   P a n e l   F u n c t i o n s  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 f u n c t i o n   o p e n A d m i n P a n e l ( )   {  
         e l e m e n t s . a d m i n M o d a l . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
 }  
  
 f u n c t i o n   c l o s e A d m i n P a n e l ( )   {  
         e l e m e n t s . a d m i n M o d a l . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
         e l e m e n t s . a d m i n P o s t V i d e o F o r m . r e s e t ( ) ;  
 }  
  
 a s y n c   f u n c t i o n   h a n d l e A d m i n P o s t V i d e o ( e )   {  
         e . p r e v e n t D e f a u l t ( ) ;  
  
         c o n s t   t i t l e   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' a d m i n V i d e o T i t l e ' ) . v a l u e ;  
         c o n s t   d e s c r i p t i o n   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' a d m i n V i d e o D e s c r i p t i o n ' ) . v a l u e ;  
         c o n s t   v i d e o U r l   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' a d m i n V i d e o U r l ' ) . v a l u e ;  
         c o n s t   t h u m b n a i l   =   d o c u m e n t . g e t E l e m e n t B y I d ( ' a d m i n V i d e o T h u m b n a i l ' ) . v a l u e   | |   u n d e f i n e d ;  
  
         t r y   {  
                 c o n s t   t o k e n   =   l o c a l S t o r a g e . g e t I t e m ( ' a u t h T o k e n ' ) ;  
                 c o n s t   r e s p o n s e   =   a w a i t   f e t c h ( ` $ { A P I _ U R L } / a p i / v i d e o s ` ,   {  
                         m e t h o d :   ' P O S T ' ,  
                         h e a d e r s :   {  
                                 ' C o n t e n t - T y p e ' :   ' a p p l i c a t i o n / j s o n ' ,  
                                 ' A u t h o r i z a t i o n ' :   ` B e a r e r   $ { t o k e n } `  
                         } ,  
                         b o d y :   J S O N . s t r i n g i f y ( {   t i t l e ,   d e s c r i p t i o n ,   v i d e o U r l ,   t h u m b n a i l   } )  
                 } ) ;  
  
                 c o n s t   d a t a   =   a w a i t   r e s p o n s e . j s o n ( ) ;  
  
                 i f   ( d a t a . s u c c e s s )   {  
                         s h o w T o a s t ( ' V i d e o   p o s t e d   s u c c e s s f u l l y ! ' ,   ' s u c c e s s ' ) ;  
                         c l o s e A d m i n P a n e l ( ) ;  
  
                         / /   R e f r e s h   v i d e o s   i f   o n   b r o w s e   p a g e  
                         i f   ( ! e l e m e n t s . b r o w s e V i d e o s . c l a s s L i s t . c o n t a i n s ( ' h i d d e n ' ) )   {  
                                 l o a d V i d e o s ( ) ;  
                         }  
                 }   e l s e   {  
                         s h o w T o a s t ( d a t a . m e s s a g e   | |   ' F a i l e d   t o   p o s t   v i d e o ' ,   ' e r r o r ' ) ;  
                 }  
         }   c a t c h   ( e r r o r )   {  
                 c o n s o l e . e r r o r ( ' P o s t   v i d e o   e r r o r : ' ,   e r r o r ) ;  
                 s h o w T o a s t ( ' C o n n e c t i o n   e r r o r .   P l e a s e   t r y   a g a i n . ' ,   ' e r r o r ' ) ;  
         }  
 }  
  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 / /   U p d a t e   U I   f o r   L o g g e d   I n   U s e r   ( E n h a n c e d )  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 c o n s t   o r i g i n a l U p d a t e U I F o r L o g g e d I n U s e r   =   u p d a t e U I F o r L o g g e d I n U s e r ;  
 u p d a t e U I F o r L o g g e d I n U s e r   =   f u n c t i o n   ( )   {  
         o r i g i n a l U p d a t e U I F o r L o g g e d I n U s e r ( ) ;  
  
         / /   S h o w   b r o w s e   v i d e o s   b u t t o n   f o r   a l l   l o g g e d - i n   u s e r s  
         e l e m e n t s . b r o w s e V i d e o s B t n . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
  
         / /   S h o w   a d m i n   p a n e l   b u t t o n   o n l y   f o r   a d m i n s  
         i f   ( c u r r e n t U s e r . r o l e   = = =   ' a d m i n ' )   {  
                 e l e m e n t s . a d m i n P a n e l B t n . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
         }  
 } ;  
  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 / /   U p d a t e   s h o w P a g e   F u n c t i o n   ( E n h a n c e d )  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 c o n s t   o r i g i n a l S h o w P a g e   =   s h o w P a g e ;  
 s h o w P a g e   =   f u n c t i o n   ( p a g e )   {  
         e l e m e n t s . l a n d i n g P a g e . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
         e l e m e n t s . r o o m C o n t r o l s . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
         e l e m e n t s . r o o m V i e w . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
         e l e m e n t s . b r o w s e V i d e o s . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
  
         s w i t c h   ( p a g e )   {  
                 c a s e   ' l a n d i n g ' :  
                         e l e m e n t s . l a n d i n g P a g e . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
                         b r e a k ;  
                 c a s e   ' r o o m C o n t r o l s ' :  
                         e l e m e n t s . r o o m C o n t r o l s . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
                         b r e a k ;  
                 c a s e   ' r o o m ' :  
                         e l e m e n t s . r o o m V i e w . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
                         b r e a k ;  
                 c a s e   ' b r o w s e V i d e o s ' :  
                         e l e m e n t s . b r o w s e V i d e o s . c l a s s L i s t . r e m o v e ( ' h i d d e n ' ) ;  
                         b r e a k ;  
         }  
 } ;  
  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 / /   U p d a t e   l o g o u t   f u n c t i o n   ( E n h a n c e d )  
 / /   = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =  
 c o n s t   o r i g i n a l L o g o u t   =   l o g o u t ;  
 l o g o u t   =   f u n c t i o n   ( )   {  
         o r i g i n a l L o g o u t ( ) ;  
  
         / /   H i d e   a d m i n   v i d e o   b u t t o n s  
         e l e m e n t s . b r o w s e V i d e o s B t n . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
         e l e m e n t s . a d m i n P a n e l B t n . c l a s s L i s t . a d d ( ' h i d d e n ' ) ;  
 } ;  
 