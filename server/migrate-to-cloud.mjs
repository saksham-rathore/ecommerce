import { existsSync, readFileSync } from 'node:fs';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { put } from '@vercel/blob';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Pull the Vercel project environment before migrating.');
if (!process.env.BLOB_READ_WRITE_TOKEN && !(process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID)) throw new Error('Connect a public Vercel Blob store before migrating.');

const dataDir = new URL('./private/', import.meta.url);
const storeFile = new URL('store.json', dataDir);
if (!existsSync(storeFile)) throw new Error('Local seller data was not found in server/private/store.json.');
const source = JSON.parse(readFileSync(storeFile, 'utf8'));
const newPassword = process.env.SS_NEW_SELLER_PASSWORD || '';
if (source.seller && (newPassword.length < 12 || newPassword.length > 200)) throw new Error('Set SS_NEW_SELLER_PASSWORD to a new 12–200 character password in ignored .env.local before migrating.');
const sql = neon(process.env.DATABASE_URL);

await sql`CREATE TABLE IF NOT EXISTS ss_seller (id integer PRIMARY KEY CHECK (id = 1), email text NOT NULL, salt text NOT NULL, hash text NOT NULL)`;
await sql`CREATE TABLE IF NOT EXISTS ss_products (id text PRIMARY KEY, data jsonb NOT NULL, sort_order bigint NOT NULL)`;
await sql`CREATE TABLE IF NOT EXISTS ss_images (url text PRIMARY KEY)`;
await sql`CREATE TABLE IF NOT EXISTS ss_meta (key text PRIMARY KEY)`;
await sql`CREATE TABLE IF NOT EXISTS ss_migrations (name text PRIMARY KEY, finished_at timestamptz NOT NULL DEFAULT now())`;

const done = await sql`SELECT name FROM ss_migrations WHERE name = 'local-v1'`;
if (done.length) throw new Error('This local catalog has already been migrated. No data was changed.');
const currentSeller = await sql`SELECT email, salt, hash FROM ss_seller WHERE id = 1`;
const currentHash = currentSeller[0] ? scryptSync(newPassword, currentSeller[0].salt, 64) : null;
const currentExpected = currentSeller[0] ? Buffer.from(currentSeller[0].hash, 'hex') : null;
const usesNewPassword = currentHash && currentHash.length === currentExpected.length && timingSafeEqual(currentHash, currentExpected);
if (currentSeller.length && (!source.seller || currentSeller[0].email !== source.seller.email || !usesNewPassword && (currentSeller[0].salt !== source.seller.salt || currentSeller[0].hash !== source.seller.hash))) {
  throw new Error('Neon already has a different seller account. No data was changed.');
}

const uploaded = new Map();
async function migrateImage(url) {
  if (!url.startsWith('/uploads/')) return url;
  if (uploaded.has(url)) return uploaded.get(url);
  const filename = url.slice('/uploads/'.length);
  if (!/^[0-9a-f-]+\.(jpg|png|webp)$/.test(filename)) throw new Error(`Unexpected local image path: ${url}`);
  const file = new URL(`uploads/${filename}`, dataDir);
  if (!existsSync(file)) throw new Error(`Missing local image: ${filename}`);
  const bytes = readFileSync(file);
  const contentType = filename.endsWith('.png') ? 'image/png' : filename.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  const blob = await put(`products/${filename}`, bytes, { access: 'public', contentType, allowOverwrite: true });
  uploaded.set(url, blob.url);
  await sql`INSERT INTO ss_images (url) VALUES (${blob.url}) ON CONFLICT DO NOTHING`;
  return blob.url;
}

const products = [];
for (const product of source.products || []) {
  const images = [];
  for (const image of product.images || []) images.push(await migrateImage(image));
  products.push({ ...product, images });
}

for (let index = 0; index < products.length; index++) {
  const product = products[index];
  await sql`INSERT INTO ss_products (id, data, sort_order) VALUES (${product.id}, ${JSON.stringify(product)}::jsonb, ${index}) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, sort_order = EXCLUDED.sort_order`;
}
if (source.seller && !usesNewPassword) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(newPassword, salt, 64).toString('hex');
  await sql`INSERT INTO ss_seller (id, email, salt, hash) VALUES (1, ${source.seller.email}, ${salt}, ${hash}) ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, salt = EXCLUDED.salt, hash = EXCLUDED.hash`;
}
await sql`INSERT INTO ss_migrations (name) VALUES ('local-v1')`;
await sql`INSERT INTO ss_meta (key) VALUES ('catalog-seeded') ON CONFLICT DO NOTHING`;
console.log(`Migrated ${products.length} products and ${uploaded.size} photos to Neon and Vercel Blob.`);
