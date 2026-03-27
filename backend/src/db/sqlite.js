const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

let db = null;

async function init() {
  const dbPath = path.resolve(__dirname, '../../', process.env.DB_PATH || './data/skplus_saas.db');
  const dbDir = path.dirname(dbPath);

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  await db.run('PRAGMA journal_mode = WAL');
  await db.run('PRAGMA foreign_keys = ON');

  // Execute migrations in order
  const sqlDir = path.resolve(__dirname, '../../sql');
  const files = fs.readdirSync(sqlDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(sqlDir, file), 'utf-8');
    await db.exec(sql);
    console.log(`[DB] Migration aplicada: ${file}`);
  }

  console.log(`[DB] SQLite iniciado: ${dbPath}`);
  return db;
}

async function close() {
  if (db) {
    await db.close();
    db = null;
  }
}

function getDb() {
  if (!db) throw new Error('Banco nao inicializado. Chame init() primeiro.');
  return db;
}

async function get(sql, params = []) {
  return getDb().get(sql, params);
}

async function all(sql, params = []) {
  return getDb().all(sql, params);
}

async function run(sql, params = []) {
  return getDb().run(sql, params);
}

function isConnected() {
  return db !== null;
}

module.exports = { init, close, get, all, run, isConnected, getDb };
