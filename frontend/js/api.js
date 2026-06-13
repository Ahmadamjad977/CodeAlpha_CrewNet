const API = 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('crewnet_token');
const getUser  = () => JSON.parse(localStorage.getItem('crewnet_user') || 'null');
const setAuth  = (token, user) => {
  localStorage.setItem('crewnet_token', token);
  localStorage.setItem('crewnet_user', JSON.stringify(user));
};
const clearAuth = () => {
  localStorage.removeItem('crewnet_token');
  localStorage.removeItem('crewnet_user');
};

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const res  = await fetch(`${API}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

// Normalize MySQL row to consistent object for frontend
function normalizeUser(u) {
  if (!u) return null;
  return {
    ...u,
    id: u.id,
    isBlocked: u.is_blocked || u.isBlocked || false,
    followersCount: u.followers_count || u.followersCount || 0,
    followingCount: u.following_count || u.followingCount || 0,
  };
}

function normalizePost(p) {
  if (!p) return null;
  // author info is flattened in MySQL join
  const author = {
    id:       p.user_id,
    name:     p.name,
    username: p.username,
    avatar:   p.avatar,
  };
  return {
    ...p,
    id:           p.id,
    author:       author,
    mediaUrl:     p.media_url     || p.mediaUrl     || null,
    mediaType:    p.media_type    || p.mediaType    || 'text',
    isRemoved:    p.is_removed    || p.isRemoved    || false,
    isLiked:      !!(p.is_liked   || p.isLiked),
    isSaved:      !!(p.is_saved   || p.isSaved),
    likesCount:   p.likes_count   || p.likesCount   || 0,
    commentsCount:p.comments_count|| p.commentsCount|| 0,
    shares:       p.shares        || 0,
    comments: (p.comments || []).map(c => ({
      ...c,
      id: c.id,
      text: c.text,
      createdAt: c.created_at || c.createdAt,
      author: {
        id:       c.user_id,
        name:     c.name,
        username: c.username,
        avatar:   c.avatar,
      }
    })),
    createdAt: p.created_at || p.createdAt,
  };
}

// Avatar helper
function avatarHTML(user, size = '') {
  if (!user) return `<div class="avatar ${size}">?</div>`;
  if (user.avatar) {
    const src = user.avatar.startsWith('http') ? user.avatar : `http://localhost:5000${user.avatar}`;
    return `<img class="avatar ${size}" src="${src}" alt="${user.name}" onerror="this.outerHTML='<div class=\\'avatar ${size}\\'>${(user.name||'?')[0].toUpperCase()}</div>'">`;
  }
  const initials = (user.name || '?').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return `<div class="avatar ${size}">${initials}</div>`;
}

// Time helper
function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7)  return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

// Toast
function showToast(msg, type = 'default') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = '0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function requireAuth() {
  if (!getToken()) { window.location.href = '/login.html'; return false; }
  return true;
}
function requireGuest() {
  if (getToken()) {
    const user = getUser();
    window.location.href = user?.role === 'admin' ? '/admin.html' : '/index.html';
    return false;
  }
  return true;
}
