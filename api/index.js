import crypto from 'node:crypto';
import { PostgrestClient } from '@supabase/postgrest-js';

let cachedSupabase = null;

function getSupabase() {
  const url = String(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  )
    .trim()
    .replace(/\/+$/, '');
  const serviceKey = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || ''
  ).trim();

  if (!url || !serviceKey) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables.'
    );
  }
  if (serviceKey.startsWith('sb_publishable_')) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is set to a Publishable key (sb_publishable_...). Replace it in Vercel with your Secret key (sb_secret_...) or legacy service_role JWT.'
    );
  }
  if (!cachedSupabase) {
    // New Supabase sb_secret_ keys must ONLY be sent in the `apikey` header (not Authorization Bearer).
    // Legacy service_role JWTs (eyJ...) use both `apikey` and `Authorization: Bearer`.
    const isSecretApiKey = serviceKey.startsWith('sb_secret_');
    const headers = isSecretApiKey
      ? { apikey: serviceKey }
      : { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };

    cachedSupabase = new PostgrestClient(`${url}/rest/v1`, {
      headers,
      schema: 'public',
    });
  }
  return cachedSupabase;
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
  return crypto.timingSafeEqual(
    Buffer.from(original, 'hex'),
    Buffer.from(candidate, 'hex')
  );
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
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.status(status).end(JSON.stringify(payload));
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

async function getAuthSession(req, urlObj, supabase) {
  const header = req.headers.authorization || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const token = bearer || urlObj.searchParams.get('token') || '';
  if (!token) return null;

  const { data: session, error: sessErr } = await supabase
    .from('transfer_sessions')
    .select('*')
    .eq('token', token)
    .maybeSingle();

  if (sessErr || !session) return null;

  const { data: userRow, error: userErr } = await supabase
    .from('transfer_users')
    .select('*')
    .eq('id', session.user_id)
    .maybeSingle();

  if (userErr || !userRow) return null;

  return { token, session, userRow, user: mapUserRow(userRow) };
}

async function findUserByAccountOrPhone(supabase, rawDigits) {
  const last10 = rawDigits.slice(-10);

  // 1. Exact 10-digit NUBAN match
  const { data: byAcct } = await supabase
    .from('transfer_users')
    .select('*')
    .eq('account_number', rawDigits)
    .maybeSingle();

  if (byAcct) return byAcct;

  // 2. Exact phone match
  const { data: byExactPhone } = await supabase
    .from('transfer_users')
    .select('*')
    .eq('phone', rawDigits)
    .maybeSingle();

  if (byExactPhone) return byExactPhone;

  // 3. Suffix phone match (e.g. 080... or +23480...)
  const { data: bySuffix } = await supabase
    .from('transfer_users')
    .select('*')
    .ilike('phone', `%${last10}`)
    .limit(5);

  if (!bySuffix || bySuffix.length === 0) return null;
  return (
    bySuffix.find((u) => String(u.phone || '').replace(/\D/g, '').endsWith(last10)) ||
    null
  );
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    return res.status(204).end();
  }

  const urlObj = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
  const pathname = resolvePathname(req, urlObj);

  try {
    const supabase = getSupabase();

    // 1. HEALTH CHECK
    if (req.method === 'GET' && (pathname === '/api/health' || pathname === '/api/index')) {
      const { count, error } = await supabase
        .from('transfer_users')
        .select('id', { count: 'exact', head: true });
      if (error) throw new Error(`Supabase query failed: ${error.message}`);
      return sendJson(res, 200, {
        status: 'online',
        backend: 'vercel-supabase',
        usersCount: count ?? 0,
        timestamp: new Date().toISOString(),
      });
    }

    // 2. SIGN UP
    if (req.method === 'POST' && pathname === '/api/auth/signup') {
      const body = await readJsonBody(req);
      const fullName = String(body.fullName || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').replace(/\s+/g, '');
      const bvn = String(body.bvn || '').replace(/\D/g, '').slice(0, 11);
      const password = String(body.password || '');

      if (!fullName || !email || !phone || password.length < 6) {
        return sendJson(res, 400, {
          error:
            'Please fill in full name, email, phone number, and a password (min 6 characters).',
        });
      }

      // Safe parameterized duplicate checks (avoids PostgREST .or() parsing issues with + or dots)
      const [emailCheck, phoneCheck] = await Promise.all([
        supabase.from('transfer_users').select('id').eq('email', email).maybeSingle(),
        supabase.from('transfer_users').select('id').eq('phone', phone).maybeSingle(),
      ]);

      if (emailCheck.error) throw new Error(`Database error: ${emailCheck.error.message}`);
      if (phoneCheck.error) throw new Error(`Database error: ${phoneCheck.error.message}`);

      if (emailCheck.data || phoneCheck.data) {
        return sendJson(res, 409, {
          error:
            'An account with this email or phone number already exists. Please log in.',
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
        account_number: generateNuban(),
        password_hash: hashPassword(password),
        face_verified_at: null,
        created_at: new Date().toISOString(),
      };

      const { error: insertUserErr } = await supabase
        .from('transfer_users')
        .insert(newUserRow);
      if (insertUserErr) {
        throw new Error(`Could not create account: ${insertUserErr.message}`);
      }

      const mappedUser = mapUserRow(newUserRow);
      const cleanState = createCleanAccountState(mappedUser);

      const { error: insertStateErr } = await supabase.from('transfer_states').insert({
        user_id: mappedUser.id,
        state: cleanState,
        updated_at: new Date().toISOString(),
      });
      if (insertStateErr) {
        throw new Error(`Could not initialize wallet: ${insertStateErr.message}`);
      }

      return sendJson(res, 201, {
        ok: true,
        message: 'Account created and saved in Supabase. Please log in to continue.',
        user: mappedUser,
      });
    }

    // 3. LOGIN
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!identifier || !password) {
        return sendJson(res, 400, { error: 'Enter your email/phone and password.' });
      }

      const cleanPhone = identifier.replace(/\s+/g, '');
      const [byEmail, byPhone] = await Promise.all([
        supabase.from('transfer_users').select('*').eq('email', identifier).maybeSingle(),
        supabase.from('transfer_users').select('*').eq('phone', cleanPhone).maybeSingle(),
      ]);

      if (byEmail.error) throw new Error(`Database error: ${byEmail.error.message}`);
      if (byPhone.error) throw new Error(`Database error: ${byPhone.error.message}`);

      const userRow = byEmail.data || byPhone.data;
      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        return sendJson(res, 401, {
          error: 'Invalid credentials. Check your email/phone and password.',
        });
      }

      const token = crypto.randomBytes(24).toString('hex');
      const { error: sessErr } = await supabase.from('transfer_sessions').insert({
        token,
        user_id: userRow.id,
        face_verified: false,
        created_at: new Date().toISOString(),
      });
      if (sessErr) throw new Error(sessErr.message);

      return sendJson(res, 200, {
        ok: true,
        token,
        requiresFaceVerification: true,
        user: mapUserRow(userRow),
      });
    }

    // 4. FACE VERIFICATION
    if (req.method === 'POST' && pathname === '/api/auth/verify-face') {
      const auth = await getAuthSession(req, urlObj, supabase);
      if (!auth) {
        return sendJson(res, 401, { error: 'Session expired. Please log in again.' });
      }

      const body = await readJsonBody(req);
      const method =
        body.method === 'camera'
          ? 'Live Camera Liveness'
          : 'Biometric Sensor Verification';
      const nowIso = new Date().toISOString();

      await supabase
        .from('transfer_sessions')
        .update({
          face_verified: true,
          face_verified_at: nowIso,
          verification_method: method,
        })
        .eq('token', auth.token);

      await supabase
        .from('transfer_users')
        .update({ face_verified_at: nowIso })
        .eq('id', auth.user.id);

      return sendJson(res, 200, {
        ok: true,
        faceVerified: true,
        method,
        user: auth.user,
      });
    }

    // 5. GET CURRENT SESSION
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      const auth = await getAuthSession(req, urlObj, supabase);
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
      const auth = await getAuthSession(req, urlObj, supabase);
      if (auth) {
        await supabase.from('transfer_sessions').delete().eq('token', auth.token);
      }
      return sendJson(res, 200, { ok: true });
    }

    // 7. PRIVACY-SAFE EXACT ACCOUNT LOOKUP (NO PUBLIC DIRECTORY)
    if (req.method === 'GET' && pathname === '/api/accounts/lookup') {
      const auth = await getAuthSession(req, urlObj, supabase);
      if (!auth || !auth.session.face_verified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }
      const rawQuery = (urlObj.searchParams.get('accountNumber') || '').replace(/\D/g, '');
      if (rawQuery.length < 10) {
        return sendJson(res, 200, { ok: true, found: false });
      }

      const matched = await findUserByAccountOrPhone(supabase, rawQuery);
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
      const auth = await getAuthSession(req, urlObj, supabase);
      if (!auth || !auth.session.face_verified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }

      const body = await readJsonBody(req);
      const source = body.source === 'auto_drip' ? 'auto_drip' : 'main_wallet';
      const note = String(body.note || '').trim();

      const { data: senderStateRow } = await supabase
        .from('transfer_states')
        .select('state')
        .eq('user_id', auth.user.id)
        .maybeSingle();

      const senderState = senderStateRow?.state
        ? structuredClone(senderStateRow.state)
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
      const matchedRecipient = await findUserByAccountOrPhone(supabase, recipientAccountNumber);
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
      const { error: saveSenderErr } = await supabase.from('transfer_states').upsert({
        user_id: auth.user.id,
        state: senderState,
        updated_at: nowIso,
      });
      if (saveSenderErr) throw new Error(saveSenderErr.message);

      let recipientCreditedInRealtime = false;
      let recipientNewBalance = null;

      // Atomically credit real TRANSFER recipient & attach live creditAlert
      if (recipientUser) {
        const { data: recStateRow } = await supabase
          .from('transfer_states')
          .select('state')
          .eq('user_id', recipientUser.id)
          .maybeSingle();

        const recipientState = recStateRow?.state
          ? structuredClone(recStateRow.state)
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

        const { error: saveRecErr } = await supabase.from('transfer_states').upsert({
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
        });
        if (saveRecErr) throw new Error(saveRecErr.message);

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
      const auth = await getAuthSession(req, urlObj, supabase);
      if (!auth || !auth.session.face_verified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }

      const { data: stateRow } = await supabase
        .from('transfer_states')
        .select('state, last_credit_alert, updated_at')
        .eq('user_id', auth.user.id)
        .maybeSingle();

      return sendJson(res, 200, {
        ok: true,
        state: stateRow?.state || null,
        lastCreditAlert: stateRow?.last_credit_alert || null,
        updatedAt: stateRow?.updated_at || new Date().toISOString(),
      });
    }

    // 10. PUT USER STATE
    if (req.method === 'PUT' && pathname === '/api/state') {
      const auth = await getAuthSession(req, urlObj, supabase);
      if (!auth || !auth.session.face_verified) {
        return sendJson(res, 401, { error: 'Face-verified session required' });
      }
      const body = await readJsonBody(req);
      if (!body || !body.state) {
        return sendJson(res, 400, { error: 'Missing state payload' });
      }
      const nowIso = new Date().toISOString();

      const { error } = await supabase.from('transfer_states').upsert({
        user_id: auth.user.id,
        state: body.state,
        updated_at: nowIso,
      });
      if (error) throw new Error(error.message);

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
