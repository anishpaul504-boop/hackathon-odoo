import db from './db.js';

export function generateLoginId(companyName, firstName, lastName, joinDate) {
  const cc = (companyName || 'XX').replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase().padEnd(2, 'X');
  const fl = ((firstName?.[0] || 'X') + (lastName?.[0] || 'X')).toUpperCase();
  const year = new Date(joinDate || Date.now()).getFullYear();

  const rows = db.all(
    `SELECT login_id FROM users WHERE login_id LIKE ?`,
    [`${cc}${fl}${year}%`]
  );
  let maxSerial = 0;
  for (const r of rows) {
    const serialStr = r.login_id.slice(-4);
    const serial = parseInt(serialStr, 10);
    if (!isNaN(serial) && serial > maxSerial) maxSerial = serial;
  }
  const serial = String(maxSerial + 1).padStart(4, '0');
  return `${cc}${fl}${year}${serial}`;
}

export function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let pass = '';
  for (let i = 0; i < 10; i++) pass += chars[Math.floor(Math.random() * chars.length)];
  return pass;
}

export function toPublicUser(u) {
  if (!u) return u;
  const { password_hash, ...rest } = u;
  return rest;
}
