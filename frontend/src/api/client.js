export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:3001';

const TOKEN_KEY = 'booking_ruang_token';
const USER_KEY = 'booking_ruang_user';

export function getStoredSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) return null;
  try {
    return { token, user: JSON.parse(rawUser) };
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const activeToken = token ?? localStorage.getItem(TOKEN_KEY);
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      `Tidak dapat terhubung ke server API (${API_BASE_URL}). Pastikan back-end sedang berjalan.`
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Permintaan gagal (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const api = {
  // Auth (UC-01)
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name, email, password) =>
    request('/auth/register', { method: 'POST', body: { name, email, password } }),
  getMe: () => request('/auth/me'),

  // Rooms (UC-02 & UC-07)
  getRooms: (date) => request(date ? `/rooms?date=${encodeURIComponent(date)}` : '/rooms'),
  createRoom: (payload) => request('/rooms', { method: 'POST', body: payload }),
  updateRoom: (id, payload) => request(`/rooms/${id}`, { method: 'PUT', body: payload }),
  deleteRoom: (id) => request(`/rooms/${id}`, { method: 'DELETE' }),

  // Users (UC-08)
  getUsers: () => request('/users'),
  createUser: (payload) => request('/users', { method: 'POST', body: payload }),
  updateUser: (id, payload) => request(`/users/${id}`, { method: 'PUT', body: payload }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),

  // Bookings (UC-03, UC-04, UC-05, UC-06, UC-09)
  getBookings: (params = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.date) query.set('date', params.date);
    if (params.room_id) query.set('room_id', String(params.room_id));
    if (params.user_id) query.set('user_id', String(params.user_id));
    const qs = query.toString();
    return request(qs ? `/bookings?${qs}` : '/bookings');
  },
  createBooking: (payload) => request('/bookings', { method: 'POST', body: payload }),
  updateBooking: (id, payload) => request(`/bookings/${id}`, { method: 'PUT', body: payload }),
  deleteBooking: (id) => request(`/bookings/${id}`, { method: 'DELETE' }),
};
