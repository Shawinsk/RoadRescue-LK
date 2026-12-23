import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));

/* Config */

const isTestMode = process.env.RR_TEST === '1';
const createToken = () => randomBytes(24).toString('hex');
const nowIso = () => new Date().toISOString();

const DEFAULT_SERVICES = [
  'Towing',
  'Tyre repair',
  'Battery',
  'Mechanic',
  'Fuel delivery',
  'Lockout'
];

const STATUS_TRANSITIONS = {
  Pending: ['Contacted', 'Cancelled'],
  Contacted: ['Confirmed', 'Cancelled'],
  Confirmed: ['Dispatched', 'Cancelled'],
  Dispatched: ['Completed']
};

const CONTENT_TYPES = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  svg: 'image/svg+xml'
};

mkdirSync('data', { recursive: true });

const passwordFile = 'data/operator.txt';
if (!isTestMode && !existsSync(passwordFile)) {
  writeFileSync(passwordFile, createToken().slice(0, 14));
}

const adminPassword = isTestMode
  ? createToken()
  : readFileSync(passwordFile, 'utf8').trim();

if (adminPassword.length < 10) {
  throw Error('Use at least 10 characters in data/operator.txt');
}

const db = new DatabaseSync(isTestMode ? ':memory:' : 'data/road.sqlite');
db.exec(readFileSync('schema.sql', 'utf8'));

const queryOne = (sql, ...params) => db.prepare(sql).get(...params);
const queryAll = (sql, ...params) => db.prepare(sql).all(...params);
const execute = (sql, ...params) => db.prepare(sql).run(...params);

// DB migration
const hasCallsEnabledColumn = queryAll('PRAGMA table_info(providers)').some(
  column => column.name === 'callsEnabled'
);
if (!hasCallsEnabledColumn) {
  db.exec(`
    BEGIN IMMEDIATE;
    ALTER TABLE providers
      ADD COLUMN callsEnabled INTEGER NOT NULL DEFAULT 0 CHECK (callsEnabled IN (0, 1));
    UPDATE providers SET callsEnabled = 1 WHERE demo = 0;
    COMMIT;
  `);
}

// Backfill open jobs using the agreed fee and original rate.
db.exec(`UPDATE bookings SET commission = CAST((price * rate + 5000) / 10000 AS INTEGER)
         WHERE status IN ('Confirmed','Dispatched') AND commission IS NULL`);

function saveCertificate(id, encoded) {
  if (encoded == null) return;
  assertValid(typeof encoded === 'string' && encoded.length <= 2796204, 'Maximum certificate size is 2 MB');
  const bytes = Buffer.from(encoded, 'base64');
  const header = bytes.subarray(0, 8).toString('hex');
  const extension = header.startsWith('255044462d') ? 'pdf'
    : header.startsWith('ffd8ff') ? 'jpg'
    : header === '89504e470d0a1a0a' ? 'png' : null;
  assertValid(extension && bytes.length <= 2097152 && bytes.toString('base64') === encoded,
    'Upload a PDF, JPG or PNG up to 2 MB');
  execute('INSERT OR REPLACE INTO certificates VALUES (?, ?, ?)', id, extension, bytes);
}

const getActiveServices = () =>
  queryAll('SELECT name FROM categories WHERE active = 1').map(row => row.name);

if (!queryOne('SELECT id FROM categories LIMIT 1')) {
  for (const name of DEFAULT_SERVICES) {
    execute('INSERT INTO categories(name) VALUES(?)', name);
  }
}

if (!queryOne('SELECT id FROM providers LIMIT 1')) {
  const sampleProviders = [
    ['Summit Auto Care', 7.489, 80.368, [0, 1, 2, 3], 4.9, 82],
    ['Rapid Roadside', 7.475, 80.357, [0, 2, 4, 5], 4.8, 56],
    ['Metro Tyre Works', 7.497, 80.384, [1, 2, 3], 4.7, 38],
    ['Hilltop Motors', 7.46, 80.34, [0, 1, 3, 4, 5], 4.6, 23],
    ['Lake City Auto', 7.292, 80.632, [0, 1, 2, 3, 4, 5], 4.7, 42],
    ['Coastal Garage', 6.925, 79.86, [0, 1, 2, 3, 4, 5], 4.5, 17]
  ];

  for (const [index, [name, lat, lng, serviceIndexes, stars, votes]] of sampleProviders.entries()) {
    const city = index < 4 ? 'Kurunegala' : index === 4 ? 'Kandy' : 'Colombo';
    const serviceList = serviceIndexes.map(i => DEFAULT_SERVICES[i]).join('|');

    execute(
      `INSERT INTO providers(name, phone, lat, lng, services, proof, active, stars, votes, demo, city)
       VALUES(?, ?, ?, ?, ?, ?, 1, ?, ?, 1, ?)`,
      name,
      '000000000' + index,
      lat,
      lng,
      serviceList,
      'Sample verification',
      stars,
      votes,
      city
    );
  }
}

/* Helpers */

const BOOKING_JOIN_SQL = `
  SELECT
    b.*,
    p.name AS garage,
    CASE WHEN p.phone NOT LIKE '00%' THEN p.phone END AS dispatchPhone,
    CASE WHEN p.active AND p.callsEnabled THEN p.phone END AS providerPhone,
    p.demo,
    r.stars
  FROM bookings b
  JOIN providers p ON b.provider = p.id
  LEFT JOIN reviews r ON r.booking = b.id
`;

function assertValid(condition, message = 'Invalid input', status = 400) {
  if (!condition) {
    throw Object.assign(Error(message), { status });
  }
}

function readString(value, maxLength = 80, minLength = 1) {
  assertValid(
    typeof value === 'string' &&
      value.trim().length >= minLength &&
      value.trim().length <= maxLength
  );
  return value.trim();
}

function readNumber(value, min, max) {
  assertValid(
    ['number', 'string'].includes(typeof value) &&
      String(value).trim() &&
      Number(value) >= min &&
      Number(value) <= max,
    'Check number or coordinates'
  );
  return Number(value);
}

function readCoords(body) {
  return [readNumber(body.lat, 5.8, 9.95), readNumber(body.lng, 79.4, 82.1)];
}

function readPhone(value) {
  const normalized = readString(value, 24)
    .replace(/[ -]/g, '')
    .replace(/^\+94/, '0');
  assertValid(/^0[1-9]\d{8}$/.test(normalized), 'Enter a Sri Lankan phone number');
  return normalized;
}

// Haversine km
function distanceKm(lat1, lng1, lat2, lng2) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) *
      Math.cos(lat2 * rad) *
      Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function findNearbyProviders(body) {
  const [lat, lng] = readCoords(body);
  const maxRadius = queryOne('SELECT maximum FROM settings').maximum;
  const radius = readNumber(body.radius, 1, maxRadius);
  const enabledServices = getActiveServices();

  const rows = queryAll(
    `SELECT p.id, p.name, p.lat, p.lng, CASE WHEN p.callsEnabled THEN p.phone END AS phone, p.services, p.demo, p.city,
            p.votes + count(r.booking) AS total,
            p.stars * p.votes + coalesce(sum(r.stars), 0) AS points
     FROM providers p
     LEFT JOIN bookings b ON b.provider = p.id
     LEFT JOIN reviews r ON b.id = r.booking
     WHERE p.active = 1 AND p.proof <> ''
     GROUP BY p.id`
  );

  return rows
    .map(provider => ({
      ...provider,
      services: provider.services
        .split('|')
        .filter(service => enabledServices.includes(service))
        .join('|')
    }))
    .filter(provider => provider.services)
    .filter(provider => !body.service || provider.services.split('|').includes(body.service))
    .map(provider => {
      const km = distanceKm(lat, lng, provider.lat, provider.lng);
      // Weighted score
      const adjustedRating = (provider.points + 11.4) / (provider.total + 3) / 5;
      const score = 60 * (1 - km / radius) + 40 * adjustedRating;

      return {
        ...provider,
        km,
        score,
        rating: provider.total ? provider.points / provider.total : 0
      };
    })
    .filter(provider => provider.km <= radius)
    .sort((a, b) => {
      if (body.sort === 'Nearest') return a.km - b.km;
      if (body.sort === 'Top rated') return b.rating - a.rating;
      return b.score - a.score;
    });
}

function recordBookingEvent(bookingId, message) {
  execute('INSERT INTO events VALUES(NULL, ?, ?, ?)', bookingId, nowIso(), message);
}

function writeAuditLog(action, detail) {
  execute('INSERT INTO audit VALUES(NULL, ?, ?, ?)', nowIso(), action, String(detail));
}

function fetchBookingsReport(body) {
  for (const date of [body.from, body.to]) {
    const isValidDate =
      /^\d{4}-\d\d-\d\d$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().startsWith(date);
    assertValid(isValidDate, 'Invalid date');
  }

  assertValid(body.from <= body.to, 'Start date must precede end date');

  return queryAll(
    `${BOOKING_JOIN_SQL}
     WHERE date(b.created, '+330 minutes') BETWEEN ? AND ?
     ORDER BY b.id DESC`,
    body.from,
    body.to
  );
}

/* API router */

const sessions = new Map();
let failedLogins = [];
let lookupAttempts = [];

function handleApi(path, body, req, res) {
  const sessionId = req.headers.cookie?.match(/(?:^|; )rr=([a-f0-9]+)/)?.[1];
  const isAdmin = sessions.get(sessionId) > Date.now();
  const setSessionCookie = value =>
    res.setHeader('Set-Cookie', `rr=${value}; Path=/; HttpOnly; SameSite=Strict`);

  const services = getActiveServices();
  const settings = queryOne('SELECT * FROM settings');

  // Public

  if (path === '/init') {
    return {
      services,
      radius: settings.radius,
      maximum: settings.maximum,
      admin: isAdmin,
      day: new Date(Date.now() + 19800000).toISOString().slice(0, 10)
    };
  }

  if (path === '/login') {
    failedLogins = failedLogins.filter(timestamp => timestamp > Date.now() - 60000);
    assertValid(failedLogins.length < 8, 'Try again in a minute', 429);

    if (body.password !== adminPassword) {
      failedLogins.push(Date.now());
      assertValid(false, 'Incorrect password', 401);
    }

    const token = createToken();
    sessions.set(token, Date.now() + 8 * 3600000);
    setSessionCookie(token);
    return {};
  }

  if (path === '/logout') {
    sessions.delete(sessionId);
    setSessionCookie('');
    return {};
  }

  if (path === '/find') {
    return findNearbyProviders(body);
  }

  if (path === '/detail') {
    const provider = findNearbyProviders({
      ...body,
      service: '',
      radius: settings.maximum
    }).find(item => item.id === Number(body.id));

    assertValid(provider, 'Provider unavailable at this location');

    const reviews = queryAll(
      `SELECT r.stars, r.comment
       FROM reviews r
       JOIN bookings b ON r.booking = b.id
       WHERE b.provider = ?
       ORDER BY r.booking DESC
       LIMIT 10`,
      provider.id
    );

    return { ...provider, reviews };
  }

  if (path === '/lookup') {
    lookupAttempts = lookupAttempts.filter(timestamp => timestamp > Date.now() - 60000);
    assertValid(lookupAttempts.length < 6, 'Try again in a minute', 429);
    lookupAttempts.push(Date.now());

    const numericId = Number(readString(body.code).replace(/^RR-/i, ''));
    const result = queryOne(
      'SELECT token FROM bookings WHERE id = ? AND phone = ?',
      numericId,
      readPhone(body.phone)
    );
    assertValid(result, 'Check your booking code and phone number');
    return result;
  }

  if (path === '/register') {
    const [lat, lng] = readCoords(body);
    assertValid(
      Array.isArray(body.services) &&
        body.services.length &&
        body.services.every(item => services.includes(item)),
      'Select services'
    );

    const result = execute(
      `INSERT INTO providers(name, phone, lat, lng, services, proof, active, city, verification, contactName, registration)
       VALUES(?, ?, ?, ?, ?, '', 0, ?, 'Pending', ?, ?)`,
      readString(body.name),
      readPhone(body.phone),
      lat,
      lng,
      body.services.join('|'),
      readString(body.city),
      readString(body.contactName),
      readString(body.registration, 150, 0)
    );

    saveCertificate(result.lastInsertRowid, body.certificate);
    writeAuditLog('Application', result.lastInsertRowid);
    return {};
  }

  if (path === '/book') {
    const [lat, lng] = readCoords(body);
    const provider = queryOne(
      'SELECT * FROM providers WHERE id = ? AND active = 1 AND proof <> ?',
      body.provider ?? null,
      ''
    );

    assertValid(
      provider &&
        services.includes(body.service) &&
        provider.services.split('|').includes(body.service),
      'Service unavailable. Refresh results.'
    );

    const token = createToken();
    const result = execute(
      `INSERT INTO bookings(token, created, provider, name, phone, vehicle, service, lat, lng, note)
       VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      token,
      nowIso(),
      provider.id,
      readString(body.name),
      readPhone(body.phone),
      readString(body.vehicle),
      body.service,
      lat,
      lng,
      readString(body.note || '', 250, 0)
    );

    const bookingId = result.lastInsertRowid;
    recordBookingEvent(bookingId, 'Request received');
    return { id: bookingId, token };
  }

  if (path === '/track' || path === '/review') {
    const booking = queryOne(
      `${BOOKING_JOIN_SQL} WHERE b.token = ?`,
      readString(body.token, 48, 48)
    );
    assertValid(booking, 'Booking not found', 404);

    if (path === '/review') {
      assertValid(
        booking.status === 'Completed' && !booking.stars,
        'Only one review per completed booking',
        409
      );
      const stars = readNumber(body.stars, 1, 5);
      assertValid(Number.isInteger(stars));
      execute(
        'INSERT INTO reviews VALUES(?, ?, ?)',
        booking.id,
        stars,
        readString(body.comment || '', 300, 0)
      );
      return {};
    }

    const { id, status, garage, price, service, stars } = booking;
    return {
      id,
      status,
      garage,
      price,
      service,
      stars,
      providerPhone: booking.providerPhone,
      events: queryAll('SELECT at, detail FROM events WHERE booking = ? ORDER BY id', id)
    };
  }

  // Admin

  assertValid(isAdmin, 'Sign in to continue', 401);

  if (path === '/certificate') {
    const file = queryOne('SELECT * FROM certificates WHERE provider = ?', body.id);
    assertValid(file, 'Certificate unavailable', 404);
    writeAuditLog('Certificate download', file.provider);
    return { extension: file.extension, data: Buffer.from(file.document).toString('base64') };
  }

  if (path === '/settle') {
    assertValid(['Collected', 'Waived'].includes(body.status));
    const reference = readString(body.reference, 100);
    const result = execute(
      `UPDATE bookings
       SET settlement = ?, receipt = ?, settled = ?
       WHERE id = ? AND status = 'Completed' AND settlement = 'Unpaid'`,
      body.status,
      reference,
      nowIso(),
      body.id
    );

    assertValid(result.changes, 'Already settled or unavailable');
    writeAuditLog(body.status, `Booking ${body.id} / ${reference}`);
    return {};
  }

  if (path === '/category') {
    const name = readString(body.name, 35);
    assertValid(!name.includes('|') && !/^[=+@-]/.test(name));

    if (body.id) {
      const existing = queryOne('SELECT * FROM categories WHERE id = ?', body.id);
      assertValid(existing);
      assertValid(!existing.active || body.active || services.length > 1, 'Keep one category active');

      execute(
        'UPDATE categories SET name = ?, active = ? WHERE id = ?',
        name,
        Number(Boolean(body.active)),
        existing.id
      );

      for (const provider of queryAll('SELECT id, services FROM providers')) {
        const renamedServices = provider.services
          .split('|')
          .map(service => (service === existing.name ? name : service))
          .join('|');
        execute('UPDATE providers SET services = ? WHERE id = ?', renamedServices, provider.id);
      }
    } else {
      execute('INSERT INTO categories(name) VALUES(?)', name);
    }

    writeAuditLog('Category', name);
    return {};
  }

  if (path === '/desk') {
    return {
      settings,
      pending: queryAll("SELECT id, service, status FROM bookings WHERE status = 'Pending' ORDER BY id"),
      categories: queryAll('SELECT * FROM categories'),
      logs: queryAll('SELECT * FROM audit ORDER BY id DESC'),
      providers: queryAll('SELECT p.*, c.extension AS certificateType FROM providers p LEFT JOIN certificates c ON c.provider = p.id ORDER BY p.id DESC'),
      rate: queryOne('SELECT rate FROM settings').rate,
      rows: fetchBookingsReport(body).map(({ token, ...row }) => row)
    };
  }

  if (path === '/rate') {
    const maximum = readNumber(body.maximum ?? settings.maximum, 1, 100);
    const rateBasisPoints = Math.round(readNumber(body.rate, 0, 100) * 100);
    const radius = readNumber(body.radius ?? settings.radius, 1, maximum);

    execute('UPDATE settings SET rate = ?, radius = ?, maximum = ?', rateBasisPoints, radius, maximum);
    writeAuditLog('Settings', `Commission ${body.rate}%`);
    return {};
  }

  if (path === '/provider') {
    const [lat, lng] = readCoords(body);
    assertValid(
      Array.isArray(body.services) &&
        body.services.length &&
        body.services.every(name => queryOne('SELECT id FROM categories WHERE name = ?', name)),
      'Select services'
    );

    const proof = readString(body.proof || '', 150, 0);
    const existing = body.id ? queryOne('SELECT * FROM providers WHERE id = ?', body.id) : null;
    assertValid(!body.id || existing, 'Unknown provider');

    const callsEnabled = body.callsEnabled ?? Boolean(existing?.callsEnabled ?? true);
    assertValid(typeof callsEnabled === 'boolean', 'Invalid calling option');

    // Demo phone
    const isDemoPlaceholder =
      existing?.demo && !callsEnabled && /^000000000[0-9]$/.test(existing.phone);
    const hasValidProof =
      /^(BR|Call): .+/.test(proof) ||
      (isDemoPlaceholder && !body.phone && proof === 'Sample verification');
    assertValid(!body.active || hasValidProof, 'Record BR or call verification first');

    const phone = isDemoPlaceholder && !body.phone ? existing.phone : readPhone(body.phone);
    if (existing && existing.phone !== phone && existing.proof.startsWith('Call:') && proof === existing.proof) {
      assertValid(false, 'Update the call record for this number or clear it and mark the provider pending');
    }
    const values = [
      readString(body.name),
      phone,
      lat,
      lng,
      body.services.join('|'),
      proof,
      Number(Boolean(body.active))
    ];

    if (existing) {
      execute(
        'UPDATE providers SET name = ?, phone = ?, lat = ?, lng = ?, services = ?, proof = ?, active = ? WHERE id = ?',
        ...values,
        body.id
      );
    }

    const providerId =
      existing?.id ??
      execute(
        'INSERT INTO providers(name, phone, lat, lng, services, proof, active) VALUES(?, ?, ?, ?, ?, ?, ?)',
        ...values
      ).lastInsertRowid;

    const verificationState = body.verification || (proof ? 'Approved' : 'Pending');
    assertValid(
      ['Approved', 'Pending', 'Rejected', 'Suspended'].includes(verificationState) &&
        (!body.active || verificationState === 'Approved') &&
        (verificationState !== 'Approved' || hasValidProof),
      'Check verification and active status'
    );

    execute(
      'UPDATE providers SET city = ?, verification = ?, callsEnabled = ? WHERE id = ?',
      readString(body.city ?? existing?.city ?? '', 80, 0),
      verificationState,
      Number(callsEnabled),
      providerId
    );

    saveCertificate(providerId, body.certificate);
    writeAuditLog(
      `Provider ${providerId}`,
      `${verificationState}${body.active ? ' / Active' : ' / Inactive'}`
    );
    return {};
  }

  if (path === '/change') {
    const booking = queryOne(`${BOOKING_JOIN_SQL} WHERE b.id = ?`, body.id ?? null);
    assertValid(booking, 'Unknown booking');

    const nextStatus = body.status;
    assertValid(
      STATUS_TRANSITIONS[booking.status]?.includes(nextStatus),
      'Invalid transition. Refresh the dashboard.',
      409
    );

    let { price, rate, contact, commission } = booking;

    if (nextStatus === 'Contacted') {
      assertValid(['Call', 'Message'].includes(body.contact), 'Select contact method');
      contact = body.contact;
    }

    if (nextStatus === 'Confirmed') {
      const provider = queryOne('SELECT active FROM providers WHERE id = ?', booking.provider);
      assertValid(provider.active, 'Provider inactive');
      price = Math.round(readNumber(body.price, 1, 10000000) * 100);
      rate = queryOne('SELECT rate FROM settings').rate;
      commission = Math.round((price * rate) / 10000);
    } else if (nextStatus === 'Cancelled') {
      commission = null;
    }

    execute(
      'UPDATE bookings SET status = ?, contact = ?, price = ?, rate = ?, commission = ? WHERE id = ?',
      nextStatus,
      contact,
      price,
      rate,
      commission,
      booking.id
    );

    if (nextStatus === 'Completed') {
      execute('UPDATE bookings SET finished = ? WHERE id = ?', nowIso(), booking.id);
    }

    writeAuditLog(`Booking ${booking.id}`, nextStatus);
    recordBookingEvent(
      booking.id,
      nextStatus === 'Contacted' ? `Provider contacted by ${contact}` : nextStatus
    );
    return {};
  }

  assertValid(false, 'Not found', 404);
}

/* Video stream */

function serveVideoStream(req, res) {
  const filePath = 'frontend/dist/recovery.mp4';
  const fileSize = statSync(filePath).size;
  const rangeHeader = req.headers.range;
  let start = 0;
  let end = fileSize - 1;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', 'video/mp4');

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (match && match[1]) {
      start = Number(match[1]);
      if (match[2]) end = Math.min(end, Number(match[2]));
    } else if (match && match[2]) {
      start = Math.max(0, fileSize - Number(match[2]));
    } else {
      start = fileSize;
    }

    if (start >= fileSize || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
      return res.end();
    }

    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
  }

  res.setHeader('Content-Length', end - start + 1);
  if (req.method === 'HEAD') return res.end();

  const stream = createReadStream(filePath, { start, end });
  res.on('close', () => stream.destroy());
  stream.on('error', () => res.destroy());
  return stream.pipe(res);
}

/* HTTP server */

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' https://tile.openstreetmap.org; frame-src https://www.google.com; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
  );

  try {
    assertValid(
      req.headers.host === `127.0.0.1:${server.address().port}`,
      'Use the printed local URL',
      403
    );

    if (req.method === 'GET' || req.method === 'HEAD') {
      const pathname = new URL(req.url, 'http://localhost').pathname;
      if (pathname === '/recovery.mp4') {
        return serveVideoStream(req, res);
      }

      const isStaticAsset = /^\/(assets\/[a-zA-Z0-9_-]+\.(css|js)|rescue\.svg|road\.webp)$/.test(
        pathname
      );
      const assetPath = isStaticAsset ? pathname.slice(1) : 'index.html';
      const extension = assetPath.split('.')[1];
      const mimeType = assetPath.endsWith('.webp')
        ? 'image/webp'
        : `${CONTENT_TYPES[extension]}; charset=utf-8`;

      res.setHeader('Content-Type', mimeType);
      return res.end(readFileSync(`frontend/dist/${assetPath}`));
    }

    res.setHeader('Content-Type', 'application/json');
    const isValidPost =
      req.method === 'POST' &&
      req.headers['content-type'] === 'application/json' &&
      (!req.headers.origin || req.headers.origin === `http://${req.headers.host}`);
    assertValid(isValidPost, 'Invalid request', 403);

    let rawBody = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      rawBody += chunk;
      const allowsUpload = ['/register', '/provider'].includes(req.url);
      assertValid(rawBody.length < (allowsUpload ? 2810000 : 12000), 'Request too large', 413);
    }

    const payload = JSON.parse(rawBody);
    assertValid(payload && typeof payload === 'object');
    if (rawBody.length >= 12000) {
      const { certificate, ...fields } = payload;
      assertValid(JSON.stringify(fields).length < 12000, 'Form too large', 413);
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const result = handleApi(req.url, payload, req, res);
      db.exec('COMMIT');
      res.end(JSON.stringify(result));
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch (err) {
    res.statusCode = err.status || 400;
    res.end(JSON.stringify({ error: err.status ? err.message : 'Check request fields' }));
  }
});

server.listen(Number(process.env.PORT ?? 3200), '127.0.0.1', () => {
  console.log(`RoadRescue LK   http://127.0.0.1:${server.address().port}`);
  console.log(`Local admin password: ${adminPassword}`);
});
