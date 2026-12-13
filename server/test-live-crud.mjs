import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { del } from '@vercel/blob';

const rawUrl = process.env.SS_LIVE_API_URL?.trim().replace(/\/+$/, '');
if (!rawUrl || !rawUrl.startsWith('https://')) throw new Error('Set SS_LIVE_API_URL to the public HTTPS site URL.');
if (!process.env.SS_SELLER_EMAIL || !process.env.SS_SELLER_PASSWORD) throw new Error('Set SS_SELLER_EMAIL and SS_SELLER_PASSWORD for the existing seller account.');
const base = rawUrl.endsWith('/api') ? rawUrl : rawUrl + '/api';

async function call(path, options = {}) {
  const response = await fetch(base + path, {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}) },
    body: options.data === undefined ? undefined : JSON.stringify(options.data),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status} ${data.error || ''}`);
  return data;
}

const health = await call('/health');
assert.equal(health.ok, true);
const login = await call('/seller/login', { method: 'POST', data: { email: process.env.SS_SELLER_EMAIL, password: process.env.SS_SELLER_PASSWORD } });
const me = await call('/seller/me', { token: login.token });
assert.equal(me.email, process.env.SS_SELLER_EMAIL.trim().toLowerCase());
console.log('Seller login: passed');

const uploadDir = new URL('./private/uploads/', import.meta.url);
const chosen = readdirSync(uploadDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(jpg|png|webp)$/.test(entry.name))
  .map((entry) => ({ name: entry.name, bytes: statSync(new URL(entry.name, uploadDir)).size }))
  .filter((entry) => entry.bytes >= 100 && entry.bytes <= 3 * 1024 * 1024)
  .sort((a, b) => a.bytes - b.bytes)[0];
if (!chosen) throw new Error('Add a JPEG, PNG, or WebP under 3 MB to server/private/uploads/ for the live test.');
const filename = new URL(chosen.name, uploadDir);
const mime = chosen.name.endsWith('.png') ? 'image/png' : chosen.name.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
const image = await call('/seller/images', { method: 'POST', token: login.token, data: { mime, base64: readFileSync(filename).toString('base64') } });
assert.equal(image.url.startsWith('https://'), true);
console.log('Blob photo upload: passed');

let createdId;
let deleted = false;
try {
  const draft = {
    name: 'Temporary Live Test Piece', subtitle: 'Live catalog check',
    category: 'Tees', department: 'Girls', price: 200, originalPrice: 250,
    description: 'Temporary product used to verify seller and buyer catalog updates.',
    sizes: ['S', 'M'], baseSize: 'S', sizeStep: 20,
    colors: [{ name: 'Black', hex: '#111111' }], images: [image.url],
    fit: 'Regular fit', featured: false, details: [], deliveryCharge: 30, deliveryDays: 7,
  };
  const created = await call('/seller/products', { method: 'POST', token: login.token, data: draft });
  createdId = created.product.id;
  assert.equal((await call('/products')).products.some((product) => product.id === createdId), true);
  console.log('Create and buyer read: passed');

  const updated = await call(`/seller/products/${createdId}`, { method: 'PUT', token: login.token, data: { ...draft, name: 'Temporary Updated Test Piece', price: 220 } });
  assert.equal(updated.product.price, 220);
  assert.equal((await call('/products')).products.find((product) => product.id === createdId)?.name, 'Temporary Updated Test Piece');
  console.log('Update and buyer read: passed');

  await call(`/seller/products/${createdId}`, { method: 'DELETE', token: login.token });
  deleted = true;
  assert.equal((await call('/products')).products.some((product) => product.id === createdId), false);
  console.log('Delete and buyer read: passed');
} finally {
  if (createdId && !deleted) {
    try { await call(`/seller/products/${createdId}`, { method: 'DELETE', token: login.token }); deleted = true; }
    catch { console.error(`Clean up product ${createdId} in Seller studio.`); }
  }
  if (deleted && (process.env.BLOB_READ_WRITE_TOKEN || (process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID))) {
    await del(image.url).catch(() => console.error('Temporary photo cleanup failed; remove it from Blob storage.'));
  }
}
