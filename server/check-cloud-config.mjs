import { neon } from '@neondatabase/serverless';
import { lookup } from 'node:dns/promises';
import { existsSync, readFileSync } from 'node:fs';
import { scryptSync, timingSafeEqual } from 'node:crypto';

function report(name, state) {
  console.log(`${name}: ${state}`);
}

function databaseFailure(error) {
  const message = String(error?.message || '').toLowerCase();
  if (/password authentication failed|invalid password|28p01/.test(message)) return 'authentication failed; copy a fresh Neon connection string';
  if (/role .* does not exist|invalid user/.test(message)) return 'database user is wrong';
  if (/database .* does not exist/.test(message)) return 'database name is wrong';
  if (/endpoint|hostname|enotfound|dns/.test(message)) return 'database host or endpoint is wrong';
  if (/fetch failed|network|timeout|connect/.test(message)) return 'network or Neon endpoint is unreachable';
  return `failed (${error?.code || error?.name || 'connection error'})`;
}

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  report('DATABASE_URL', 'missing');
} else {
  try {
    const parsed = new URL(databaseUrl);
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !parsed.hostname) throw new Error('invalid');
    report('DATABASE_URL format', 'valid');
    report('Neon hostname format', parsed.hostname.endsWith('.neon.tech') ? 'expected suffix' : 'unexpected suffix');
    try { await lookup(parsed.hostname); report('Neon hostname DNS', 'resolves'); }
    catch { report('Neon hostname DNS', 'does not resolve'); }
    try {
      const sql = neon(databaseUrl);
      await sql`SELECT 1`;
      report('Neon connection', 'working');
      const tables = await sql`SELECT to_regclass('ss_seller') AS seller, to_regclass('ss_products') AS products`;
      report('Store tables', tables[0]?.seller && tables[0]?.products ? 'present' : 'not created yet');
    } catch (error) {
      report('Neon connection', databaseFailure(error));
    }
  } catch {
    report('DATABASE_URL format', 'invalid; use the full Neon postgresql:// connection string');
  }
}

report('Blob token for local migration', process.env.BLOB_READ_WRITE_TOKEN?.trim() ? 'present' : 'missing');
const setup = process.env.SS_SETUP_KEY || '';
const signing = process.env.SS_SIGNING_KEY || '';
report('SS_SETUP_KEY', setup.length >= 32 ? 'valid length' : 'missing or shorter than 32 characters');
report('SS_SIGNING_KEY', signing.length >= 32 ? 'valid length' : 'missing or shorter than 32 characters');
if (setup && signing) report('Store keys', setup === signing ? 'must be different' : 'different');

const expoUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
report('EXPO_PUBLIC_API_URL', !expoUrl ? 'blank; correct for the hosted website' : /^https:\/\/[^/]+\/api\/?$/.test(expoUrl) ? 'valid native API URL' : 'invalid for a production native build; use https://YOUR-SITE/api');

const localStoreFile = new URL('./private/store.json', import.meta.url);
if (existsSync(localStoreFile)) {
  const seller = JSON.parse(readFileSync(localStoreFile, 'utf8')).seller;
  if (seller && process.env.SS_SELLER_EMAIL && process.env.SS_SELLER_PASSWORD) {
    const hash = scryptSync(process.env.SS_SELLER_PASSWORD, seller.salt, 64);
    const expected = Buffer.from(seller.hash, 'hex');
    report('Local seller login', process.env.SS_SELLER_EMAIL.trim().toLowerCase() === seller.email && hash.length === expected.length && timingSafeEqual(hash, expected) ? 'matches local account' : 'does not match local account');
  }
}

const liveUrl = process.env.SS_LIVE_API_URL?.trim().replace(/\/+$/, '');
if (!liveUrl) {
  report('SS_LIVE_API_URL', 'missing; live check unavailable');
} else {
  try {
    const parsed = new URL(liveUrl);
    if (parsed.protocol !== 'https:') throw new Error('not-https');
    const apiBase = liveUrl.endsWith('/api') ? liveUrl : liveUrl + '/api';
    const response = await fetch(apiBase + '/health', { signal: AbortSignal.timeout(10000) });
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null;
    report('Live API health', response.ok && data?.ok === true ? 'working' : `not ready (HTTP ${response.status}; ${contentType.includes('application/json') ? 'JSON response' : 'non-JSON response'})`);
  } catch (error) {
    report('Live API health', `unreachable (${error.name || 'network error'})`);
  }
}
