import { db } from './db.js';
import { extname, join, resolve, sep } from 'node:path';

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '0.0.0.0';
const FRONTEND_DIST = resolve(import.meta.dir, '../../frontend/dist');
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders });
}

function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

async function bodyOf(request) {
  try {
    return await request.json();
  } catch {
    fail('Format JSON tidak valid. Periksa data yang dikirim.', 400);
  }
}

function requiredText(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    fail(`${label} wajib diisi.`);
  }
  return value.trim();
}

function requiredNumber(value, label, min = 0) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min) fail(`${label} harus berupa angka yang valid.`);
  return number;
}

function allowed(value, choices, label) {
  if (!choices.includes(value)) fail(`${label} tidak valid.`);
  return value;
}

function getRoom(id) {
  return db.query('SELECT * FROM rooms WHERE id = ?').get(id);
}

function getTenant(id) {
  return db.query('SELECT * FROM tenants WHERE id = ?').get(id);
}

function listRooms() {
  return db.query(`
    SELECT r.*, t.name AS tenant_name
    FROM rooms r
    LEFT JOIN tenants t ON t.room_id = r.id
    ORDER BY r.room_number COLLATE NOCASE
  `).all();
}

function listTenants() {
  return db.query(`
    SELECT t.*, r.room_number, r.room_type, r.price AS room_price
    FROM tenants t
    LEFT JOIN rooms r ON r.id = t.room_id
    ORDER BY t.id DESC
  `).all();
}

function listBills() {
  return db.query(`
    SELECT b.*, t.name AS tenant_name, r.room_number
    FROM bills b
    LEFT JOIN tenants t ON t.id = b.tenant_id
    LEFT JOIN rooms r ON r.id = t.room_id
    ORDER BY b.id DESC
  `).all();
}

function listComplaints() {
  return db.query(`
    SELECT c.*, t.name AS tenant_name, r.room_number
    FROM complaints c
    LEFT JOIN tenants t ON t.id = c.tenant_id
    LEFT JOIN rooms r ON r.id = c.room_id
    ORDER BY c.id DESC
  `).all();
}

function handleRooms(method, id, request) {
  if (method === 'GET' && id === null) return json(listRooms());

  if (method === 'POST' && id === null) {
    return bodyOf(request).then((body) => {
      const roomNumber = requiredText(body.room_number, 'Nomor kamar');
      const roomType = requiredText(body.room_type, 'Tipe kamar');
      const price = requiredNumber(body.price, 'Harga kamar');
      const status = allowed(body.status || 'Kosong', ['Kosong', 'Terisi', 'Perbaikan'], 'Status kamar');
      const facilities = typeof body.facilities === 'string' ? body.facilities.trim() : '';
      const result = db.query(`
        INSERT INTO rooms (room_number, room_type, price, status, facilities)
        VALUES (?, ?, ?, ?, ?)
      `).run(roomNumber, roomType, price, status, facilities);
      return json({ message: 'Kamar berhasil ditambahkan.', id: Number(result.lastInsertRowid) }, 201);
    });
  }

  if (method === 'PUT' && id !== null) {
    return bodyOf(request).then((body) => {
      const existing = getRoom(id);
      if (!existing) fail('Data kamar tidak ditemukan.', 404);
      const roomNumber = requiredText(body.room_number, 'Nomor kamar');
      const roomType = requiredText(body.room_type, 'Tipe kamar');
      const price = requiredNumber(body.price, 'Harga kamar');
      const status = allowed(body.status, ['Kosong', 'Terisi', 'Perbaikan'], 'Status kamar');
      const facilities = typeof body.facilities === 'string' ? body.facilities.trim() : '';
      if (existing.status === 'Terisi' && status !== 'Terisi') {
        fail('Kamar masih memiliki penghuni. Pindahkan atau hapus data penghuni terlebih dahulu.', 409);
      }
      db.query(`
        UPDATE rooms SET room_number = ?, room_type = ?, price = ?, status = ?, facilities = ?
        WHERE id = ?
      `).run(roomNumber, roomType, price, status, facilities, id);
      return json({ message: 'Data kamar berhasil diperbarui.' });
    });
  }

  if (method === 'DELETE' && id !== null) {
    const existing = getRoom(id);
    if (!existing) fail('Data kamar tidak ditemukan.', 404);
    if (existing.status === 'Terisi') fail('Kamar masih ditempati. Hapus atau pindahkan data penghuni terlebih dahulu.', 409);
    db.query('DELETE FROM rooms WHERE id = ?').run(id);
    return json({ message: 'Data kamar berhasil dihapus.' });
  }
  return null;
}

function handleTenants(method, id, request) {
  if (method === 'GET' && id === null) return json(listTenants());

  if (method === 'POST' && id === null) {
    return bodyOf(request).then((body) => {
      const name = requiredText(body.name, 'Nama penghuni');
      const phone = requiredText(body.phone, 'Nomor telepon');
      const roomId = requiredNumber(body.room_id, 'Kamar', 1);
      const startDate = requiredText(body.start_date, 'Tanggal mulai sewa');
      const room = getRoom(roomId);
      if (!room) fail('Kamar yang dipilih tidak ditemukan.', 404);
      if (room.status !== 'Kosong') fail('Kamar tidak tersedia. Pilih kamar dengan status Kosong.', 409);
      const result = db.query(`
        INSERT INTO tenants (name, phone, room_id, start_date) VALUES (?, ?, ?, ?)
      `).run(name, phone, roomId, startDate);
      db.query("UPDATE rooms SET status = 'Terisi' WHERE id = ?").run(roomId);
      return json({ message: 'Penghuni berhasil ditambahkan.', id: Number(result.lastInsertRowid) }, 201);
    });
  }

  if (method === 'PUT' && id !== null) {
    return bodyOf(request).then((body) => {
      const existing = getTenant(id);
      if (!existing) fail('Data penghuni tidak ditemukan.', 404);
      const name = requiredText(body.name, 'Nama penghuni');
      const phone = requiredText(body.phone, 'Nomor telepon');
      const roomId = requiredNumber(body.room_id, 'Kamar', 1);
      const startDate = requiredText(body.start_date, 'Tanggal mulai sewa');
      const targetRoom = getRoom(roomId);
      if (!targetRoom) fail('Kamar yang dipilih tidak ditemukan.', 404);
      if (Number(existing.room_id) !== roomId && targetRoom.status !== 'Kosong') {
        fail('Kamar tujuan tidak kosong. Pilih kamar yang tersedia.', 409);
      }
      db.query(`
        UPDATE tenants SET name = ?, phone = ?, room_id = ?, start_date = ? WHERE id = ?
      `).run(name, phone, roomId, startDate, id);
      if (existing.room_id && Number(existing.room_id) !== roomId) {
        db.query("UPDATE rooms SET status = 'Kosong' WHERE id = ?").run(existing.room_id);
      }
      db.query("UPDATE rooms SET status = 'Terisi' WHERE id = ?").run(roomId);
      return json({ message: 'Data penghuni berhasil diperbarui.' });
    });
  }

  if (method === 'DELETE' && id !== null) {
    const existing = getTenant(id);
    if (!existing) fail('Data penghuni tidak ditemukan.', 404);
    db.query('DELETE FROM tenants WHERE id = ?').run(id);
    if (existing.room_id) db.query("UPDATE rooms SET status = 'Kosong' WHERE id = ?").run(existing.room_id);
    return json({ message: 'Data penghuni berhasil dihapus.' });
  }
  return null;
}

function handleBills(method, id, request) {
  if (method === 'GET' && id === null) return json(listBills());

  if (method === 'POST' && id === null) {
    return bodyOf(request).then((body) => {
      const tenantId = requiredNumber(body.tenant_id, 'Penghuni', 1);
      if (!getTenant(tenantId)) fail('Penghuni tidak ditemukan.', 404);
      const period = requiredText(body.period, 'Periode tagihan');
      const amount = requiredNumber(body.amount, 'Nominal tagihan');
      const dueDate = requiredText(body.due_date, 'Tanggal jatuh tempo');
      const status = allowed(body.status || 'Belum Lunas', ['Belum Lunas', 'Lunas'], 'Status tagihan');
      const result = db.query(`
        INSERT INTO bills (tenant_id, period, amount, due_date, status)
        VALUES (?, ?, ?, ?, ?)
      `).run(tenantId, period, amount, dueDate, status);
      return json({ message: 'Tagihan berhasil dibuat.', id: Number(result.lastInsertRowid) }, 201);
    });
  }

  if (method === 'PUT' && id !== null) {
    return bodyOf(request).then((body) => {
      const existing = db.query('SELECT * FROM bills WHERE id = ?').get(id);
      if (!existing) fail('Tagihan tidak ditemukan.', 404);
      const tenantId = requiredNumber(body.tenant_id, 'Penghuni', 1);
      if (!getTenant(tenantId)) fail('Penghuni tidak ditemukan.', 404);
      const period = requiredText(body.period, 'Periode tagihan');
      const amount = requiredNumber(body.amount, 'Nominal tagihan');
      const dueDate = requiredText(body.due_date, 'Tanggal jatuh tempo');
      const status = allowed(body.status, ['Belum Lunas', 'Lunas'], 'Status tagihan');
      db.query(`
        UPDATE bills SET tenant_id = ?, period = ?, amount = ?, due_date = ?, status = ? WHERE id = ?
      `).run(tenantId, period, amount, dueDate, status, id);
      return json({ message: 'Tagihan berhasil diperbarui.' });
    });
  }

  if (method === 'DELETE' && id !== null) {
    const existing = db.query('SELECT id FROM bills WHERE id = ?').get(id);
    if (!existing) fail('Tagihan tidak ditemukan.', 404);
    db.query('DELETE FROM bills WHERE id = ?').run(id);
    return json({ message: 'Tagihan berhasil dihapus.' });
  }
  return null;
}

function handleComplaints(method, id, request) {
  if (method === 'GET' && id === null) return json(listComplaints());

  if (method === 'POST' && id === null) {
    return bodyOf(request).then((body) => {
      const tenantId = requiredNumber(body.tenant_id, 'Penghuni', 1);
      const tenant = getTenant(tenantId);
      if (!tenant) fail('Penghuni tidak ditemukan.', 404);
      const title = requiredText(body.title, 'Judul komplain');
      const description = requiredText(body.description, 'Deskripsi komplain');
      const result = db.query(`
        INSERT INTO complaints (tenant_id, room_id, title, description, status)
        VALUES (?, ?, ?, ?, 'Baru')
      `).run(tenantId, tenant.room_id, title, description);
      return json({ message: 'Komplain berhasil dikirim.', id: Number(result.lastInsertRowid) }, 201);
    });
  }

  if (method === 'PUT' && id !== null) {
    return bodyOf(request).then((body) => {
      const existing = db.query('SELECT * FROM complaints WHERE id = ?').get(id);
      if (!existing) fail('Komplain tidak ditemukan.', 404);
      const title = requiredText(body.title, 'Judul komplain');
      const description = requiredText(body.description, 'Deskripsi komplain');
      const status = allowed(body.status, ['Baru', 'Diproses', 'Selesai'], 'Status komplain');
      db.query(`
        UPDATE complaints SET title = ?, description = ?, status = ? WHERE id = ?
      `).run(title, description, status, id);
      return json({ message: 'Komplain berhasil diperbarui.' });
    });
  }

  if (method === 'DELETE' && id !== null) {
    const existing = db.query('SELECT id FROM complaints WHERE id = ?').get(id);
    if (!existing) fail('Komplain tidak ditemukan.', 404);
    db.query('DELETE FROM complaints WHERE id = ?').run(id);
    return json({ message: 'Komplain berhasil dihapus.' });
  }
  return null;
}

async function serveFrontend(pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return new Response('Bad Request', { status: 400 });
  }

  const relativePath = decodedPath.replace(/^\/+/, '') || 'index.html';
  const baseDirectory = FRONTEND_DIST;
  const requestedFile = resolve(baseDirectory, relativePath);

  // Cegah path traversal agar file di luar folder hasil build tidak dapat dibaca.
  if (requestedFile !== baseDirectory && !requestedFile.startsWith(`${baseDirectory}${sep}`)) {
    return new Response('Not Found', { status: 404 });
  }

  const file = Bun.file(requestedFile);
  if (await file.exists()) {
    const isHtml = extname(requestedFile).toLowerCase() === '.html';
    return new Response(file, {
      headers: { 'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=31536000, immutable' }
    });
  }

  // Fallback untuk route aplikasi satu halaman (SPA).
  if (!extname(relativePath)) {
    const indexFile = Bun.file(join(baseDirectory, 'index.html'));
    if (await indexFile.exists()) {
      return new Response(indexFile, { headers: { 'Cache-Control': 'no-cache' } });
    }
  }

  return new Response('Not Found', { status: 404 });
}

Bun.serve({
  hostname: HOST,
  port: PORT,
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/health' && request.method === 'GET') {
      return json({ status: 'ok', application: 'KosSync API', database: 'SQLite aktif' });
    }

    if (path === '/api' || path.startsWith('/api/')) {
      const match = path.match(/^\/api\/(rooms|tenants|bills|complaints)(?:\/(\d+))?$/);
      if (!match) return json({ message: 'Endpoint tidak ditemukan.' }, 404);

      const resource = match[1];
      const id = match[2] ? Number(match[2]) : null;

      try {
        let result = null;
        if (resource === 'rooms') result = handleRooms(request.method, id, request);
        if (resource === 'tenants') result = handleTenants(request.method, id, request);
        if (resource === 'bills') result = handleBills(request.method, id, request);
        if (resource === 'complaints') result = handleComplaints(request.method, id, request);
        return (await result) || json({ message: 'Metode HTTP tidak didukung.' }, 405);
      } catch (error) {
        const status = error.status || (String(error.message).includes('UNIQUE constraint failed') ? 409 : 500);
        const message = status === 500 ? 'Terjadi kesalahan pada server. Periksa log backend.' : error.message;
        console.error(`[${request.method} ${path}]`, error);
        return json({ message }, status);
      }
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      return serveFrontend(path);
    }
    return json({ message: 'Metode HTTP tidak didukung.' }, 405);
  }
});

console.log(`KosSync berjalan pada ${HOST}:${PORT}`);
