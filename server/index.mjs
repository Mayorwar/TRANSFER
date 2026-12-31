import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'db.json');
const PORT = Number(process.env.PORT || 4000);

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, s, 32).toString('hex');
  return `${s}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, original] = String(stored || '').split(':');
  if (!salt || !original) return false;
  const candidate = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(original, 'hex'), Buffer.from(candidate, 'hex'));
}

function generateNuban() {
  const rest = String(Math.floor(1000000 + Math.random() * 9000000));
  return `809${rest}`;
}

function toKobo(naira) {
  return Math.round(Number(naira || 0) * 100);
}

function fromKobo(kobo) {
  return Math.round(kobo) / 100;
}

function generateTxRef(prefix = 'TRF') {
  return `${prefix}-${Date.now().toString().slice(-5)}${Math.floor(10 + Math.random() * 89)}`;
}

function createCleanAccountState(user) {
  return {
    brand: 'TRANSFER',
    balance: 3000,
    hideBalance: false,
    roundUpSaved: 0,
    roundUpEnabled: false,
    activeVaultId: '',
    vaults: [],
    escrows: [],
    familyWallets: [],
    receipts: [],
    activities: [
      {
        id: `act-welcome-${Date.now()}`,
        title: 'Opening Account Balance',
        subtitle: `${user.fullName} • Acct ${user.accountNumber}`,
        amount: 3000,
        direction: 'credit',
        timestamp: 'Just now',
        category: 'transfer',
      },
    ],
    soundboxEnabled: true,
    soundboxLang: 'en',
    merchantDailyTotal: 0,
    merchantTxCount: 0,
  };
}

function createInitialDb() {
  return {
    users: [],
    sessions: {},
    states: {},
  };
}

function loadDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const initial = createInitialDb();
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users)) {
      const initial = createInitialDb();
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    parsed.sessions = parsed.sessions || {};
    parsed.states = parsed.states || {};
    return parsed;
  } catch {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function sanitizeUser(u) {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    bvn: u.bvn,
    accountNumber: u.accountNumber,
    createdAt: u.createdAt,
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end(payload);
}

// SSE subscribers keyed by userId
const sseClients = new Map();

function broadcastToUser(userId, eventName, payload) {
  const set = sseClients.get(userId);
  if (!set || set.size === 0) return;
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) {
    try {
      res.write(frame);
    } catch {
      set.delete(res);
    }
  }
}

function getAuthSession(req, urlObj, db) {
  const header = req.headers.authorization || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const token = bearer || urlObj.searchParams.get('token') || '';
  if (!token) return null;
  const session = db.sessions[token];
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) return null;
  return { token, session, user };
}

// Initialize DB file immediately on boot
loadDb();

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    });
    res.end();
    return;
  }

  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  try {
    // Health check
    if (req.method === 'GET' && pathname === '/api/health') {
      const db = loadDb();
      return sendJson(res, 200, {
        status: 'online',
        usersCount: db.users.length,
        timestamp: new Date().toISOString(),
      });
    }

    // SIGN UP -> Saves user into server/db.json dummy database
    if (req.method === 'POST' && pathname === '/api/auth/signup') {
      const body = await readJsonBody(req);
      const fullName = String(body.fullName || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').replace(/[\s-]+/g, '');
      const phoneDigits = phone.replace(/\D/g, '');
      const bvn = String(body.bvn || '').replace(/\D/g, '').slice(0, 11);
      const password = String(body.password || '');

      if (!fullName || !email || !phone || password.length < 6) {
        return sendJson(res, 400, {
          error: 'Please fill in full name, email, telephone number, and a password (min 6 characters).',
        });
      }

      if (phoneDigits.length < 10) {
        return sendJson(res, 400, {
          error: 'Please enter a valid telephone number (at least 10 digits).',
        });
      }

      const accountNumber = phoneDigits.slice(-10);

      const db = loadDb();
      const duplicate = db.users.find(
        (u) =>
          u.email.toLowerCase() === email ||
          u.phone === phone ||
          u.accountNumber === accountNumber
      );
      if (duplicate) {
        return sendJson(res, 409, {
          error: 'An account with this email or telephone number already exists. Please log in.',
        });
      }

      const newUser = {
        id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        fullName,
        email,
        phone,
        bvn: bvn.length === 11 ? bvn : `222${String(Math.floor(10000000 + Math.random() * 89999999))}`,
        accountNumber,
        passwordHash: hashPassword(password),
        faceVerifiedAt: null,
        createdAt: new Date().toISOString(),
      };

      db.users.push(newUser);
      db.states[newUser.id] = createCleanAccountState(newUser);
      saveDb(db);

      return sendJson(res, 201, {
        ok: true,
        message: `Account created! Your account number is ${accountNumber}. Please log in to continue.`,
        user: sanitizeUser(newUser),
      });
    }

    // LOGIN -> Validates credentials against server/db.json & returns session requiring face verification
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!identifier || !password) {
        return sendJson(res, 400, { error: 'Enter your email/telephone and password.' });
      }

      const db = loadDb();
      const cleanPhone = identifier.replace(/[\s-]+/g, '');
      const idDigits = identifier.replace(/\D/g, '');
      const maybeAcct = idDigits.length >= 10 ? idDigits.slice(-10) : '';
      const user = db.users.find(
        (u) =>
          u.email.toLowerCase() === identifier ||
          u.phone === cleanPhone ||
          (maybeAcct && u.accountNumber === maybeAcct)
      );

      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, {
          error: 'Invalid credentials. Check your email/phone and password.',
        });
      }

      const token = crypto.randomBytes(24).toString('hex');
      db.sessions[token] = {
        userId: user.id,
        faceVerified: false,
        createdAt: new Date().toISOString(),
      };
      saveDb(db);

      return sendJson(res, 200, {
        ok: true,
        token,
        requiresFaceVerification: true,
        user: sanitizeUser(user),
      });
    }

    // FACE VERIFICATION -> Completes biometric step and unlocks real-time account session
    if (req.method === 'POST' && pathname === '/api/auth/verify-face') {
      const db = loadDb();
      const auth = getAuthSession(req, urlObj, db);
      if (!auth) {
        return sendJson(res, 401, { error: 'Session expired. Please log in again.' });
      }

      const body = await readJsonBody(req);
      const method = body.method === 'camera' ? 'Live Camera Liveness' : 'Biometric Sensor Verification';

      auth.session.faceVerified = true;
      auth.session.faceVerifiedAt = new Date().toISOString();
      auth.session.verificationMethod = method;
      auth.user.faceVerifiedAt = auth.session.faceVerifiedAt;
      saveDb(db);

      return sendJson(res, 200, {
        ok: true,
        faceVerified: true,
        method,
        user: sanitizeUser(auth.user),
      });
    }

    // GET CURRENT SESSION
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      const db = loadDb();
      const auth = getAuthSession(req, urlObj, db);
      if (!auth) {
        return sendJson(res, 401, { error: 'Not authenticated' });
      }
      return sendJson(res, 200, {
        ok: true,
        faceVerified: Boolean(auth.session.faceVerified),
        user: sanitizeUser(auth.user),
      });
    }

    // LOGOUT
    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      const db = loadDb();
      const auth = getAuthSession(req, urlObj, db);
      if (auth) {
        delete db.sessions[auth.token];
        saveDb(db);
      }
      return sendJson(res, 200, { ok: true });
    }

    // LIVE EXACT-MATCH ACCOUNT LOOKUP BY 10-DIGIT NUBAN OR PHONE (NO PUBLIC DIRECTORY FOR PRIVACY)
    if (req.method === 'GET' && pathname === '/api/accounts/lookup') {
      const db = loadDb();
      const auth = getAuthSession(req, urlObj, db);
      if (!auth || !auth.session.faceVerified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }
      const rawQuery = (urlObj.searchParams.get('accountNumber') || '').replace(/\D/g, '');
      if (rawQuery.length < 10) {
        return sendJson(res, 200, { ok: true, found: false });
      }
      const matched = db.users.find(
        (u) =>
          u.accountNumber === rawQuery ||
          u.phone.replace(/\D/g, '').endsWith(rawQuery.slice(-10))
      );
      if (!matched) {
        return sendJson(res, 200, { ok: true, found: false });
      }
      return sendJson(res, 200, {
        ok: true,
        found: true,
        isSelf: matched.id === auth.user.id,
        account: {
          id: matched.id,
          fullName: matched.fullName,
          accountNumber: matched.accountNumber,
          phone: matched.phone,
          bank: 'TRANSFER MFB',
        },
      });
    }

    // ATOMIC REALTIME MONEY DISPENSE (MAIN WALLET OR AUTO-DRIP VAULT -> RECIPIENT ACCOUNT)
    if (req.method === 'POST' && pathname === '/api/transfers/dispense') {
      const db = loadDb();
      const auth = getAuthSession(req, urlObj, db);
      if (!auth || !auth.session.faceVerified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }

      const body = await readJsonBody(req);
      const source = body.source === 'auto_drip' ? 'auto_drip' : 'main_wallet';
      const note = String(body.note || '').trim();
      const sourceClientId = body.clientId || null;

      // Ensure sender has initialized state
      if (!db.states[auth.user.id]) {
        db.states[auth.user.id] = createCleanAccountState(auth.user);
      }
      const senderState = db.states[auth.user.id];

      let recipientBank = String(body.recipientBank || 'TRANSFER MFB').trim();
      let recipientAccountNumber = String(body.recipientAccountNumber || '').replace(/\D/g, '');
      let recipientName = String(body.recipientName || '').trim();
      let dispenseKobo = 0;
      let roundUpKobo = 0;
      let ref = generateTxRef(source === 'auto_drip' ? 'DRP' : 'TRF');
      let vaultRefName = '';

      if (source === 'auto_drip') {
        const vaultId = String(body.autoDripVaultId || '');
        const vault = (senderState.familyWallets || []).find((w) => w.id === vaultId);
        if (!vault) {
          return sendJson(res, 404, { error: 'Auto-Drip vault not found.' });
        }
        const vaultBalKobo = toKobo(vault.balance);
        if (vaultBalKobo <= 0) {
          return sendJson(res, 400, { error: 'Auto-Drip vault is empty. Lock more funds first.' });
        }
        dispenseKobo = Math.min(toKobo(vault.dripAmount), vaultBalKobo);
        recipientBank = vault.beneficiaryBank;
        recipientAccountNumber = String(vault.beneficiaryAccountNumber || '').replace(/\D/g, '');
        recipientName = vault.beneficiaryAccountName;
        vaultRefName = vault.name;

        // Deduct accurately from locked Auto-Drip vault
        vault.balance = fromKobo(vaultBalKobo - dispenseKobo);
        vault.totalDispensed = fromKobo(toKobo(vault.totalDispensed) + dispenseKobo);
        vault.lastDripAt = 'Just now';
        vault.dispenseLog = [
          {
            id: `dp-${Date.now()}`,
            type: 'dispense',
            amount: fromKobo(dispenseKobo),
            bank: recipientBank,
            accountNumber: recipientAccountNumber,
            timestamp: 'Just now',
            ref,
          },
          ...(vault.dispenseLog || []),
        ];
      } else {
        dispenseKobo = toKobo(body.amount);
        if (dispenseKobo <= 0) {
          return sendJson(res, 400, { error: 'Enter a valid amount greater than ₦0.' });
        }
        if (recipientAccountNumber.length < 10) {
          return sendJson(res, 400, { error: 'Enter a valid 10-digit account number.' });
        }
        const senderBalKobo = toKobo(senderState.balance);
        if (dispenseKobo > senderBalKobo) {
          return sendJson(res, 400, {
            error: `Insufficient balance. Available: ₦${fromKobo(senderBalKobo).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`,
          });
        }

        // Optional anti-inflation round-up (strictly opt-in per transfer)
        if (body.roundUpEnabled === true) {
          const remainder = dispenseKobo % 100000; // nearest ₦1,000 (100,000 kobo)
          const delta = remainder === 0 ? 0 : 100000 - remainder;
          if (delta > 0 && senderBalKobo >= dispenseKobo + delta) {
            roundUpKobo = delta;
          }
        }

        // Check self-transfer
        if (
          recipientAccountNumber === auth.user.accountNumber ||
          recipientAccountNumber === auth.user.phone.replace(/\D/g, '').slice(-10)
        ) {
          return sendJson(res, 400, { error: 'You cannot transfer to your own account number.' });
        }

        // Accurate integer-kobo debit
        senderState.balance = fromKobo(senderBalKobo - dispenseKobo - roundUpKobo);
        if (roundUpKobo > 0) {
          senderState.roundUpSaved = fromKobo(toKobo(senderState.roundUpSaved) + roundUpKobo);
        }
      }

      const dispenseAmount = fromKobo(dispenseKobo);
      const roundUpAmount = fromKobo(roundUpKobo);

      // Look up real recipient inside server/db.json
      const recipientUser = db.users.find(
        (u) =>
          u.id !== auth.user.id &&
          (u.accountNumber === recipientAccountNumber ||
            u.phone.replace(/\D/g, '').endsWith(recipientAccountNumber.slice(-10)))
      );

      if (recipientUser) {
        recipientName = recipientUser.fullName;
        recipientBank = 'TRANSFER MFB';
      } else if (!recipientName) {
        recipientName = `Account ${recipientAccountNumber}`;
      }

      // Record sender activity
      senderState.activities = [
        {
          id: `act-out-${Date.now()}`,
          title:
            source === 'auto_drip'
              ? `Auto-Dispensed → ${recipientName}`
              : `Sent to ${recipientName}`,
          subtitle: `${recipientBank} • ${recipientAccountNumber}${note ? ` • ${note}` : ''} • ${ref}`,
          amount: dispenseAmount,
          direction: 'debit',
          timestamp: 'Just now',
          category: source === 'auto_drip' ? 'family' : 'transfer',
        },
        ...(senderState.activities || []),
      ];

      let recipientCreditedInRealtime = false;
      let recipientNewBalance = null;

      // Atomically credit real TRANSFER recipient account & push SSE credit alert!
      if (recipientUser) {
        if (!db.states[recipientUser.id]) {
          db.states[recipientUser.id] = createCleanAccountState(recipientUser);
        }
        const recipientState = db.states[recipientUser.id];
        recipientState.balance = fromKobo(toKobo(recipientState.balance) + dispenseKobo);
        recipientNewBalance = recipientState.balance;

        recipientState.activities = [
          {
            id: `act-in-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title:
              source === 'auto_drip'
                ? `Auto-Drip Received from ${auth.user.fullName}`
                : `Received from ${auth.user.fullName}`,
            subtitle: `TRANSFER • ${auth.user.accountNumber}${vaultRefName ? ` • ${vaultRefName}` : note ? ` • ${note}` : ''} • ${ref}`,
            amount: dispenseAmount,
            direction: 'credit',
            timestamp: 'Just now',
            category: source === 'auto_drip' ? 'family' : 'transfer',
          },
          ...(recipientState.activities || []),
        ];

        recipientCreditedInRealtime = true;
      }

      saveDb(db);

      const nowIso = new Date().toISOString();

      // Broadcast live to sender's other open tabs
      broadcastToUser(auth.user.id, 'state_update', {
        state: senderState,
        sourceClientId,
        timestamp: nowIso,
      });

      // Broadcast live credit alert + updated balance to recipient's open tabs!
      if (recipientUser) {
        broadcastToUser(recipientUser.id, 'state_update', {
          state: db.states[recipientUser.id],
          sourceClientId: null,
          creditAlert: {
            amount: dispenseAmount,
            fromName: auth.user.fullName,
            ref,
          },
          timestamp: nowIso,
        });
      }

      return sendJson(res, 200, {
        ok: true,
        ref,
        amount: dispenseAmount,
        roundUpAmount,
        recipientName,
        recipientBank,
        recipientAccountNumber,
        recipientCreditedInRealtime,
        recipientNewBalance,
        senderState,
        savedAt: nowIso,
      });
    }

    // GET USER REALTIME BANKING STATE
    if (req.method === 'GET' && pathname === '/api/state') {
      const db = loadDb();
      const auth = getAuthSession(req, urlObj, db);
      if (!auth || !auth.session.faceVerified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }
      return sendJson(res, 200, {
        ok: true,
        state: db.states[auth.user.id] || null,
        updatedAt: new Date().toISOString(),
      });
    }

    // SAVE USER REALTIME BANKING STATE + BROADCAST OVER SSE
    if (req.method === 'PUT' && pathname === '/api/state') {
      const db = loadDb();
      const auth = getAuthSession(req, urlObj, db);
      if (!auth || !auth.session.faceVerified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }
      const body = await readJsonBody(req);
      if (!body || !body.state) {
        return sendJson(res, 400, { error: 'Missing state payload' });
      }
      db.states[auth.user.id] = body.state;
      saveDb(db);

      broadcastToUser(auth.user.id, 'state_update', {
        state: body.state,
        sourceClientId: body.clientId || null,
        timestamp: new Date().toISOString(),
      });

      return sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
    }

    // SERVER-SENT EVENTS (SSE) REALTIME STREAM
    if (req.method === 'GET' && pathname === '/api/events') {
      const db = loadDb();
      const auth = getAuthSession(req, urlObj, db);
      if (!auth || !auth.session.faceVerified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });

      res.write(`event: connected\ndata: ${JSON.stringify({ userId: auth.user.id, live: true })}\n\n`);

      if (!sseClients.has(auth.user.id)) {
        sseClients.set(auth.user.id, new Set());
      }
      sseClients.get(auth.user.id).add(res);

      const keepAlive = setInterval(() => {
        try {
          res.write(`: heartbeat ${Date.now()}\n\n`);
        } catch {
          clearInterval(keepAlive);
        }
      }, 20000);

      req.on('close', () => {
        clearInterval(keepAlive);
        sseClients.get(auth.user.id)?.delete(res);
      });
      return;
    }

    sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Internal server error' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`TRANSFER Realtime API & Dummy DB running on http://127.0.0.1:${PORT}`);
});
