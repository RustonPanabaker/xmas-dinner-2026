/**
 * Xmas 2026 Dinner – comments backend.
 * Create a new project at https://script.google.com (or Extensions → Apps Script in the sheet),
 * paste this in, then Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone).
 *
 * Sheet "comments" columns: id | created_at | name | body | addressed
 */
const SHEET_ID = '1Ke2nbsp36hfjfejG0OtXqCNiM3sW6SQ-xyQYoMgIPN8';
const SHEET = 'comments';
const MAX_NAME = 50;
const MAX_BODY = 1000;
const PER_CLIENT_SECONDS = 30;   // 1 post per 30 s per browser
const GLOBAL_MAX_PER_10MIN = 30; // hard cap across everyone

function doGet() {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET);
  const rows = sh.getLastRow() > 1
    ? sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues()
    : [];
  const comments = rows
    .filter(r => r[0])
    .map(r => ({
      id: String(r[0]),
      created_at: new Date(r[1]).toISOString(),
      name: String(r[2]),
      body: String(r[3]),
      addressed: r[4] === true,
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return json({ ok: true, comments });
}

function doPost(e) {
  let p;
  try { p = JSON.parse(e.postData.contents); } catch (_) { return json({ ok: false, error: 'bad request' }); }

  // Honeypot: real people never fill the hidden "website" field.
  if (p.website) return json({ ok: true, ignored: true });

  const name = clean(p.name, MAX_NAME);
  const body = clean(p.body, MAX_BODY);
  if (!name || !body) return json({ ok: false, error: 'Name and comment are required.' });

  const cache = CacheService.getScriptCache();
  const clientKey = 'c_' + String(p.client || '').slice(0, 40);
  if (cache.get(clientKey)) return json({ ok: false, error: 'Please wait 30 seconds between comments.' });
  const globalCount = Number(cache.get('global') || 0);
  if (globalCount >= GLOBAL_MAX_PER_10MIN) return json({ ok: false, error: 'Too many comments right now — try again in a few minutes.' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const id = Utilities.getUuid().slice(0, 8);
    const now = new Date();
    SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET)
      .appendRow([id, now, safeCell(name), safeCell(body), false]);
    cache.put(clientKey, '1', PER_CLIENT_SECONDS);
    cache.put('global', String(globalCount + 1), 600);
    return json({ ok: true, comment: { id, created_at: now.toISOString(), name, body, addressed: false } });
  } finally {
    lock.releaseLock();
  }
}

// Plain text only: strip control chars, collapse to max length.
function clean(s, max) {
  return String(s || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}
// Stop Sheets treating text like "=..." as a formula.
function safeCell(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
