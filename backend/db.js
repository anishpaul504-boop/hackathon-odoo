import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'data', 'hrms.sqlite');

let SQL = null;
let db = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  logo TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  login_id TEXT UNIQUE NOT NULL,
  company_id INTEGER NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'employee', -- 'admin' | 'employee'
  department TEXT,
  designation TEXT,
  manager TEXT,
  join_date TEXT,
  dob TEXT,
  address TEXT,
  personal_email TEXT,
  gender TEXT,
  marital_status TEXT,
  about TEXT,
  interests TEXT,
  avatar TEXT,
  status TEXT DEFAULT 'present', -- present | on_leave | absent
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (company_id) REFERENCES companies(id)
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  check_in TEXT,
  check_out TEXT,
  status TEXT DEFAULT 'present', -- present | absent | half_day | leave
  UNIQUE(user_id, date),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS leave_balances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL, -- paid_time_off | sick_leave | unpaid_leave
  allocated REAL DEFAULT 0,
  used REAL DEFAULT 0,
  UNIQUE(user_id, type),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  days REAL DEFAULT 1,
  remarks TEXT,
  attachment TEXT,
  status TEXT DEFAULT 'pending', -- pending | approved | rejected
  admin_comment TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS salaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE NOT NULL,
  compensation_type TEXT DEFAULT 'fixed',
  monthly_wage REAL DEFAULT 0,
  yearly_wage REAL DEFAULT 0,
  working_days_per_week INTEGER DEFAULT 5,
  block_hours REAL DEFAULT 8,
  basic_salary_pct REAL DEFAULT 50,
  hra_pct REAL DEFAULT 50,
  standard_allowance_pct REAL DEFAULT 9.5,
  fixed_travel_allowance_pct REAL DEFAULT 8.335,
  pf_pct REAL DEFAULT 12,
  professional_tax REAL DEFAULT 200,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
`;

function persist() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

async function init() {
  if (db) return db;
  SQL = await initSqlJs({});
  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  db.run(SCHEMA);
  persist();
  return db;
}

function run(sql, params = []) {
  db.run(sql, params);
  const idRes = db.exec('SELECT last_insert_rowid() as id');
  const id = idRes[0] ? idRes[0].values[0][0] : null;
  persist();
  return id;
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function get(sql, params = []) {
  const rows = all(sql, params);
  return rows[0] || null;
}

export default { init, run, all, get, persist };
