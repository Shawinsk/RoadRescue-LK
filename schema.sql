PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY,
  radius INTEGER DEFAULT 25,
  maximum INTEGER DEFAULT 100,
  rate INTEGER NOT NULL CHECK (rate BETWEEN 0 AND 10000)
);

INSERT OR IGNORE INTO settings (id, rate) VALUES (1, 1000);

CREATE TABLE IF NOT EXISTS providers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  services TEXT NOT NULL,
  proof TEXT NOT NULL,
  active INTEGER NOT NULL CHECK (active = 0 OR length(proof) > 0),
  stars REAL DEFAULT 0,
  votes INTEGER DEFAULT 0,
  demo INTEGER DEFAULT 0,
  callsEnabled INTEGER NOT NULL DEFAULT 0 CHECK (callsEnabled IN (0, 1)),
  city TEXT DEFAULT '',
  verification TEXT DEFAULT 'Approved',
  contactName TEXT DEFAULT '',
  registration TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  created TEXT NOT NULL,
  provider INTEGER REFERENCES providers(id),
  name TEXT,
  phone TEXT,
  vehicle TEXT,
  service TEXT,
  lat REAL,
  lng REAL,
  note TEXT,
  status TEXT DEFAULT 'Pending',
  contact TEXT,
  price INTEGER,
  rate INTEGER,
  commission INTEGER,
  settlement TEXT DEFAULT 'Unpaid',
  receipt TEXT,
  settled TEXT,
  finished TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  booking INTEGER REFERENCES bookings(id),
  at TEXT,
  detail TEXT
);

CREATE TABLE IF NOT EXISTS reviews (
  booking INTEGER PRIMARY KEY REFERENCES bookings(id),
  stars INTEGER CHECK (stars BETWEEN 1 AND 5),
  comment TEXT
);

CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY,
  at TEXT,
  action TEXT,
  detail TEXT
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  name TEXT UNIQUE COLLATE NOCASE,
  active INTEGER DEFAULT 1
);

CREATE INDEX IF NOT EXISTS by_date ON bookings (created);
CREATE INDEX IF NOT EXISTS by_booking ON events (booking);

CREATE TABLE IF NOT EXISTS certificates (
  provider INTEGER PRIMARY KEY REFERENCES providers(id),
  extension TEXT NOT NULL CHECK(extension IN ('pdf','jpg','png')),
  document BLOB NOT NULL CHECK(length(document) BETWEEN 1 AND 2097152)
);
