import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Pada hosting, arahkan DATA_DIR ke volume persisten (contoh: /data).
// Saat lokal, database tetap berada di backend/data.
const dataDirectory = process.env.DATA_DIR || join(import.meta.dir, '../data');
mkdirSync(dataDirectory, { recursive: true });

export const db = new Database(join(dataDirectory, 'kossync.sqlite'), {
  create: true,
  strict: true
});

db.exec('PRAGMA foreign_keys = ON;');
db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_number TEXT NOT NULL UNIQUE,
    room_type TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    status TEXT NOT NULL DEFAULT 'Kosong'
      CHECK (status IN ('Kosong', 'Terisi', 'Perbaikan')),
    facilities TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS tenants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    room_id INTEGER UNIQUE REFERENCES rooms(id) ON DELETE SET NULL,
    start_date TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE SET NULL,
    period TEXT NOT NULL,
    amount INTEGER NOT NULL CHECK (amount >= 0),
    due_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Belum Lunas'
      CHECK (status IN ('Belum Lunas', 'Lunas'))
  );

  CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tenant_id INTEGER REFERENCES tenants(id) ON DELETE SET NULL,
    room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Baru'
      CHECK (status IN ('Baru', 'Diproses', 'Selesai')),
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
`);

function seedDatabase() {
  const count = db.query('SELECT COUNT(*) AS total FROM rooms').get().total;
  if (count > 0) return;

  const insertRoom = db.query(`
    INSERT INTO rooms (room_number, room_type, price, status, facilities)
    VALUES (?, ?, ?, ?, ?)
  `);
  const roomSamples = [
    ['A-01', 'Standard', 750000, 'Terisi', 'Kasur, lemari, meja'],
    ['A-02', 'Standard', 750000, 'Terisi', 'Kasur, lemari, meja'],
    ['A-03', 'Standard', 750000, 'Kosong', 'Kasur, lemari, meja'],
    ['A-04', 'Standard', 750000, 'Kosong', 'Kasur, lemari, meja'],
    ['B-01', 'Deluxe', 950000, 'Terisi', 'Kasur, lemari, meja, kamar mandi dalam'],
    ['B-02', 'Deluxe', 950000, 'Kosong', 'Kasur, lemari, meja, kamar mandi dalam'],
    ['B-03', 'Deluxe', 950000, 'Perbaikan', 'Kasur, lemari, kamar mandi dalam'],
    ['C-01', 'Premium', 1200000, 'Terisi', 'AC, kasur, lemari, kamar mandi dalam']
  ];
  for (const room of roomSamples) insertRoom.run(...room);

  const getRoomId = db.query('SELECT id FROM rooms WHERE room_number = ?');
  const insertTenant = db.query(`
    INSERT INTO tenants (name, phone, room_id, start_date) VALUES (?, ?, ?, ?)
  `);
  const tenantSamples = [
    ['Andi Pratama', '081234567801', 'A-01', '2026-08-01'],
    ['Siti Aisyah', '081234567802', 'A-02', '2026-09-01'],
    ['Budi Santoso', '081234567803', 'B-01', '2026-10-01'],
    ['Rizki Maulana', '081234567804', 'C-01', '2026-11-01']
  ];
  const tenantIds = {};
  for (const [name, phone, roomNumber, startDate] of tenantSamples) {
    const result = insertTenant.run(name, phone, getRoomId.get(roomNumber).id, startDate);
    tenantIds[name] = Number(result.lastInsertRowid);
  }

  const insertBill = db.query(`
    INSERT INTO bills (tenant_id, period, amount, due_date, status)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertBill.run(tenantIds['Andi Pratama'], 'Desember 2026', 750000, '2026-12-10', 'Lunas');
  insertBill.run(tenantIds['Siti Aisyah'], 'Desember 2026', 750000, '2026-12-10', 'Belum Lunas');
  insertBill.run(tenantIds['Budi Santoso'], 'Desember 2026', 950000, '2026-12-12', 'Belum Lunas');
  insertBill.run(tenantIds['Rizki Maulana'], 'Desember 2026', 1200000, '2026-12-15', 'Lunas');

  const insertComplaint = db.query(`
    INSERT INTO complaints (tenant_id, room_id, title, description, status)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertComplaint.run(tenantIds['Andi Pratama'], getRoomId.get('A-01').id,
    'Lampu kamar mati', 'Lampu utama kamar tidak dapat dinyalakan.', 'Baru');
  insertComplaint.run(tenantIds['Siti Aisyah'], getRoomId.get('A-02').id,
    'Keran air bocor', 'Keran kamar mandi menetes terus-menerus.', 'Diproses');
  insertComplaint.run(tenantIds['Budi Santoso'], getRoomId.get('B-01').id,
    'Kunci pintu macet', 'Kunci pintu kamar sulit diputar.', 'Selesai');
}

seedDatabase();
