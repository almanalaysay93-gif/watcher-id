/**
 * SPMC SKTI Watcher ID: Google Apps Script Web App Backend
 *
 * SETUP INSTRUCTIONS:
 * 1. Create a new Google Sheet and open Extensions > Apps Script.
 * 2. Paste this entire file into Code.gs and save.
 * 3. Run setupSheets() once from the Apps Script editor toolbar to create tabs
 *    (Cards, Links, AuditLog) and 1 sample card if empty.
 * 4. Run setAdminPassword('your-strong-passphrase-12-chars-min') once to store
 *    a salted SHA-256 hash in Script Properties.
 *    WARNING: Never use a short, common, or weak initial password. Always pick
 *    a strong passphrase (12+ characters) and rotate it if ever exposed.
 * 5. Deploy > New deployment > Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Copy the Web App URL into your frontend .env as VITE_GAS_WEB_APP_URL.
 */

const SHEET_CARDS = 'Cards';
const SHEET_LINKS = 'Links';
const SHEET_AUDIT = 'AuditLog';

const ADMIN_USER_DEFAULT = 'skti';
const PROP_ADMIN_USER = 'ADMIN_USER';
const PROP_ADMIN_SALT = 'ADMIN_PASS_SALT';
const PROP_ADMIN_HASH = 'ADMIN_PASS_HASH';

const HASH_ITERATIONS = 1000;
const LOCK_TIMEOUT_MS = 10000;
const SESSION_ROLLING_TTL_SEC = 21600; // 6 hours (CacheService max)
const SESSION_MAX_AGE_MS = 28800000;   // 8 hours absolute ceiling
const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCKOUT_SEC = 900;         // 15 minutes

const ALLOWED_STATUSES = ['available', 'assigned', 'inactive', 'lost'];
const ALLOWED_CATEGORIES = ['general', 'instructions', 'contact', 'forms', 'emergency'];
const ALLOWED_URL_SCHEMES = ['https:', 'http:', 'tel:', 'mailto:'];
const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{2,47}$/;
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{4,80}$/;

const CARD_HEADERS = [
  'id',
  'slug',
  'card_code',
  'title',
  'watcher_name',
  'patient_label',
  'patient_room',
  'ward_unit',
  'contact_number',
  'status',
  'valid_from',
  'valid_until',
  'notes',
  'show_watcher_name',
  'show_patient_label',
  'show_patient_room',
  'show_ward_unit',
  'show_contact',
  'show_valid_dates',
  'updated_at',
];

const LINK_HEADERS = [
  'id',
  'card_id',
  'label',
  'url',
  'category',
  'sort_order',
  'is_enabled',
  'updated_at',
];

const AUDIT_HEADERS = [
  'id',
  'timestamp',
  'card_id',
  'action',
  'summary',
  'actor',
];

// ---------------------------------------------------------------------------
// Setup Helpers (run manually from the Apps Script editor)
// ---------------------------------------------------------------------------

/**
 * Creates Cards, Links, and AuditLog sheets with header rows and 1 sample
 * card when the Cards tab is empty.
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cardsSheet = ensureSheet_(ss, SHEET_CARDS, CARD_HEADERS);
  const linksSheet = ensureSheet_(ss, SHEET_LINKS, LINK_HEADERS);
  ensureSheet_(ss, SHEET_AUDIT, AUDIT_HEADERS);

  if (cardsSheet.getLastRow() < 2) {
    const now = new Date().toISOString();
    const sampleId = Utilities.getUuid();
    cardsSheet.appendRow([
      sampleId,
      'skti-w-001',
      'SKTI-W-001',
      'SPMC SKTI Watcher Pass',
      'Sample Watcher',
      '',
      '',
      'Kidney Transplant Unit',
      '',
      'available',
      '',
      '',
      'Internal sample note, never exposed on public NFC view.',
      true,
      false,
      false,
      true,
      false,
      true,
      now,
    ]);

    linksSheet.appendRow([
      Utilities.getUuid(),
      sampleId,
      'SKTI Visiting Hours & Guidelines',
      'https://example.org/skti-guidelines',
      'instructions',
      0,
      true,
      now,
    ]);
  }

  Logger.log('setupSheets complete.');
}

/**
 * Generates a random salt and stores an iterated SHA-256 hash in Script
 * Properties. Never hardcode passwords inside Code.gs.
 */
function setAdminPassword(password) {
  if (typeof password !== 'string' || password.trim().length === 0) {
    throw new Error('Password must be a non-empty string.');
  }
  const value = String(password);
  if (value.length < 12) {
    Logger.log(
      'SECURITY WARNING: Password is shorter than 12 characters. ' +
      'Choose a stronger passphrase and rotate it immediately.'
    );
  }

  const salt = generateHexToken_();
  const hash = hashPassword_(salt, value);
  const props = PropertiesService.getScriptProperties();
  props.setProperties({
    [PROP_ADMIN_USER]: ADMIN_USER_DEFAULT,
    [PROP_ADMIN_SALT]: salt,
    [PROP_ADMIN_HASH]: hash,
  });

  // Reset any active login lockout after password rotation.
  const cache = CacheService.getScriptCache();
  cache.remove('auth_fail_count');
  cache.remove('auth_lock_until');

  Logger.log('Admin credentials updated for user: ' + ADMIN_USER_DEFAULT);
}

// ---------------------------------------------------------------------------
// HTTP Entry Points
// ---------------------------------------------------------------------------

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(params.action || '').trim();

    if (action === 'ping') {
      return jsonOk_({
        status: 'ok',
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'getPublicCard') {
      return handleGetPublicCard_(String(params.slug || '').trim().toLowerCase());
    }

    return jsonError_('INVALID_REQUEST', 'Unsupported GET action.');
  } catch (err) {
    return jsonError_('INTERNAL_ERROR', safeErrorMessage_(err));
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonError_('INVALID_REQUEST', 'Missing request body.');
    }

    let body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (_parseErr) {
      return jsonError_('INVALID_REQUEST', 'Request body must be valid JSON.');
    }

    const action = String(body.action || '').trim();
    const token = String(body.token || '').trim();
    const payload = (body.payload && typeof body.payload === 'object') ? body.payload : {};

    // Public POST actions
    if (action === 'ping') {
      return jsonOk_({ status: 'ok', timestamp: new Date().toISOString() });
    }
    if (action === 'getPublicCard') {
      return handleGetPublicCard_(String(payload.slug || '').trim().toLowerCase());
    }
    if (action === 'login') {
      return handleLogin_(payload);
    }

    // Authenticated actions
    const session = validateSession_(token);
    if (!session.ok) {
      return jsonError_(session.code, session.message);
    }

    if (action === 'logout') {
      CacheService.getScriptCache().remove('session:' + token);
      return jsonOk_({ loggedOut: true });
    }
    if (action === 'verifySession') {
      return jsonOk_({
        username: session.username,
        expiresAt: session.expiresAt,
      });
    }
    if (action === 'listCards') {
      return handleListCards_();
    }
    if (action === 'getCard' || action === 'getCardAdmin') {
      return handleGetCard_(payload.id);
    }
    if (action === 'listAuditLog') {
      return handleListAuditLog_(payload.limit);
    }

    // Write actions protected by ScriptLock
    return withScriptLock_(function () {
      if (action === 'createCard') {
        return handleCreateCard_(payload, session.username);
      }
      if (action === 'updateCard') {
        return handleUpdateCard_(payload, session.username);
      }
      if (action === 'reassignCard') {
        return handleReassignCard_(payload, session.username);
      }
      if (action === 'deleteCard') {
        return handleDeleteCard_(payload, session.username);
      }
      if (action === 'saveLinks') {
        return handleSaveLinks_(payload, session.username);
      }
      return jsonError_('INVALID_REQUEST', 'Unsupported action: ' + action);
    });
  } catch (err) {
    return jsonError_('INTERNAL_ERROR', safeErrorMessage_(err));
  }
}

// ---------------------------------------------------------------------------
// Authentication & Sessions
// ---------------------------------------------------------------------------

function handleLogin_(payload) {
  const cache = CacheService.getScriptCache();
  const lockUntilRaw = cache.get('auth_lock_until');
  if (lockUntilRaw) {
    const lockUntil = Number(lockUntilRaw);
    if (Date.now() < lockUntil) {
      return jsonError_(
        'AUTH_LOCKED',
        'Too many failed sign-in attempts. Wait 15 minutes and try again.'
      );
    }
  }

  const username = String(payload.username || '').trim();
  const password = String(payload.password || '');

  const props = PropertiesService.getScriptProperties();
  const storedUser = props.getProperty(PROP_ADMIN_USER) || ADMIN_USER_DEFAULT;
  const storedSalt = props.getProperty(PROP_ADMIN_SALT);
  const storedHash = props.getProperty(PROP_ADMIN_HASH);

  if (!storedSalt || !storedHash) {
    return jsonError_(
      'INTERNAL_ERROR',
      'Admin password is not configured. Run setAdminPassword() in Apps Script.'
    );
  }

  const computedHash = hashPassword_(storedSalt, password);
  const userMatches = constantTimeEquals_(username, storedUser);
  const passMatches = constantTimeEquals_(computedHash, storedHash);

  if (!userMatches || !passMatches) {
    const failCount = Number(cache.get('auth_fail_count') || '0') + 1;
    cache.put('auth_fail_count', String(failCount), LOGIN_LOCKOUT_SEC);
    if (failCount >= LOGIN_MAX_FAILURES) {
      cache.put(
        'auth_lock_until',
        String(Date.now() + LOGIN_LOCKOUT_SEC * 1000),
        LOGIN_LOCKOUT_SEC
      );
    }
    appendAuditLog_('', 'login_failed', 'Failed admin sign-in attempt', username || 'unknown');
    return jsonError_('AUTH_INVALID', 'Invalid username or password.');
  }

  cache.remove('auth_fail_count');
  cache.remove('auth_lock_until');

  const nowMs = Date.now();
  const token = generateHexToken_();
  const expiresAtMs = nowMs + SESSION_MAX_AGE_MS;
  const sessionRecord = {
    username: storedUser,
    createdAt: nowMs,
    expiresAt: expiresAtMs,
  };

  cache.put('session:' + token, JSON.stringify(sessionRecord), SESSION_ROLLING_TTL_SEC);
  appendAuditLog_('', 'login_success', 'Admin signed in', storedUser);

  return jsonOk_({
    token: token,
    username: storedUser,
    expiresAt: new Date(expiresAtMs).toISOString(),
  });
}

function validateSession_(token) {
  if (!token) {
    return { ok: false, code: 'AUTH_REQUIRED', message: 'Admin authentication required.' };
  }
  const cache = CacheService.getScriptCache();
  const raw = cache.get('session:' + token);
  if (!raw) {
    return { ok: false, code: 'AUTH_EXPIRED', message: 'Your admin session expired. Please sign in again.' };
  }

  let record;
  try {
    record = JSON.parse(raw);
  } catch (_err) {
    cache.remove('session:' + token);
    return { ok: false, code: 'AUTH_EXPIRED', message: 'Invalid session state. Please sign in again.' };
  }

  const nowMs = Date.now();
  const createdAt = Number(record.createdAt || 0);
  if (!createdAt || nowMs - createdAt >= SESSION_MAX_AGE_MS || nowMs >= Number(record.expiresAt || 0)) {
    cache.remove('session:' + token);
    return { ok: false, code: 'AUTH_EXPIRED', message: 'Your admin session reached its 8-hour limit. Please sign in again.' };
  }

  // Rolling renewal inside absolute 8-hour ceiling.
  const remainingSec = Math.max(
    1,
    Math.min(SESSION_ROLLING_TTL_SEC, Math.floor((createdAt + SESSION_MAX_AGE_MS - nowMs) / 1000))
  );
  cache.put('session:' + token, JSON.stringify(record), remainingSec);

  return {
    ok: true,
    username: String(record.username || ADMIN_USER_DEFAULT),
    expiresAt: new Date(Number(record.expiresAt)).toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Public & Admin Handlers
// ---------------------------------------------------------------------------

function handleGetPublicCard_(slug) {
  if (!slug || !SLUG_REGEX.test(slug)) {
    return jsonError_('NOT_FOUND', 'Card not found.');
  }

  const cards = readObjects_(SHEET_CARDS, CARD_HEADERS);
  const card = cards.find(function (row) {
    return String(row.slug || '').toLowerCase() === slug;
  });

  if (!card) {
    return jsonError_('NOT_FOUND', 'Card not found.');
  }

  const status = normalizeStatus_(card.status);
  const isWithheld = status === 'lost' || status === 'inactive';
  const allLinks = readObjects_(SHEET_LINKS, LINK_HEADERS);

  const publicLinks = isWithheld
    ? []
    : allLinks
        .filter(function (link) {
          return String(link.card_id) === String(card.id) && toBool_(link.is_enabled);
        })
        .sort(function (a, b) {
          return Number(a.sort_order || 0) - Number(b.sort_order || 0);
        })
        .map(function (link) {
          const safeUrl = sanitizeUrl_(link.url);
          if (!safeUrl) return null;
          return {
            id: String(link.id),
            label: stripQuotePrefix_(String(link.label || '')),
            url: safeUrl,
            category: normalizeCategory_(link.category),
            sort_order: Number(link.sort_order || 0),
          };
        })
        .filter(Boolean);

  // Strip internal notes unconditionally and enforce all show_* toggles.
  const publicCard = {
    slug: String(card.slug),
    card_code: stripQuotePrefix_(String(card.card_code || '')),
    title: isWithheld ? 'SPMC SKTI Watcher Pass' : stripQuotePrefix_(String(card.title || '')),
    status: status,
    updated_at: formatIsoTimestamp_(card.updated_at),
    links: publicLinks,
  };

  if (!isWithheld) {
    if (toBool_(card.show_watcher_name)) {
      publicCard.watcher_name = stripQuotePrefix_(String(card.watcher_name || ''));
    }
    if (toBool_(card.show_patient_label)) {
      publicCard.patient_label = stripQuotePrefix_(String(card.patient_label || ''));
    }
    if (toBool_(card.show_patient_room)) {
      publicCard.patient_room = stripQuotePrefix_(String(card.patient_room || ''));
    }
    if (toBool_(card.show_ward_unit)) {
      publicCard.ward_unit = stripQuotePrefix_(String(card.ward_unit || ''));
    }
    if (toBool_(card.show_contact)) {
      publicCard.contact_number = stripQuotePrefix_(String(card.contact_number || ''));
    }
    if (toBool_(card.show_valid_dates)) {
      publicCard.valid_from = formatDateOnly_(card.valid_from);
      publicCard.valid_until = formatDateOnly_(card.valid_until);
    }
  }

  return jsonOk_(publicCard);
}

function handleListCards_() {
  const cardsSheet = getRequiredSheet_(SHEET_CARDS);
  if (!cardsSheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_CARDS + '. Run setupSheets().');
  }
  const linksSheet = getRequiredSheet_(SHEET_LINKS);
  if (!linksSheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_LINKS + '. Run setupSheets().');
  }

  const cards = readObjects_(SHEET_CARDS, CARD_HEADERS).map(mapCardRow_);
  const links = readObjects_(SHEET_LINKS, LINK_HEADERS);

  const countByCard = {};
  const enabledByCard = {};
  links.forEach(function (link) {
    const cid = String(link.card_id || '');
    countByCard[cid] = (countByCard[cid] || 0) + 1;
    if (toBool_(link.is_enabled)) {
      enabledByCard[cid] = (enabledByCard[cid] || 0) + 1;
    }
  });

  const enriched = cards.map(function (card) {
    return Object.assign({}, card, {
      link_count: countByCard[card.id] || 0,
      enabled_link_count: enabledByCard[card.id] || 0,
    });
  });

  return jsonOk_(enriched);
}

function handleGetCard_(cardId) {
  const id = String(cardId || '').trim();
  if (!id) {
    return jsonError_('VALIDATION_ERROR', 'Card id is required.');
  }

  const cards = readObjects_(SHEET_CARDS, CARD_HEADERS);
  const row = cards.find(function (c) { return String(c.id) === id; });
  if (!row) {
    return jsonError_('NOT_FOUND', 'Card not found.');
  }

  const links = readObjects_(SHEET_LINKS, LINK_HEADERS)
    .filter(function (l) { return String(l.card_id) === id; })
    .sort(function (a, b) { return Number(a.sort_order || 0) - Number(b.sort_order || 0); })
    .map(mapLinkRow_);

  const card = mapCardRow_(row);
  return jsonOk_({ card: card, links: links });
}

function handleCreateCard_(payload, actor) {
  const slug = String(payload.slug || '').trim().toLowerCase();
  const cardCode = String(payload.card_code || '').trim();
  const title = String(payload.title || '').trim();

  if (!SLUG_REGEX.test(slug)) {
    return jsonError_('VALIDATION_ERROR', 'Slug must be 3-48 lowercase letters, numbers, or hyphens.');
  }
  if (cardCode.length < 2 || cardCode.length > 32) {
    return jsonError_('VALIDATION_ERROR', 'Card code must be 2-32 characters.');
  }
  if (title.length < 2 || title.length > 80) {
    return jsonError_('VALIDATION_ERROR', 'Title must be 2-80 characters.');
  }

  const cards = readObjects_(SHEET_CARDS, CARD_HEADERS);
  if (cards.some(function (c) { return String(c.slug).toLowerCase() === slug; })) {
    return jsonError_('DUPLICATE_SLUG', 'A card with this slug already exists.');
  }
  if (cards.some(function (c) { return stripQuotePrefix_(String(c.card_code)).toLowerCase() === cardCode.toLowerCase(); })) {
    return jsonError_('DUPLICATE_CARD_CODE', 'A card with this card code already exists.');
  }

  const now = new Date().toISOString();
  const id = Utilities.getUuid();
  const status = normalizeStatus_(payload.status || 'available');

  const row = [
    id,
    slug,
    sanitizeCell(cardCode),
    sanitizeCell(title),
    sanitizeCell(String(payload.watcher_name || '').slice(0, 80)),
    sanitizeCell(String(payload.patient_label || '').slice(0, 80)),
    sanitizeCell(String(payload.patient_room || '').slice(0, 40)),
    sanitizeCell(String(payload.ward_unit || '').slice(0, 60)),
    sanitizeCell(String(payload.contact_number || '').slice(0, 32)),
    status,
    sanitizeCell(String(payload.valid_from || '').slice(0, 20)),
    sanitizeCell(String(payload.valid_until || '').slice(0, 20)),
    sanitizeCell(String(payload.notes || '').slice(0, 500)),
    payload.show_watcher_name !== undefined ? Boolean(payload.show_watcher_name) : true,
    payload.show_patient_label !== undefined ? Boolean(payload.show_patient_label) : false,
    payload.show_patient_room !== undefined ? Boolean(payload.show_patient_room) : false,
    payload.show_ward_unit !== undefined ? Boolean(payload.show_ward_unit) : true,
    payload.show_contact !== undefined ? Boolean(payload.show_contact) : false,
    payload.show_valid_dates !== undefined ? Boolean(payload.show_valid_dates) : true,
    now,
  ];

  const sheet = getRequiredSheet_(SHEET_CARDS);
  if (!sheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_CARDS + '. Run setupSheets().');
  }
  sheet.appendRow(row);
  SpreadsheetApp.flush();

  appendAuditLog_(id, 'create_card', 'Created card ' + cardCode, actor);

  const created = mapCardRow_(rowToObject_(CARD_HEADERS, row));
  created.link_count = 0;
  created.enabled_link_count = 0;
  return jsonOk_(created);
}

function handleUpdateCard_(payload, actor) {
  const id = String(payload.id || '').trim();
  if (!id) {
    return jsonError_('VALIDATION_ERROR', 'Card id is required.');
  }

  const sheet = getRequiredSheet_(SHEET_CARDS);
  if (!sheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_CARDS + '. Run setupSheets().');
  }
  const found = findRowById_(sheet, CARD_HEADERS, id);
  if (!found) {
    return jsonError_('NOT_FOUND', 'Card not found.');
  }

  const existing = found.obj;
  const previousStatus = normalizeStatus_(existing.status);
  const nextStatus = payload.status !== undefined ? normalizeStatus_(payload.status) : previousStatus;
  const nextCardCode = payload.card_code !== undefined
    ? String(payload.card_code).trim()
    : stripQuotePrefix_(String(existing.card_code || ''));
  const nextTitle = payload.title !== undefined
    ? String(payload.title).trim()
    : stripQuotePrefix_(String(existing.title || ''));

  if (nextCardCode.length < 2 || nextCardCode.length > 32) {
    return jsonError_('VALIDATION_ERROR', 'Card code must be 2-32 characters.');
  }
  if (nextTitle.length < 2 || nextTitle.length > 80) {
    return jsonError_('VALIDATION_ERROR', 'Title must be 2-80 characters.');
  }

  const allCards = readObjects_(SHEET_CARDS, CARD_HEADERS);
  const duplicateCode = allCards.some(function (c) {
    return String(c.id) !== id &&
      stripQuotePrefix_(String(c.card_code || '')).toLowerCase() === nextCardCode.toLowerCase();
  });
  if (duplicateCode) {
    return jsonError_('DUPLICATE_CARD_CODE', 'Another card already uses this card code.');
  }

  const now = new Date().toISOString();
  // Preserve immutable id and slug.
  const updatedRow = [
    String(existing.id),
    String(existing.slug),
    sanitizeCell(nextCardCode),
    sanitizeCell(nextTitle),
    sanitizeCell(String(payload.watcher_name !== undefined ? payload.watcher_name : stripQuotePrefix_(String(existing.watcher_name || ''))).slice(0, 80)),
    sanitizeCell(String(payload.patient_label !== undefined ? payload.patient_label : stripQuotePrefix_(String(existing.patient_label || ''))).slice(0, 80)),
    sanitizeCell(String(payload.patient_room !== undefined ? payload.patient_room : stripQuotePrefix_(String(existing.patient_room || ''))).slice(0, 40)),
    sanitizeCell(String(payload.ward_unit !== undefined ? payload.ward_unit : stripQuotePrefix_(String(existing.ward_unit || ''))).slice(0, 60)),
    sanitizeCell(String(payload.contact_number !== undefined ? payload.contact_number : stripQuotePrefix_(String(existing.contact_number || ''))).slice(0, 32)),
    nextStatus,
    sanitizeCell(String(payload.valid_from !== undefined ? payload.valid_from : formatDateOnly_(existing.valid_from)).slice(0, 20)),
    sanitizeCell(String(payload.valid_until !== undefined ? payload.valid_until : formatDateOnly_(existing.valid_until)).slice(0, 20)),
    sanitizeCell(String(payload.notes !== undefined ? payload.notes : stripQuotePrefix_(String(existing.notes || ''))).slice(0, 500)),
    payload.show_watcher_name !== undefined ? Boolean(payload.show_watcher_name) : toBool_(existing.show_watcher_name),
    payload.show_patient_label !== undefined ? Boolean(payload.show_patient_label) : toBool_(existing.show_patient_label),
    payload.show_patient_room !== undefined ? Boolean(payload.show_patient_room) : toBool_(existing.show_patient_room),
    payload.show_ward_unit !== undefined ? Boolean(payload.show_ward_unit) : toBool_(existing.show_ward_unit),
    payload.show_contact !== undefined ? Boolean(payload.show_contact) : toBool_(existing.show_contact),
    payload.show_valid_dates !== undefined ? Boolean(payload.show_valid_dates) : toBool_(existing.show_valid_dates),
    now,
  ];

  sheet.getRange(found.rowIndex, 1, 1, CARD_HEADERS.length).setValues([updatedRow]);
  SpreadsheetApp.flush();

  const auditAction = (nextStatus === 'lost' && previousStatus !== 'lost') ? 'mark_lost' : 'update_card';
  const summary = auditAction === 'mark_lost'
    ? 'Marked card ' + nextCardCode + ' as LOST'
    : 'Updated card ' + nextCardCode;
  appendAuditLog_(id, auditAction, summary, actor);

  const allLinksForCard = readObjects_(SHEET_LINKS, LINK_HEADERS)
    .filter(function (l) { return String(l.card_id) === id; });
  const updatedCard = mapCardRow_(rowToObject_(CARD_HEADERS, updatedRow));
  updatedCard.link_count = allLinksForCard.length;
  updatedCard.enabled_link_count = allLinksForCard.filter(function (l) { return toBool_(l.is_enabled); }).length;

  return jsonOk_(updatedCard);
}

function handleReassignCard_(payload, actor) {
  const id = String(payload.id || '').trim();
  if (!id) {
    return jsonError_('VALIDATION_ERROR', 'Card id is required.');
  }

  const sheet = getRequiredSheet_(SHEET_CARDS);
  if (!sheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_CARDS + '. Run setupSheets().');
  }
  const found = findRowById_(sheet, CARD_HEADERS, id);
  if (!found) {
    return jsonError_('NOT_FOUND', 'Card not found.');
  }

  const existing = found.obj;
  const clearLinks = payload.clearLinks !== undefined ? Boolean(payload.clearLinks) : (payload.keepLinks === false);
  const nextStatus = payload.nextStatus === 'lent' ? 'assigned' : 'available';
  const now = new Date().toISOString();

  // Preserve immutable id, slug, card_code, and base title; wipe assignment details.
  // Re-apply sanitizeCell on every rewritten string cell because getValues() strips leading apostrophes.
  const updatedRow = [
    sanitizeCell(String(existing.id)),
    sanitizeCell(String(existing.slug)),
    sanitizeCell(stripQuotePrefix_(String(existing.card_code || ''))),
    sanitizeCell(stripQuotePrefix_(String(existing.title || ''))),
    '',
    '',
    '',
    sanitizeCell(stripQuotePrefix_(String(existing.ward_unit || ''))),
    '',
    nextStatus,
    '',
    '',
    '',
    true,
    false,
    false,
    true,
    false,
    true,
    now,
  ];

  sheet.getRange(found.rowIndex, 1, 1, CARD_HEADERS.length).setValues([updatedRow]);

  if (clearLinks) {
    replaceLinksForCard_(id, []);
  }

  SpreadsheetApp.flush();

  const code = stripQuotePrefix_(String(existing.card_code || id));
  const summary = 'Reassigned card ' + code + ' to ' + nextStatus + (clearLinks ? ' (links cleared)' : ' (links kept)');
  appendAuditLog_(id, 'reassign_card', summary, actor);

  const remainingLinks = clearLinks
    ? []
    : readObjects_(SHEET_LINKS, LINK_HEADERS)
        .filter(function (l) { return String(l.card_id) === id; })
        .sort(function (a, b) { return Number(a.sort_order || 0) - Number(b.sort_order || 0); })
        .map(mapLinkRow_);

  const reassignedCard = mapCardRow_(rowToObject_(CARD_HEADERS, updatedRow));
  reassignedCard.link_count = remainingLinks.length;
  reassignedCard.enabled_link_count = remainingLinks.filter(function (l) { return l.is_enabled; }).length;

  return jsonOk_({
    card: reassignedCard,
    links: remainingLinks,
  });
}

function handleDeleteCard_(payload, actor) {
  const id = String(payload.id || '').trim();
  if (!id) {
    return jsonError_('VALIDATION_ERROR', 'Card id is required.');
  }

  const sheet = getRequiredSheet_(SHEET_CARDS);
  if (!sheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_CARDS + '. Run setupSheets().');
  }
  const linksSheet = getRequiredSheet_(SHEET_LINKS);
  if (!linksSheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_LINKS + '. Run setupSheets().');
  }
  const found = findRowById_(sheet, CARD_HEADERS, id);
  if (!found) {
    return jsonError_('NOT_FOUND', 'Card not found.');
  }

  const code = stripQuotePrefix_(String(found.obj.card_code || id));
  sheet.deleteRow(found.rowIndex);
  replaceLinksForCard_(id, []);
  SpreadsheetApp.flush();

  appendAuditLog_(id, 'delete_card', 'Deleted card ' + code, actor);
  return jsonOk_({ deletedId: id });
}

function handleSaveLinks_(payload, actor) {
  const cardId = String(payload.card_id || payload.cardId || '').trim();
  const linksInput = Array.isArray(payload.links) ? payload.links : null;
  if (!cardId || !linksInput) {
    return jsonError_('VALIDATION_ERROR', 'card_id and links array are required.');
  }

  const cardsSheet = getRequiredSheet_(SHEET_CARDS);
  if (!cardsSheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_CARDS + '. Run setupSheets().');
  }
  const linksSheet = getRequiredSheet_(SHEET_LINKS);
  if (!linksSheet) {
    return jsonError_('SHEET_MISSING', 'Missing required sheet tab: ' + SHEET_LINKS + '. Run setupSheets().');
  }
  const cardFound = findRowById_(cardsSheet, CARD_HEADERS, cardId);
  if (!cardFound) {
    return jsonError_('NOT_FOUND', 'Card not found.');
  }

  const now = new Date().toISOString();
  const sanitizedRows = [];

  for (let i = 0; i < linksInput.length; i++) {
    const item = linksInput[i] || {};
    const label = String(item.label || '').trim();
    const rawUrl = String(item.url || '').trim();

    if (!label || label.length > 60) {
      return jsonError_('VALIDATION_ERROR', 'Each link label must be 1-60 characters.');
    }
    const safeUrl = sanitizeUrl_(rawUrl);
    if (!safeUrl || safeUrl.length > 512) {
      return jsonError_(
        'INVALID_URL_SCHEME',
        'Link URL must start with https:, http:, tel:, or mailto:.'
      );
    }

    const rawId = item.id ? String(item.id).trim() : '';
    const safeLinkId = rawId && SAFE_ID_REGEX.test(rawId) ? rawId : Utilities.getUuid();

    sanitizedRows.push([
      sanitizeCell(safeLinkId),
      sanitizeCell(cardId),
      sanitizeCell(label),
      sanitizeCell(safeUrl),
      normalizeCategory_(item.category),
      i,
      item.is_enabled !== undefined ? Boolean(item.is_enabled) : true,
      now,
    ]);
  }

  replaceLinksForCard_(cardId, sanitizedRows);
  SpreadsheetApp.flush();

  const code = stripQuotePrefix_(String(cardFound.obj.card_code || cardId));
  appendAuditLog_(cardId, 'update_links', 'Saved ' + sanitizedRows.length + ' link(s) for ' + code, actor);

  return jsonOk_(sanitizedRows.map(function (r) {
    return mapLinkRow_(rowToObject_(LINK_HEADERS, r));
  }));
}

function handleListAuditLog_(limitInput) {
  const limit = Math.max(1, Math.min(200, Number(limitInput) || 200));
  const rows = readObjects_(SHEET_AUDIT, AUDIT_HEADERS)
    .reverse()
    .slice(0, limit)
    .map(function (r) {
      return {
        id: String(r.id || ''),
        timestamp: formatIsoTimestamp_(r.timestamp),
        card_id: String(r.card_id || ''),
        action: String(r.action || ''),
        summary: stripQuotePrefix_(String(r.summary || '')),
        actor: stripQuotePrefix_(String(r.actor || '')),
      };
    });
  return jsonOk_(rows);
}

// ---------------------------------------------------------------------------
// Security, Validation, and Sheet Utilities
// ---------------------------------------------------------------------------

/**
 * Neutralizes spreadsheet formula injection by prefixing a leading apostrophe
 * before values starting with =, +, -, @, tab, or carriage return.
 */
function sanitizeCell(value) {
  if (typeof value !== 'string') return value;
  const normalized = value.replace(/\r\n/g, '\n');
  if (/^[=+\-@\t\r]/.test(normalized)) {
    return "'" + normalized;
  }
  return normalized;
}

function stripQuotePrefix_(value) {
  if (typeof value !== 'string') return '';
  if (value.charAt(0) === "'" && /^[=+\-@\t\r]/.test(value.slice(1))) {
    return value.slice(1);
  }
  return value;
}

function sanitizeUrl_(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || trimmed.length > 512) return '';
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return '';
  const match = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*:)/);
  if (!match) return '';
  const scheme = match[1].toLowerCase();
  if (ALLOWED_URL_SCHEMES.indexOf(scheme) === -1) {
    return '';
  }
  if ((scheme === 'https:' || scheme === 'http:') && !/^https?:\/\/\S+/i.test(trimmed)) {
    return '';
  }
  if (scheme === 'tel:' && !/^tel:[+\d()\-.\s#*,;]+$/i.test(trimmed)) {
    return '';
  }
  if (scheme === 'mailto:' && !/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+/i.test(trimmed)) {
    return '';
  }
  return trimmed;
}

function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_TIMEOUT_MS)) {
    return jsonError_('LOCK_BUSY', 'Another edit is in progress');
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function hashPassword_(salt, password) {
  let digest = salt + ':' + password;
  for (let i = 0; i < HASH_ITERATIONS; i++) {
    digest = bytesToHex_(
      Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, digest, Utilities.Charset.UTF_8)
    );
  }
  return digest;
}

function generateHexToken_() {
  const seed = Utilities.getUuid() + ':' + Utilities.getUuid() + ':' + Date.now();
  return bytesToHex_(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, seed, Utilities.Charset.UTF_8)
  );
}

function bytesToHex_(bytes) {
  return bytes
    .map(function (b) {
      const n = b < 0 ? b + 256 : b;
      return ('0' + n.toString(16)).slice(-2);
    })
    .join('');
}

function constantTimeEquals_(a, b) {
  const strA = String(a);
  const strB = String(b);
  let diff = strA.length ^ strB.length;
  const maxLen = Math.max(strA.length, strB.length);
  for (let i = 0; i < maxLen; i++) {
    const codeA = i < strA.length ? strA.charCodeAt(i) : 0;
    const codeB = i < strB.length ? strB.charCodeAt(i) : 0;
    diff |= codeA ^ codeB;
  }
  return diff === 0;
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  // Force text format (@) on date/timestamp columns so Sheets never coerces ISO dates to Date objects.
  if (name === SHEET_CARDS) {
    const maxRows = Math.max(sheet.getMaxRows() - 1, 1);
    const vfCol = headers.indexOf('valid_from') + 1;
    const vuCol = headers.indexOf('valid_until') + 1;
    const upCol = headers.indexOf('updated_at') + 1;
    if (vfCol > 0) sheet.getRange(2, vfCol, maxRows, 1).setNumberFormat('@');
    if (vuCol > 0) sheet.getRange(2, vuCol, maxRows, 1).setNumberFormat('@');
    if (upCol > 0) sheet.getRange(2, upCol, maxRows, 1).setNumberFormat('@');
  } else if (name === SHEET_LINKS) {
    const maxRows = Math.max(sheet.getMaxRows() - 1, 1);
    const upCol = headers.indexOf('updated_at') + 1;
    if (upCol > 0) sheet.getRange(2, upCol, maxRows, 1).setNumberFormat('@');
  } else if (name === SHEET_AUDIT) {
    const maxRows = Math.max(sheet.getMaxRows() - 1, 1);
    const tsCol = headers.indexOf('timestamp') + 1;
    if (tsCol > 0) sheet.getRange(2, tsCol, maxRows, 1).setNumberFormat('@');
  }
  return sheet;
}

function getRequiredSheet_(name) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name) || null;
}

function formatDateOnly_(value) {
  if (value === null || value === undefined || value === '') return '';
  if (value instanceof Date && !isNaN(value.getTime())) {
    const tz = Session.getScriptTimeZone() || 'UTC';
    return Utilities.formatDate(value, tz, 'yyyy-MM-dd');
  }
  return stripQuotePrefix_(String(value));
}

function formatIsoTimestamp_(value) {
  if (value === null || value === undefined || value === '') return '';
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value.toISOString();
  }
  return String(value);
}

function readObjects_(sheetName, expectedHeaders) {
  const sheet = getRequiredSheet_(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const lastCol = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  const actualHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getValues();
  return values.map(function (row) {
    const obj = {};
    for (let i = 0; i < actualHeaders.length; i++) {
      if (actualHeaders[i]) {
        obj[actualHeaders[i]] = row[i];
      }
    }
    return obj;
  });
}

function rowToObject_(headers, row) {
  const obj = {};
  for (let i = 0; i < headers.length; i++) {
    obj[headers[i]] = row[i];
  }
  return obj;
}

function findRowById_(sheet, headers, id) {
  if (!sheet) return null;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const lastCol = Math.max(sheet.getLastColumn(), headers.length);
  const actualHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  let idColIdx = actualHeaders.indexOf('id');
  if (idColIdx === -1) {
    idColIdx = actualHeaders.indexOf('card_id');
  }
  if (idColIdx === -1) {
    return null;
  }
  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][idColIdx]) === String(id)) {
      const obj = {};
      for (let c = 0; c < actualHeaders.length; c++) {
        if (actualHeaders[c]) {
          obj[actualHeaders[c]] = values[i][c];
        }
      }
      return {
        rowIndex: i + 2,
        obj: obj,
      };
    }
  }
  return null;
}

function replaceLinksForCard_(cardId, newRows) {
  const sheet = getRequiredSheet_(SHEET_LINKS);
  if (!sheet) {
    throw new Error('Missing required sheet tab: ' + SHEET_LINKS);
  }
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const allValues = sheet.getRange(2, 1, lastRow - 1, LINK_HEADERS.length).getValues();
    // Re-apply sanitizeCell to every kept row because getValues() strips leading apostrophes.
    const kept = allValues
      .filter(function (row) {
        return String(row[1]) !== String(cardId);
      })
      .map(function (row) {
        return row.map(function (cell, colIdx) {
          if (typeof cell === 'string') {
            return sanitizeCell(stripQuotePrefix_(cell));
          }
          if (colIdx === 7 && cell instanceof Date) {
            return formatIsoTimestamp_(cell);
          }
          return cell;
        });
      });
    const finalRows = kept.concat(newRows);
    sheet.getRange(2, 1, lastRow - 1, LINK_HEADERS.length).clearContent();
    if (finalRows.length > 0) {
      sheet.getRange(2, 1, finalRows.length, LINK_HEADERS.length).setValues(finalRows);
    }
    return;
  }
  if (newRows.length > 0) {
    sheet.getRange(2, 1, newRows.length, LINK_HEADERS.length).setValues(newRows);
  }
}

function appendAuditLog_(cardId, action, summary, actor) {
  const sheet = getRequiredSheet_(SHEET_AUDIT);
  if (!sheet) {
    return;
  }
  sheet.appendRow([
    Utilities.getUuid(),
    new Date().toISOString(),
    String(cardId || ''),
    sanitizeCell(String(action || '')),
    sanitizeCell(String(summary || '').slice(0, 160)),
    sanitizeCell(String(actor || ADMIN_USER_DEFAULT)),
  ]);
}

function mapCardRow_(r) {
  return {
    id: String(r.id || ''),
    slug: String(r.slug || ''),
    card_code: stripQuotePrefix_(String(r.card_code || '')),
    title: stripQuotePrefix_(String(r.title || '')),
    watcher_name: stripQuotePrefix_(String(r.watcher_name || '')),
    patient_label: stripQuotePrefix_(String(r.patient_label || '')),
    patient_room: stripQuotePrefix_(String(r.patient_room || '')),
    ward_unit: stripQuotePrefix_(String(r.ward_unit || '')),
    contact_number: stripQuotePrefix_(String(r.contact_number || '')),
    status: normalizeStatus_(r.status),
    valid_from: formatDateOnly_(r.valid_from),
    valid_until: formatDateOnly_(r.valid_until),
    notes: stripQuotePrefix_(String(r.notes || '')),
    show_watcher_name: toBool_(r.show_watcher_name),
    show_patient_label: toBool_(r.show_patient_label),
    show_patient_room: toBool_(r.show_patient_room),
    show_ward_unit: toBool_(r.show_ward_unit),
    show_contact: toBool_(r.show_contact),
    show_valid_dates: toBool_(r.show_valid_dates),
    updated_at: formatIsoTimestamp_(r.updated_at),
  };
}

function mapLinkRow_(r) {
  return {
    id: String(r.id || ''),
    card_id: String(r.card_id || ''),
    label: stripQuotePrefix_(String(r.label || '')),
    url: stripQuotePrefix_(String(r.url || '')),
    category: normalizeCategory_(r.category),
    sort_order: Number(r.sort_order || 0),
    is_enabled: toBool_(r.is_enabled),
    updated_at: formatIsoTimestamp_(r.updated_at),
  };
}

function normalizeStatus_(value) {
  const s = String(value || '').trim().toLowerCase();
  if (s === 'lent' || s === 'active') return 'assigned';
  if (s === 'returned') return 'available';
  return ALLOWED_STATUSES.indexOf(s) !== -1 ? s : 'available';
}

function normalizeCategory_(value) {
  const c = String(value || '').trim().toLowerCase();
  return ALLOWED_CATEGORIES.indexOf(c) !== -1 ? c : 'general';
}

function toBool_(value) {
  if (value === true) return true;
  if (value === false) return false;
  return String(value).trim().toLowerCase() === 'true';
}

function safeErrorMessage_(err) {
  if (!err) return 'Unexpected error.';
  return String(err.message || err).slice(0, 180);
}

function jsonOk_(data) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, data: data }))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonError_(code, message) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: false, error: { code: code, message: message } }))
    .setMimeType(ContentService.MimeType.JSON);
}
