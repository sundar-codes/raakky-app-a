// AUTOMATED VERIFICATION SUITE FOR RAAKKY APP A (UNIT, AUTH CRYPTO, UI & POLICY INVARIANTS)

import assert from 'node:assert';
import fs from 'node:fs';
import {
  hashPasswordPbkdf2,
  verifyPasswordAgainstRecord,
  signAdminJwt,
  verifyAdminRequest,
} from '../functions/_lib/authJwt.ts';

console.log('====================================================');
console.log('RUNNING RAAKKY APP A UNIT & INVARIANT TEST SUITE');
console.log('====================================================\n');

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

// ----------------------------------------------------------------
// 1. REAL CRYPTOGRAPHY, SHARED AUTH & JWT SESSION CLAIMS
// ----------------------------------------------------------------
test('PBKDF2 password hashing uses unique salt and verifies strictly', async () => {
  const first = await hashPasswordPbkdf2('RaakkyShop#2026');
  const second = await hashPasswordPbkdf2('RaakkyShop#2026');

  assert.ok(first.hash.startsWith('pbkdf2$'), 'Hash must use pbkdf2$ prefix');
  assert.notStrictEqual(first.salt, second.salt, 'Each hash must generate a unique salt');
  assert.notStrictEqual(first.hash, second.hash, 'Hashes with distinct salts must differ');

  const validCheck = await verifyPasswordAgainstRecord('RaakkyShop#2026', first.hash, first.salt);
  assert.strictEqual(validCheck.valid, true);
  assert.strictEqual(validCheck.needsUpgrade, false);

  const wrongCheck = await verifyPasswordAgainstRecord('wrong-pass', first.hash, first.salt);
  assert.strictEqual(wrongCheck.valid, false);
});

test('Legacy 0005 SHA-256 record verifies valid credentials and requests PBKDF2 upgrade', async () => {
  const migrationSql = fs.readFileSync('migrations/0005_shared_shop_auth_and_sessions.sql', 'utf8');
  assert.ok(
    migrationSql.includes('3a2f5abf0458e844b7b130f5d60073c8e6e50ff24d8e69a70e9616ffdd6ce16d'),
    '0005 migration must contain hashed credential, not plaintext'
  );
  assert.ok(!migrationSql.includes("'raakky2026'"), '0005 migration must not contain plaintext password');

  const check = await verifyPasswordAgainstRecord(
    'raakky2026',
    '3a2f5abf0458e844b7b130f5d60073c8e6e50ff24d8e69a70e9616ffdd6ce16d',
    'rk_salt_2026_shared'
  );
  assert.strictEqual(check.valid, true);
  assert.strictEqual(check.needsUpgrade, true);
});

test('JWT signs and verifies shared shop multi-device claims (sid, deviceId, deviceLabel)', async () => {
  const env = { ENVIRONMENT: 'development' };
  const token = await signAdminJwt(
    {
      id: 'stf_shop_shared',
      username: 'raakky',
      fullName: 'Raakky Shop Counter',
      role: 'OWNER',
      sid: 'sess_device_4',
      deviceId: 'dev_4',
      deviceLabel: 'Packing Station',
    },
    env
  );

  const req = new Request('https://raakky-app-a.pages.dev/api/admin/orders', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const claims = await verifyAdminRequest(req, env);

  assert.strictEqual(claims.sub, 'stf_shop_shared');
  assert.strictEqual(claims.username, 'raakky');
  assert.strictEqual(claims.sid, 'sess_device_4');
  assert.strictEqual(claims.deviceId, 'dev_4');
  assert.strictEqual(claims.deviceLabel, 'Packing Station');
});

test('Production JWT verification fails closed when JWT_SECRET is missing', async () => {
  const token = await signAdminJwt(
    {
      id: 'stf_shop_shared',
      username: 'raakky',
      fullName: 'Raakky Shop Counter',
      role: 'OWNER',
    },
    { ENVIRONMENT: 'development' }
  );
  const req = new Request('https://raakky-app-a.pages.dev/api/admin/orders', {
    headers: { Authorization: `Bearer ${token}` },
  });

  await assert.rejects(
    verifyAdminRequest(req, { ENVIRONMENT: 'production' }),
    (err) => err && err.code === 'SERVER_AUTH_MISCONFIGURED'
  );
});

// ----------------------------------------------------------------
// 2. SECURITY, NAVIGATION & OFFLINE SAFETY INVARIANTS
// ----------------------------------------------------------------
test('Login UI contains zero hardcoded passwords or default plaintext secrets', () => {
  const loginSrc = fs.readFileSync('src/pages/Login.tsx', 'utf8');
  assert.ok(!loginSrc.includes('raakky2026'), 'Hardcoded password must never appear in Login.tsx');
  assert.ok(!loginSrc.includes('shop_manager'), 'Nonexistent shop_manager username must not be hardcoded');
});

test('Frontend API client contains zero mock order fallbacks', () => {
  const apiSrc = fs.readFileSync('src/services/api.ts', 'utf8');
  assert.ok(!apiSrc.includes('DEFAULT_ORDERS'), 'Fake mock DEFAULT_ORDERS fallback must not exist');
  assert.ok(!apiSrc.includes('handleLocalFallback'), 'Silent fake-success fallback must not exist');
  assert.ok(apiSrc.includes('ApiClientError'), 'Typed network/API error handling must exist');
});

test('App navigation exposes strictly 3 modules: Orders, History, Settings', () => {
  const sidebarSrc = fs.readFileSync('src/components/layout/Sidebar.tsx', 'utf8');
  const mobileNavSrc = fs.readFileSync('src/components/layout/MobileNav.tsx', 'utf8');
  const appSrc = fs.readFileSync('src/App.tsx', 'utf8');

  for (const src of [sidebarSrc, mobileNavSrc]) {
    assert.ok(src.includes("to: '/orders'"), 'Orders route must be present');
    assert.ok(src.includes("to: '/history'"), 'History route must be present');
    assert.ok(src.includes("to: '/settings'"), 'Settings route must be present');
    assert.ok(!src.includes("'/dashboard'"), 'Obsolete dashboard nav must not exist');
    assert.ok(!src.includes("'/reports'"), 'Obsolete reports nav must not exist');
    assert.ok(!src.includes("'/invoices'"), 'Separate invoices nav must not exist');
    assert.ok(!src.includes("'/products'"), 'Separate products nav must not exist');
  }

  assert.ok(appSrc.includes('path="orders/:id"'), 'Dedicated OrderDetail route must exist');
});

test('PWA assets, brand badge images, and non-caching /api Service Worker rules exist', () => {
  const requiredPublicFiles = [
    'public/images/raakky-brand-badge.png',
    'public/images/icon-192.png',
    'public/images/icon-512.png',
    'public/images/apple-touch-icon.png',
    'public/manifest.webmanifest',
    'public/sw.js',
  ];
  for (const file of requiredPublicFiles) {
    assert.ok(fs.existsSync(file), `Required brand/PWA file missing: ${file}`);
  }

  const swSrc = fs.readFileSync('public/sw.js', 'utf8');
  assert.ok(swSrc.includes("pathname.startsWith('/api')"), 'Service worker must explicitly bypass /api/*');
  assert.ok(
    !swSrc.includes("caches.match('/index.html') ||"),
    'Service worker fallback must await Promise result before falling back to /'
  );

  const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8'));
  assert.strictEqual(manifest.theme_color.toLowerCase(), '#d90429');
  assert.strictEqual(manifest.start_url, '/');
});

// ----------------------------------------------------------------
// 3. BILINGUAL LOCALIZATION & BROILER CATALOGUE POLICIES
// ----------------------------------------------------------------
test('English and Tamil locale dictionaries exist with Raakky branding', () => {
  const enFile = fs.readFileSync('src/locales/en.ts', 'utf8');
  const taFile = fs.readFileSync('src/locales/ta.ts', 'utf8');
  assert.ok(enFile.length > 500, 'en.ts must contain complete dictionary');
  assert.ok(taFile.length > 500, 'ta.ts must contain complete dictionary');
  assert.ok(taFile.includes('தி ராக்கி சிக்கன்'), 'Tamil brand name must be present');
});

test('Canonical 0004 catalog offers strictly Broiler Chicken cuts (no country chicken, no marinated cuts)', () => {
  const catalogSqlNoComments = fs
    .readFileSync('migrations/0004_storefront_catalog_sync.sql', 'utf8')
    .replace(/--.*$/gm, '')
    .toLowerCase();
  assert.ok(!catalogSqlNoComments.includes('country chicken'), 'Country chicken must not exist');
  assert.ok(
    !catalogSqlNoComments.replace(/not marinated/g, '').includes('marinated'),
    'Marinated items must not exist'
  );
  assert.ok(catalogSqlNoComments.includes('chicken 65 fry pieces'), 'Plain Chicken 65 fry pieces cut must exist');
});

test('Notification audio service, context, Settings UI picker, and bilingual keys support presets and browser custom audio', () => {
  const soundServiceSrc = fs.readFileSync('src/services/notificationSounds.ts', 'utf8');
  const expectedPresets = [
    'kitchen-chime',
    'counter-bell',
    'urgent-alert',
    'soft-melody',
    'door-chime',
    'digital-beep',
  ];
  for (const presetId of expectedPresets) {
    assert.ok(soundServiceSrc.includes(`'${presetId}'`), `Missing built-in sound preset: ${presetId}`);
  }
  assert.ok(soundServiceSrc.includes("DEFAULT_SOUND_ID: BuiltinNotificationSoundId = 'kitchen-chime'"));
  assert.ok(soundServiceSrc.includes('export function isBuiltinSoundId'));
  assert.ok(soundServiceSrc.includes('export async function saveCustomNotificationAudio'));
  assert.ok(soundServiceSrc.includes('export async function listCustomNotificationAudios'));
  assert.ok(soundServiceSrc.includes('export async function getCustomAudioData'));
  assert.ok(soundServiceSrc.includes('export async function deleteCustomNotificationAudio'));
  assert.ok(soundServiceSrc.includes('export function playBuiltinTone'));
  assert.ok(soundServiceSrc.includes('indexedDB'), 'Custom audio storage must support IndexedDB');
  assert.ok(soundServiceSrc.includes('localStorage'), 'Custom audio storage must include localStorage fallback');
  assert.ok(soundServiceSrc.includes('navigator.storage.persist'), 'Custom audio storage must request persistent browser storage');

  const notifCtxSrc = fs.readFileSync('src/contexts/NotificationContext.tsx', 'utf8');
  assert.ok(notifCtxSrc.includes('soundId: DEFAULT_SOUND_ID'));
  assert.ok(notifCtxSrc.includes('uploadCustomAudio'));
  assert.ok(notifCtxSrc.includes('removeCustomAudio'));
  assert.ok(notifCtxSrc.includes('stopNotificationSound'));
  assert.ok(notifCtxSrc.includes('decodeAudioData'));
  assert.ok(notifCtxSrc.includes('new Audio('));

  const pickerSrc = fs.readFileSync('src/components/settings/NotificationSoundPicker.tsx', 'utf8');
  assert.ok(pickerSrc.includes('BUILTIN_NOTIFICATION_SOUNDS'));
  assert.ok(pickerSrc.includes('type="file"'));
  assert.ok(pickerSrc.includes('uploadCustomAudio'));
  assert.ok(pickerSrc.includes('removeCustomAudio'));
  assert.ok(pickerSrc.includes('playNewOrderSound'));

  const settingsSrc = fs.readFileSync('src/pages/SettingsPage.tsx', 'utf8');
  assert.ok(settingsSrc.includes('<NotificationSoundPicker />'));

  const enFile = fs.readFileSync('src/locales/en.ts', 'utf8');
  const taFile = fs.readFileSync('src/locales/ta.ts', 'utf8');
  for (const key of ['notificationAudioTitle', 'notificationAudioHelp', 'uploadCustomAudio', 'customAudioHint']) {
    assert.ok(enFile.includes(`${key}:`), `English locale missing key: ${key}`);
    assert.ok(taFile.includes(`${key}:`), `Tamil locale missing key: ${key}`);
  }
});

let passed = 0;
let failed = 0;

for (const t of tests) {
  try {
    await t.fn();
    console.log(`[PASS] ${t.name}`);
    passed++;
  } catch (err) {
    console.error(`[FAIL] ${t.name}`);
    console.error(`       Error: ${err instanceof Error ? err.stack || err.message : String(err)}`);
    failed++;
  }
}

console.log('\n====================================================');
console.log(`UNIT TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
}
