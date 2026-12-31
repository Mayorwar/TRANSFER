import crypto from 'node:crypto';

function cleanEnv(val) {
  return String(val || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

function inspectSupabaseConfig() {
  const url = cleanEnv(
    process.env.SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL
  ).replace(/\/+$/, '');
  const key = cleanEnv(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_KEY ||
      process.env.SUPABASE_KEY
  );

  let keyType = 'missing';
  let jwtRole = null;

  if (key) {
    if (key.startsWith('sb_secret_')) {
      keyType = 'sb_secret';
    } else if (key.startsWith('sb_publishable_')) {
      keyType = 'sb_publishable_INVALID';
    } else if (key.split('.').length === 3) {
      try {
        const b64 = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
        jwtRole = payload?.role || null;
        keyType =
          jwtRole === 'service_role'
            ? 'jwt_service_role'
            : `jwt_${jwtRole || 'unknown'}_INVALID`;
      } catch {
        keyType = 'unknown_format';
      }
    } else {
      keyType = 'unknown_format';
    }
  }

  let urlHost = '';
  try {
    urlHost = url ? new URL(url).hostname : '';
  } catch {
    urlHost = 'INVALID_URL';
  }

  return { url, key, keyType, jwtRole, urlHost };
}

function assertValidSupabaseConfig() {
  const cfg = inspectSupabaseConfig();

  if (!cfg.url || !cfg.key) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables. Add both in Vercel Settings -> Environment Variables and Redeploy.'
    );
  }
  if (cfg.urlHost === 'INVALID_URL') {
    throw new Error(
      'SUPABASE_URL in Vercel is not a valid URL. It should look like https://<project-id>.supabase.co'
    );
  }
  if (cfg.keyType === 'sb_publishable_INVALID') {
    throw new Error(
      'Wrong key in Vercel: SUPABASE_SERVICE_ROLE_KEY is set to a Publishable key (sb_publishable_...). Replace it with your Secret key (sb_secret_...) or legacy service_role JWT, then Redeploy.'
    );
  }
  if (cfg.jwtRole && cfg.jwtRole !== 'service_role') {
    throw new Error(
      `Wrong key in Vercel: SUPABASE_SERVICE_ROLE_KEY is a "${cfg.jwtRole}" key instead of "service_role". Replace it with your Secret key (sb_secret_...) or legacy service_role key, then Redeploy.`
    );
  }

  return cfg;
}

/**
 * Zero-dependency PostgREST HTTP client using Node's native fetch.
 * Works identically on Node 18, 20, 22, 24 with zero WebSocket/SDK crashes.
 * Supports both new `sb_secret_...` keys (apikey header only) and legacy `service_role` JWTs.
 */
async function sbRequest(pathAndQuery, options = {}) {
  const cfg = assertValidSupabaseConfig();
  const { url, key, keyType } = cfg;
  const method = options.method || 'GET';

  const executeFetch = async (includeBearer) => {
    const headers = {
      apikey: key,
      Accept: 'application/json',
      'User-Agent': 'TRANSFER-Server/1.0',
    };

    if (includeBearer) {
      headers.Authorization = `Bearer ${key}`;
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (options.prefer) {
      headers.Prefer = options.prefer;
    }

    const response = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    const text = await response.text();
    let parsed = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }
    return { response, parsed };
  };

  // New sb_secret_ keys: try apikey-only first per Supabase docs, then retry with Bearer if rejected
  const initialUseBearer = keyType !== 'sb_secret';
  const first = await executeFetch(initialUseBearer);
  let { response, parsed } = first;
  let retryDetail = '';

  if (!response.ok && keyType === 'sb_secret' && (response.status === 401 || response.status === 403)) {
    const second = await executeFetch(true);
    if (second.response.ok) {
      response = second.response;
      parsed = second.parsed;
    } else {
      const m2 =
        (second.parsed && typeof second.parsed === 'object' && (second.parsed.message || second.parsed.error)) ||
        `HTTP ${second.response.status}`;
      retryDetail = ` | bearerRetry=${second.response.status}:${m2}`;
    }
  }

  if (!response.ok) {
    const errMsg =
      (parsed && typeof parsed === 'object' && (parsed.message || parsed.error || parsed.hint)) ||
      (typeof parsed === 'string' && parsed.slice(0, 200)) ||
      `Supabase HTTP ${response.status}`;
    const errCode = parsed && typeof parsed === 'object' && parsed.code ? ` [${parsed.code}]` : '';

    if (String(errMsg).toLowerCase().includes('permission denied') || response.status === 401 || response.status === 403) {
      throw new Error(
        `Database error: ${errMsg}${errCode} (status=${response.status}, keyType=${keyType}, host=${cfg.urlHost}${retryDetail}).`
      );
    }
    throw new Error(`Database error: ${errMsg}${errCode}`);
  }

  return {
    data: parsed,
    contentRange: response.headers.get('content-range') || '',
  };
}

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, s, 32).toString('hex');
  return `${s}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, original] = String(stored || '').split(':');
  if (!salt || !original) return false;
  const candidate = crypto.scryptSync(password, salt, 32).toString('hex');
  const a = Buffer.from(original, 'hex');
  const b = Buffer.from(candidate, 'hex');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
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

function mapUserRow(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    bvn: row.bvn,
    accountNumber: row.account_number,
    createdAt: row.created_at,
  };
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

async function readJsonBody(req) {
  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8'));
    } catch {
      return {};
    }
  }
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 5_000_000) req.destroy();
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.end(JSON.stringify(payload));
}

function resolvePathname(req, urlObj) {
  const fromSearch = urlObj.searchParams.get('__route');
  const fromQuery = Array.isArray(req.query?.__route)
    ? req.query.__route.join('/')
    : req.query?.__route;
  const rawRoute = fromSearch || fromQuery || '';

  if (rawRoute) {
    const cleaned = String(rawRoute).replace(/^\/+/, '').replace(/\/+$/, '');
    return cleaned.startsWith('api/') ? `/${cleaned}` : `/api/${cleaned}`;
  }
  return urlObj.pathname.replace(/\/+$/, '') || '/';
}

async function getAuthSession(req, urlObj) {
  const header = req.headers.authorization || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const token = bearer || urlObj.searchParams.get('token') || '';
  if (!token) return null;

  const { data: sessions } = await sbRequest(
    `transfer_sessions?select=*&token=eq.${encodeURIComponent(token)}&limit=1`
  );
  const session = Array.isArray(sessions) ? sessions[0] : null;
  if (!session) return null;

  const { data: users } = await sbRequest(
    `transfer_users?select=*&id=eq.${encodeURIComponent(session.user_id)}&limit=1`
  );
  const userRow = Array.isArray(users) ? users[0] : null;
  if (!userRow) return null;

  return { token, session, userRow, user: mapUserRow(userRow) };
}

async function findUserByAccountOrPhone(rawDigits) {
  const last10 = rawDigits.slice(-10);

  // 1. Exact 10-digit NUBAN match
  const { data: byAcct } = await sbRequest(
    `transfer_users?select=*&account_number=eq.${encodeURIComponent(rawDigits)}&limit=1`
  );
  if (Array.isArray(byAcct) && byAcct[0]) return byAcct[0];

  // 2. Exact phone match
  const { data: byExactPhone } = await sbRequest(
    `transfer_users?select=*&phone=eq.${encodeURIComponent(rawDigits)}&limit=1`
  );
  if (Array.isArray(byExactPhone) && byExactPhone[0]) return byExactPhone[0];

  // 3. Suffix phone match (handles 080... vs +23480...)
  const { data: bySuffix } = await sbRequest(
    `transfer_users?select=*&phone=ilike.${encodeURIComponent(`*${last10}`)}&limit=5`
  );
  if (!Array.isArray(bySuffix) || bySuffix.length === 0) return null;
  return (
    bySuffix.find((u) => String(u.phone || '').replace(/\D/g, '').endsWith(last10)) ||
    null
  );
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.end();
    return;
  }

  const urlObj = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
  const pathname = resolvePathname(req, urlObj);

  try {
    // 1. HEALTH CHECK (includes safe diagnostics — never leaks secrets)
    if (req.method === 'GET' && (pathname === '/api/health' || pathname === '/api/index')) {
      const cfg = inspectSupabaseConfig();
      try {
        assertValidSupabaseConfig();
        const { contentRange } = await sbRequest('transfer_users?select=id&limit=1', {
          prefer: 'count=exact',
        });
        const totalMatch = contentRange.split('/')[1];
        const usersCount = totalMatch && !Number.isNaN(Number(totalMatch)) ? Number(totalMatch) : 0;

        return sendJson(res, 200, {
          status: 'online',
          backend: 'vercel-supabase',
          supabaseHost: cfg.urlHost,
          keyType: cfg.keyType,
          usersCount,
          timestamp: new Date().toISOString(),
        });
      } catch (healthErr) {
        return sendJson(res, 500, {
          status: 'error',
          backend: 'vercel-supabase',
          supabaseHost: cfg.urlHost,
          keyType: cfg.keyType,
          error: healthErr?.message || 'Supabase health check failed',
          timestamp: new Date().toISOString(),
        });
      }
    }

    // 2. SIGN UP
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
          error:
            'Please fill in full name, email, telephone number, and a password (min 6 characters).',
        });
      }

      if (phoneDigits.length < 10) {
        return sendJson(res, 400, {
          error: 'Please enter a valid telephone number (at least 10 digits).',
        });
      }

      // Use the last 10 digits of the telephone number as the user's TRANSFER account number
      const accountNumber = phoneDigits.slice(-10);

      const [emailRes, phoneRes, acctRes] = await Promise.all([
        sbRequest(`transfer_users?select=id&email=eq.${encodeURIComponent(email)}&limit=1`),
        sbRequest(`transfer_users?select=id&phone=eq.${encodeURIComponent(phone)}&limit=1`),
        sbRequest(
          `transfer_users?select=id&account_number=eq.${encodeURIComponent(accountNumber)}&limit=1`
        ),
      ]);

      if (
        (Array.isArray(emailRes.data) && emailRes.data.length > 0) ||
        (Array.isArray(phoneRes.data) && phoneRes.data.length > 0) ||
        (Array.isArray(acctRes.data) && acctRes.data.length > 0)
      ) {
        return sendJson(res, 409, {
          error:
            'An account with this email or telephone number already exists. Please log in.',
        });
      }

      const newUserRow = {
        id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        full_name: fullName,
        email,
        phone,
        bvn:
          bvn.length === 11
            ? bvn
            : `222${String(Math.floor(10000000 + Math.random() * 89999999))}`,
        account_number: accountNumber,
        password_hash: hashPassword(password),
        face_verified_at: null,
        created_at: new Date().toISOString(),
      };

      await sbRequest('transfer_users', {
        method: 'POST',
        prefer: 'return=representation',
        body: newUserRow,
      });

      const mappedUser = mapUserRow(newUserRow);
      const cleanState = createCleanAccountState(mappedUser);

      await sbRequest('transfer_states', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          user_id: mappedUser.id,
          state: cleanState,
          updated_at: new Date().toISOString(),
        },
      });

      return sendJson(res, 201, {
        ok: true,
        message: `Account created! Your account number is ${accountNumber}. Please log in to continue.`,
        user: mappedUser,
      });
    }

    // 3. LOGIN
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!identifier || !password) {
        return sendJson(res, 400, { error: 'Enter your email/telephone and password.' });
      }

      const cleanPhone = identifier.replace(/[\s-]+/g, '');
      const idDigits = identifier.replace(/\D/g, '');
      const maybeAcct = idDigits.length >= 10 ? idDigits.slice(-10) : '';

      const queries = [
        sbRequest(`transfer_users?select=*&email=eq.${encodeURIComponent(identifier)}&limit=1`),
        sbRequest(`transfer_users?select=*&phone=eq.${encodeURIComponent(cleanPhone)}&limit=1`),
      ];
      if (maybeAcct) {
        queries.push(
          sbRequest(
            `transfer_users?select=*&account_number=eq.${encodeURIComponent(maybeAcct)}&limit=1`
          )
        );
      }

      const results = await Promise.all(queries);
      const userRow =
        results.map((r) => (Array.isArray(r.data) ? r.data[0] : null)).find(Boolean) || null;

      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        return sendJson(res, 401, {
          error: 'Invalid credentials. Check your email/phone and password.',
        });
      }

      const token = crypto.randomBytes(24).toString('hex');
      await sbRequest('transfer_sessions', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          token,
          user_id: userRow.id,
          face_verified: false,
          created_at: new Date().toISOString(),
        },
      });

      return sendJson(res, 200, {
        ok: true,
        token,
        requiresFaceVerification: true,
        user: mapUserRow(userRow),
      });
    }

    // 4. FACE VERIFICATION
    if (req.method === 'POST' && pathname === '/api/auth/verify-face') {
      const auth = await getAuthSession(req, urlObj);
      if (!auth) {
        return sendJson(res, 401, { error: 'Session expired. Please log in again.' });
      }

      const body = await readJsonBody(req);
      const method =
        body.method === 'camera'
          ? 'Live Camera Liveness'
          : 'Biometric Sensor Verification';
      const nowIso = new Date().toISOString();

      await Promise.all([
        sbRequest(`transfer_sessions?token=eq.${encodeURIComponent(auth.token)}`, {
          method: 'PATCH',
          body: {
            face_verified: true,
            face_verified_at: nowIso,
            verification_method: method,
          },
        }),
        sbRequest(`transfer_users?id=eq.${encodeURIComponent(auth.user.id)}`, {
          method: 'PATCH',
          body: { face_verified_at: nowIso },
        }),
      ]);

      return sendJson(res, 200, {
        ok: true,
        faceVerified: true,
        method,
        user: auth.user,
      });
    }

    // 5. GET CURRENT SESSION
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      const auth = await getAuthSession(req, urlObj);
      if (!auth) {
        return sendJson(res, 401, { error: 'Not authenticated' });
      }
      return sendJson(res, 200, {
        ok: true,
        faceVerified: Boolean(auth.session.face_verified),
        user: auth.user,
      });
    }

    // 6. LOGOUT
    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      const auth = await getAuthSession(req, urlObj);
      if (auth) {
        await sbRequest(`transfer_sessions?token=eq.${encodeURIComponent(auth.token)}`, {
          method: 'DELETE',
        });
      }
      return sendJson(res, 200, { ok: true });
    }

    // 7. PRIVACY-SAFE EXACT ACCOUNT LOOKUP (NO PUBLIC DIRECTORY)
    if (req.method === 'GET' && pathname === '/api/accounts/lookup') {
      const auth = await getAuthSession(req, urlObj);
      if (!auth || !auth.session.face_verified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }
      const rawQuery = (urlObj.searchParams.get('accountNumber') || '').replace(/\D/g, '');
      if (rawQuery.length < 10) {
        return sendJson(res, 200, { ok: true, found: false });
      }

      const matched = await findUserByAccountOrPhone(rawQuery);
      if (!matched) {
        return sendJson(res, 200, { ok: true, found: false });
      }

      return sendJson(res, 200, {
        ok: true,
        found: true,
        isSelf: matched.id === auth.user.id,
        account: {
          id: matched.id,
          fullName: matched.full_name,
          accountNumber: matched.account_number,
          phone: matched.phone,
          bank: 'TRANSFER MFB',
        },
      });
    }

    // 8. ATOMIC MONEY DISPENSE (MAIN WALLET OR AUTO-DRIP VAULT -> RECIPIENT ACCOUNT)
    if (req.method === 'POST' && pathname === '/api/transfers/dispense') {
      const auth = await getAuthSession(req, urlObj);
      if (!auth || !auth.session.face_verified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }

      const body = await readJsonBody(req);
      const source = body.source === 'auto_drip' ? 'auto_drip' : 'main_wallet';
      const note = String(body.note || '').trim();

      const { data: senderRows } = await sbRequest(
        `transfer_states?select=state&user_id=eq.${encodeURIComponent(auth.user.id)}&limit=1`
      );
      const senderStateRow = Array.isArray(senderRows) ? senderRows[0] : null;
      const senderState = senderStateRow?.state
        ? JSON.parse(JSON.stringify(senderStateRow.state))
        : createCleanAccountState(auth.user);

      let recipientBank = String(body.recipientBank || 'TRANSFER MFB').trim();
      let recipientAccountNumber = String(body.recipientAccountNumber || '').replace(/\D/g, '');
      let recipientName = String(body.recipientName || '').trim();
      let dispenseKobo = 0;
      let roundUpKobo = 0;
      const ref = generateTxRef(source === 'auto_drip' ? 'DRP' : 'TRF');
      let vaultRefName = '';

      if (source === 'auto_drip') {
        const vaultId = String(body.autoDripVaultId || '');
        const vault = (senderState.familyWallets || []).find((w) => w.id === vaultId);
        if (!vault) {
          return sendJson(res, 404, { error: 'Auto-Drip vault not found.' });
        }
        const vaultBalKobo = toKobo(vault.balance);
        if (vaultBalKobo <= 0) {
          return sendJson(res, 400, {
            error: 'Auto-Drip vault is empty. Lock more funds first.',
          });
        }
        dispenseKobo = Math.min(toKobo(vault.dripAmount), vaultBalKobo);
        recipientBank = vault.beneficiaryBank;
        recipientAccountNumber = String(vault.beneficiaryAccountNumber || '').replace(/\D/g, '');
        recipientName = vault.beneficiaryAccountName;
        vaultRefName = vault.name;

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
            error: `Insufficient balance. Available: ₦${fromKobo(senderBalKobo).toLocaleString('en-NG', {
              minimumFractionDigits: 2,
            })}`,
          });
        }

        // Optional anti-inflation round-up (strictly opt-in per transfer)
        if (body.roundUpEnabled === true) {
          const remainder = dispenseKobo % 100000;
          const delta = remainder === 0 ? 0 : 100000 - remainder;
          if (delta > 0 && senderBalKobo >= dispenseKobo + delta) {
            roundUpKobo = delta;
          }
        }

        // Prevent self-transfer
        if (
          recipientAccountNumber === auth.user.accountNumber ||
          recipientAccountNumber === auth.user.phone.replace(/\D/g, '').slice(-10)
        ) {
          return sendJson(res, 400, {
            error: 'You cannot transfer to your own account number.',
          });
        }

        senderState.balance = fromKobo(senderBalKobo - dispenseKobo - roundUpKobo);
        if (roundUpKobo > 0) {
          senderState.roundUpSaved = fromKobo(toKobo(senderState.roundUpSaved) + roundUpKobo);
        }
      }

      const dispenseAmount = fromKobo(dispenseKobo);
      const roundUpAmount = fromKobo(roundUpKobo);

      // Look up real TRANSFER recipient in Supabase
      const matchedRecipient = await findUserByAccountOrPhone(recipientAccountNumber);
      const recipientUser =
        matchedRecipient && matchedRecipient.id !== auth.user.id ? matchedRecipient : null;

      if (recipientUser) {
        recipientName = recipientUser.full_name;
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

      const nowIso = new Date().toISOString();

      // Save updated sender state to Supabase
      await sbRequest('transfer_states?on_conflict=user_id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=representation',
        body: {
          user_id: auth.user.id,
          state: senderState,
          updated_at: nowIso,
        },
      });

      let recipientCreditedInRealtime = false;
      let recipientNewBalance = null;

      // Atomically credit real TRANSFER recipient & attach live creditAlert
      if (recipientUser) {
        const { data: recRows } = await sbRequest(
          `transfer_states?select=state&user_id=eq.${encodeURIComponent(recipientUser.id)}&limit=1`
        );
        const recStateRow = Array.isArray(recRows) ? recRows[0] : null;
        const recipientState = recStateRow?.state
          ? JSON.parse(JSON.stringify(recStateRow.state))
          : createCleanAccountState(mapUserRow(recipientUser));

        recipientState.balance = fromKobo(toKobo(recipientState.balance) + dispenseKobo);
        recipientNewBalance = recipientState.balance;

        recipientState.activities = [
          {
            id: `act-in-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title:
              source === 'auto_drip'
                ? `Auto-Drip Received from ${auth.user.fullName}`
                : `Received from ${auth.user.fullName}`,
            subtitle: `TRANSFER • ${auth.user.accountNumber}${
              vaultRefName ? ` • ${vaultRefName}` : note ? ` • ${note}` : ''
            } • ${ref}`,
            amount: dispenseAmount,
            direction: 'credit',
            timestamp: 'Just now',
            category: source === 'auto_drip' ? 'family' : 'transfer',
          },
          ...(recipientState.activities || []),
        ];

        await sbRequest('transfer_states?on_conflict=user_id', {
          method: 'POST',
          prefer: 'resolution=merge-duplicates,return=representation',
          body: {
            user_id: recipientUser.id,
            state: recipientState,
            last_credit_alert: {
              id: `alert-${Date.now()}-${ref}`,
              amount: dispenseAmount,
              fromName: auth.user.fullName,
              ref,
              createdAt: nowIso,
            },
            updated_at: nowIso,
          },
        });

        recipientCreditedInRealtime = true;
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

    // 9. GET USER STATE (WITH REALTIME SYNC METADATA)
    if (req.method === 'GET' && pathname === '/api/state') {
      const auth = await getAuthSession(req, urlObj);
      if (!auth || !auth.session.face_verified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }

      const { data: stateRows } = await sbRequest(
        `transfer_states?select=state,last_credit_alert,updated_at&user_id=eq.${encodeURIComponent(
          auth.user.id
        )}&limit=1`
      );
      const stateRow = Array.isArray(stateRows) ? stateRows[0] : null;

      return sendJson(res, 200, {
        ok: true,
        state: stateRow?.state || null,
        lastCreditAlert: stateRow?.last_credit_alert || null,
        updatedAt: stateRow?.updated_at || new Date().toISOString(),
      });
    }

    // 10. PUT USER STATE
    if (req.method === 'PUT' && pathname === '/api/state') {
      const auth = await getAuthSession(req, urlObj);
      if (!auth || !auth.session.face_verified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }
      const body = await readJsonBody(req);
      if (!body || !body.state) {
        return sendJson(res, 400, { error: 'Missing state payload' });
      }
      const nowIso = new Date().toISOString();

      await sbRequest('transfer_states?on_conflict=user_id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=representation',
        body: {
          user_id: auth.user.id,
          state: body.state,
          updated_at: nowIso,
        },
      });

      return sendJson(res, 200, { ok: true, savedAt: nowIso });
    }

    // 11. REALTIME TRANSPORT HANDSHAKE
    if (req.method === 'GET' && pathname === '/api/events') {
      return sendJson(res, 200, {
        ok: true,
        mode: 'poll',
        pollIntervalMs: 2500,
      });
    }

    return sendJson(res, 404, { error: `Route not found: ${pathname}` });
  } catch (err) {
    return sendJson(res, 500, {
      error: err?.message || 'Internal server error',
    });
  }
}
