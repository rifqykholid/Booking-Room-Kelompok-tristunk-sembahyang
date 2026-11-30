import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db.js';

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => {
          db.close();
          if (err) reject(err);
          else resolve();
        });
      }),
  };
}

async function api(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Full Booking Ruang Belajar HTTP API flow (UC-01 through UC-09)', async () => {
  const srv = await startTestServer();
  try {
    // UC-01: Login Admin & Mahasiswa
    const badLogin = await api(srv.baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'admin@kampus.ac.id', password: 'wrong' },
    });
    assert.equal(badLogin.status, 401);

    const adminLogin = await api(srv.baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'admin@kampus.ac.id', password: 'admin123' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    const adminToken = adminLogin.data.token;

    const studentLogin = await api(srv.baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: 'budi@mahasiswa.ac.id', password: 'mhs123' },
    });
    assert.equal(studentLogin.status, 200);
    assert.equal(studentLogin.data.user.role, 'student');
    const studentToken = studentLogin.data.token;

    // UC-08: Kelola Pengguna CRUD (Admin)
    const usersList = await api(srv.baseUrl, '/users', { token: adminToken });
    assert.equal(usersList.status, 200);
    assert.ok(usersList.data.length >= 3);

    const studentForbiddenUsers = await api(srv.baseUrl, '/users', { token: studentToken });
    assert.equal(studentForbiddenUsers.status, 403);

    const createUser = await api(srv.baseUrl, '/users', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Andi Wijaya', email: 'andi@mahasiswa.ac.id', role: 'student' },
    });
    assert.equal(createUser.status, 201);
    const createdUserId = createUser.data.id;

    const getOneUser = await api(srv.baseUrl, `/users/${createdUserId}`, { token: adminToken });
    assert.equal(getOneUser.status, 200);
    assert.equal(getOneUser.data.email, 'andi@mahasiswa.ac.id');

    const updateUser = await api(srv.baseUrl, `/users/${createdUserId}`, {
      method: 'PUT',
      token: adminToken,
      body: { name: 'Andi Pratama', role: 'student' },
    });
    assert.equal(updateUser.status, 200);
    assert.equal(updateUser.data.name, 'Andi Pratama');

    const deleteUser = await api(srv.baseUrl, `/users/${createdUserId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(deleteUser.status, 200);

    // UC-07: Kelola Ruangan CRUD (Admin)
    const createRoom = await api(srv.baseUrl, '/rooms', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Ruang Riset E-401', capacity: 8, facilities: 'Wi-Fi, AC, Monitor 4K' },
    });
    assert.equal(createRoom.status, 201);
    const roomId = createRoom.data.id;

    const updateRoom = await api(srv.baseUrl, `/rooms/${roomId}`, {
      method: 'PUT',
      token: adminToken,
      body: { capacity: 10 },
    });
    assert.equal(updateRoom.status, 200);
    assert.equal(updateRoom.data.capacity, 10);

    // UC-02: Lihat ketersediaan ruangan pada tanggal tertentu
    const testDate = '2026-12-15';
    const availBefore = await api(srv.baseUrl, `/rooms?date=${testDate}`, { token: studentToken });
    assert.equal(availBefore.status, 200);
    const targetRoom = availBefore.data.find((r) => r.id === roomId);
    assert.equal(targetRoom.slots.length, 12);
    assert.ok(targetRoom.slots.every((s) => s.available === true));

    // UC-03: Mahasiswa membuat pemesanan + pengecekan bentrok
    const booking1 = await api(srv.baseUrl, '/bookings', {
      method: 'POST',
      token: studentToken,
      body: { room_id: roomId, date: testDate, start_time: '09:00', end_time: '11:00' },
    });
    assert.equal(booking1.status, 201);
    assert.equal(booking1.data.status, 'pending');
    const booking1Id = booking1.data.id;

    // Overlapping booking must be rejected with 409
    const conflictBooking = await api(srv.baseUrl, '/bookings', {
      method: 'POST',
      token: studentToken,
      body: { room_id: roomId, date: testDate, start_time: '10:00', end_time: '12:00' },
    });
    assert.equal(conflictBooking.status, 409);

    // Adjacent booking (11:00-12:00) must succeed
    const adjacentBooking = await api(srv.baseUrl, '/bookings', {
      method: 'POST',
      token: studentToken,
      body: { room_id: roomId, date: testDate, start_time: '11:00', end_time: '12:00' },
    });
    assert.equal(adjacentBooking.status, 201);
    const booking2Id = adjacentBooking.data.id;

    // UC-04: Mahasiswa hanya melihat pemesanan sendiri, Admin melihat semua
    const studentHistory = await api(srv.baseUrl, '/bookings', { token: studentToken });
    assert.equal(studentHistory.status, 200);
    assert.ok(studentHistory.data.every((b) => b.user_id === studentLogin.data.user.id));

    const adminHistory = await api(srv.baseUrl, '/bookings', { token: adminToken });
    assert.equal(adminHistory.status, 200);
    assert.ok(adminHistory.data.length > studentHistory.data.length);

    // UC-05: Ubah jadwal pemesanan (self-overlap allowed, conflict with booking2 rejected)
    const rescheduleConflict = await api(srv.baseUrl, `/bookings/${booking1Id}`, {
      method: 'PUT',
      token: studentToken,
      body: { start_time: '10:00', end_time: '12:00' },
    });
    assert.equal(rescheduleConflict.status, 409);

    const rescheduleOk = await api(srv.baseUrl, `/bookings/${booking1Id}`, {
      method: 'PUT',
      token: studentToken,
      body: { start_time: '08:00', end_time: '10:00' },
    });
    assert.equal(rescheduleOk.status, 200);
    assert.equal(rescheduleOk.data.start_time, '08:00');

    // UC-09: Admin menyetujui / menolak pemesanan
    const studentApproveAttempt = await api(srv.baseUrl, `/bookings/${booking1Id}`, {
      method: 'PUT',
      token: studentToken,
      body: { status: 'approved' },
    });
    assert.equal(studentApproveAttempt.status, 403);

    const approveBooking = await api(srv.baseUrl, `/bookings/${booking1Id}`, {
      method: 'PUT',
      token: adminToken,
      body: { status: 'approved' },
    });
    assert.equal(approveBooking.status, 200);
    assert.equal(approveBooking.data.status, 'approved');

    const rejectBooking = await api(srv.baseUrl, `/bookings/${booking2Id}`, {
      method: 'PUT',
      token: adminToken,
      body: { status: 'rejected' },
    });
    assert.equal(rejectBooking.status, 200);
    assert.equal(rejectBooking.data.status, 'rejected');

    // Rejected slot (11:00-12:00) must now be available again
    const availAfterReject = await api(srv.baseUrl, `/rooms/${roomId}?date=${testDate}`, {
      token: studentToken,
    });
    assert.equal(availAfterReject.status, 200);
    const slot11 = availAfterReject.data.slots.find((s) => s.start_time === '11:00');
    assert.equal(slot11.available, true);

    // UC-06: Batalkan pemesanan
    const cancelBooking = await api(srv.baseUrl, `/bookings/${booking1Id}`, {
      method: 'DELETE',
      token: studentToken,
    });
    assert.equal(cancelBooking.status, 200);

    const availAfterCancel = await api(srv.baseUrl, `/rooms/${roomId}?date=${testDate}`, {
      token: studentToken,
    });
    assert.ok(availAfterCancel.data.slots.every((s) => s.available === true));

    // Delete room cleanup
    const deleteRoom = await api(srv.baseUrl, `/rooms/${roomId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(deleteRoom.status, 200);
  } finally {
    await srv.close();
  }
});
