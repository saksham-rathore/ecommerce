import { createHash, createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { del, put } from '@vercel/blob';

const seedProducts = JSON.parse(readFileSync(new URL('../server/seed-products.json', import.meta.url), 'utf8'));
let client;
let initialized;

function database() {
  if (!process.env.DATABASE_URL) throw httpError(503, 'Store database is not connected.');
  return client ||= neon(process.env.DATABASE_URL);
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

async function ready() {
  if (!initialized) initialized = (async () => {
    const sql = database();
    await sql`CREATE TABLE IF NOT EXISTS ss_seller (id integer PRIMARY KEY CHECK (id = 1), email text NOT NULL, salt text NOT NULL, hash text NOT NULL)`;
    await sql`CREATE TABLE IF NOT EXISTS ss_products (id text PRIMARY KEY, data jsonb NOT NULL, sort_order bigint NOT NULL)`;
    await sql`CREATE TABLE IF NOT EXISTS ss_images (url text PRIMARY KEY)`;
    await sql`CREATE TABLE IF NOT EXISTS ss_onboarding_images (id integer PRIMARY KEY CHECK (id = 1), images jsonb NOT NULL)`;
    await sql`CREATE TABLE IF NOT EXISTS ss_customer_check_ins (id text PRIMARY KEY, name text NOT NULL, phone text NOT NULL, at timestamptz NOT NULL DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS ss_meta (key text PRIMARY KEY)`;
    await sql`CREATE TABLE IF NOT EXISTS ss_auth_attempts (ip_hash text PRIMARY KEY, attempts integer NOT NULL, window_start timestamptz NOT NULL)`;
    await sql.transaction([
      sql`INSERT INTO ss_products (id, data, sort_order)
          SELECT item->>'id', item, (ordinal - 1)::bigint
          FROM jsonb_array_elements(${JSON.stringify(seedProducts)}::jsonb) WITH ORDINALITY AS catalog(item, ordinal)
          WHERE NOT EXISTS (SELECT 1 FROM ss_meta WHERE key = 'catalog-seeded')
          ON CONFLICT (id) DO NOTHING`,
      sql`INSERT INTO ss_meta (key) VALUES ('catalog-seeded') ON CONFLICT DO NOTHING`,
    ]);
  })().catch((error) => { initialized = undefined; throw error; });
  await initialized;
}

function json(status, value) {
  return new Response(status === 204 ? null : JSON.stringify(value), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  } });
}

function equalSecret(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function passwordHash(password, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: scryptSync(password, salt, 64).toString('hex') };
}

function signingKey() {
  if (!process.env.SS_SIGNING_KEY || process.env.SS_SIGNING_KEY.length < 32) throw httpError(503, 'Seller sign-in is not configured.');
  return process.env.SS_SIGNING_KEY;
}

function issueToken() {
  const payload = Buffer.from(JSON.stringify({ seller: true, exp: Date.now() + 7 * 86400000 })).toString('base64url');
  return payload + '.' + createHmac('sha256', signingKey()).update(payload).digest('base64url');
}

async function isSeller(request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /i, '');
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = createHmac('sha256', signingKey()).update(payload).digest('base64url');
  if (!equalSecret(signature, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.seller !== true || typeof data.exp !== 'number' || data.exp <= Date.now()) return false;
    const rows = await database()`SELECT id FROM ss_seller WHERE id = 1`;
    return rows.length === 1;
  } catch { return false; }
}

async function inputJson(request) {
  const text = await request.text();
  if (Buffer.byteLength(text) > 8 * 1024 * 1024) throw httpError(413, 'Request is too large (8 MB maximum).');
  try { return JSON.parse(text); } catch { throw httpError(400, 'Invalid JSON.'); }
}

function ipHash(request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  return createHash('sha256').update(ip + signingKey()).digest('hex');
}

async function limited(request) {
  const rows = await database()`SELECT attempts FROM ss_auth_attempts WHERE ip_hash = ${ipHash(request)} AND window_start > now() - interval '15 minutes'`;
  return (rows[0]?.attempts || 0) >= 5;
}

async function failed(request) {
  const key = ipHash(request);
  await database()`INSERT INTO ss_auth_attempts (ip_hash, attempts, window_start) VALUES (${key}, 1, now()) ON CONFLICT (ip_hash) DO UPDATE SET attempts = CASE WHEN ss_auth_attempts.window_start < now() - interval '15 minutes' THEN 1 ELSE ss_auth_attempts.attempts + 1 END, window_start = CASE WHEN ss_auth_attempts.window_start < now() - interval '15 minutes' THEN now() ELSE ss_auth_attempts.window_start END`;
}

async function validProduct(input, existing) {
  const categories = ['Outerwear', 'Hoodies', 'Knitwear', 'Trousers', 'Tees', 'Accessories'];
  const departments = ['Girls', 'Women', 'Men', 'Boys', 'Kids'];
  const deliveryCharge = input?.deliveryCharge ?? 30;
  const deliveryDays = input?.deliveryDays ?? 7;
  const sizeStep = input?.sizeStep ?? 20;
  if (typeof input?.name !== 'string' || input.name.trim().length < 3 || input.name.length > 100) throw httpError(400, 'Product name must be 3–100 characters.');
  if (!categories.includes(input.category)) throw httpError(400, 'Choose a valid category.');
  if (!departments.includes(input.department)) throw httpError(400, 'Choose Girls, Women, Men, Boys, or Kids.');
  if (!Number.isFinite(input.price) || input.price <= 0 || input.price > 1000000) throw httpError(400, 'Enter a valid price.');
  if (input.originalPrice != null && (!Number.isFinite(input.originalPrice) || input.originalPrice <= input.price || input.originalPrice > 1000000)) throw httpError(400, 'Actual price must be higher than the offer price.');
  if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0 || deliveryCharge > 10000) throw httpError(400, 'Enter a delivery charge from ₹0 to ₹10,000.');
  if (!Number.isInteger(deliveryDays) || deliveryDays < 1 || deliveryDays > 30) throw httpError(400, 'Enter delivery days from 1 to 30.');
  if (!Number.isFinite(sizeStep) || sizeStep < 0 || sizeStep > 10000) throw httpError(400, 'Enter a valid price increase per size.');
  if (input.returnEligible !== undefined && typeof input.returnEligible !== 'boolean') throw httpError(400, 'Choose a valid returns option.');
  if (typeof input.description !== 'string' || input.description.trim().length < 10 || input.description.length > 2000) throw httpError(400, 'Description must be 10–2000 characters.');
  if (!Array.isArray(input.sizes) || input.sizes.length < 1 || input.sizes.length > 12 || input.sizes.some((v) => typeof v !== 'string' || !v.trim() || v.length > 20)) throw httpError(400, 'Add at least one valid size.');
  const sizes = input.sizes.map((v) => v.trim());
  const baseSize = input.baseSize ?? (sizes.includes('S') ? 'S' : sizes[0]);
  if (!sizes.includes(baseSize)) throw httpError(400, 'Choose a base size from the size list.');
  if (input.price - sizes.indexOf(baseSize) * sizeStep <= 0) throw httpError(400, 'The smallest size needs a price above ₹0.');
  if (!Array.isArray(input.colors) || input.colors.length < 1 || input.colors.length > 8 || input.colors.some((v) => typeof v?.name !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v.hex))) throw httpError(400, 'Add at least one valid colour.');
  if (!Array.isArray(input.images) || input.images.length < 1 || input.images.length > 8) throw httpError(400, 'Upload at least one product photo.');
  for (const url of input.images) {
    if (typeof url !== 'string') throw httpError(400, 'Upload at least one product photo.');
    if (existing?.images.includes(url)) continue;
    const rows = await database()`SELECT url FROM ss_images WHERE url = ${url}`;
    if (!rows.length) throw httpError(400, 'Upload product photos through Seller studio.');
  }
  return {
    name: input.name.trim(), subtitle: String(input.subtitle || '').trim().slice(0, 120),
    category: input.category, department: input.department, price: input.price, baseSize, sizeStep,
    originalPrice: input.originalPrice == null ? undefined : input.originalPrice,
    deliveryCharge, deliveryDays,
    returnEligible: input.returnEligible === undefined ? existing?.returnEligible !== false : input.returnEligible,
    description: input.description.trim(), fit: String(input.fit || 'Regular fit').trim().slice(0, 80),
    featured: input.featured === true,
    details: Array.isArray(input.details) ? input.details.filter((v) => typeof v === 'string').slice(0, 12).map((v) => v.trim().slice(0, 120)) : [],
    sizes, colors: input.colors.map((v) => ({ name: v.name.trim().slice(0, 40), hex: v.hex })), images: input.images,
  };
}

async function imageUpload(input) {
  if (typeof input?.base64 !== 'string' || typeof input?.mime !== 'string') throw httpError(400, 'Choose a JPEG, PNG, or WebP image.');
  const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const extension = extensions[input.mime];
  if (!extension || !/^[A-Za-z0-9+/]+={0,2}$/.test(input.base64)) throw httpError(400, 'Unsupported image.');
  const bytes = Buffer.from(input.base64, 'base64');
  if (bytes.length < 100 || bytes.length > 3 * 1024 * 1024) throw httpError(400, 'Image must be under 3 MB.');
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const png = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const webp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!(extension === 'jpg' && jpeg || extension === 'png' && png || extension === 'webp' && webp)) throw httpError(400, 'Image content does not match its type.');
  const blob = await put(`products/${randomUUID()}.${extension}`, bytes, { access: 'public', contentType: input.mime });
  try { await database()`INSERT INTO ss_images (url) VALUES (${blob.url}) ON CONFLICT DO NOTHING`; }
  catch (error) { await del(blob.url).catch(() => {}); throw error; }
  return blob.url;
}

function validCustomer(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const phone = typeof input?.phone === 'string' ? input.phone.replace(/\D/g, '') : '';
  if (name.length < 2 || name.length > 80 || !/^91[6-9]\d{9}$/.test(phone)) throw httpError(400, 'Enter your name and a valid mobile number.');
  return { name, phone };
}

async function handle(request) {
  if (request.method === 'OPTIONS') return json(204, {});
  await ready();
  const requestUrl = new URL(request.url);
  const route = requestUrl.searchParams.get('route');
  const path = route ? '/' + route.replace(/^\/+/, '') : requestUrl.pathname.replace(/^\/api(?=\/|$)/, '') || '/';
  const sql = database();
  if (request.method === 'GET' && path === '/health') return json(200, { ok: true });
  if (request.method === 'GET' && path === '/products') {
    const rows = await sql`SELECT data FROM ss_products ORDER BY sort_order ASC`;
    return json(200, { products: rows.map((row) => row.data) });
  }
  if (request.method === 'POST' && path === '/customer/check-in') {
    const { name, phone } = validCustomer(await inputJson(request));
    await sql`INSERT INTO ss_customer_check_ins (id, name, phone) VALUES (${randomUUID()}, ${name}, ${phone})`;
    await sql`DELETE FROM ss_customer_check_ins WHERE id IN (SELECT id FROM ss_customer_check_ins ORDER BY at DESC OFFSET 100)`;
    return json(201, { ok: true });
  }
  if (request.method === 'GET' && path === '/onboarding-images') {
    const rows = await sql`SELECT images FROM ss_onboarding_images WHERE id = 1`;
    return json(200, { images: rows[0]?.images || [null, null, null] });
  }
  if (request.method === 'GET' && path === '/seller/status') {
    const rows = await sql`SELECT id FROM ss_seller WHERE id = 1`;
    return json(200, { claimed: rows.length > 0 });
  }
  if (request.method === 'GET' && path === '/seller/me') {
    if (!await isSeller(request)) return json(401, { error: 'Sign in required.' });
    const rows = await sql`SELECT email FROM ss_seller WHERE id = 1`;
    return json(200, { email: rows[0].email });
  }
  if (request.method === 'POST' && path === '/seller/register') {
    if (await limited(request)) return json(429, { error: 'Too many attempts. Try again later.' });
    const input = await inputJson(request);
    if (!process.env.SS_SETUP_KEY || typeof input?.setupKey !== 'string' || !equalSecret(input.setupKey, process.env.SS_SETUP_KEY)) {
      await failed(request);
      return json(403, { error: 'Invalid setup key.' });
    }
    const email = String(input.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || typeof input.password !== 'string' || input.password.length < 12 || input.password.length > 200) return json(400, { error: 'Use a valid email and a password of at least 12 characters.' });
    const credentials = passwordHash(input.password);
    const rows = await sql`INSERT INTO ss_seller (id, email, salt, hash) VALUES (1, ${email}, ${credentials.salt}, ${credentials.hash}) ON CONFLICT (id) DO NOTHING RETURNING email`;
    if (!rows.length) return json(409, { error: 'The seller account has already been created.' });
    return json(201, { token: issueToken(), email });
  }
  if (request.method === 'POST' && path === '/seller/login') {
    if (await limited(request)) return json(429, { error: 'Too many attempts. Try again later.' });
    const input = await inputJson(request);
    const email = String(input?.email || '').trim().toLowerCase();
    const rows = await sql`SELECT email, salt, hash FROM ss_seller WHERE id = 1`;
    const seller = rows[0];
    const candidate = typeof input?.password === 'string' ? input.password : '';
    const hash = seller ? passwordHash(candidate, seller.salt).hash : '';
    if (!seller || email !== seller.email || !equalSecret(hash, seller.hash)) {
      await failed(request);
      return json(401, { error: 'Incorrect email or password.' });
    }
    await sql`DELETE FROM ss_auth_attempts WHERE ip_hash = ${ipHash(request)}`;
    return json(200, { token: issueToken(), email });
  }
  if (path.startsWith('/seller/')) {
    if (!await isSeller(request)) return json(401, { error: 'Seller sign-in required.' });
    if (request.method === 'GET' && path === '/seller/customer-check-ins') {
      const rows = await sql`SELECT id, name, phone, at FROM ss_customer_check_ins ORDER BY at DESC LIMIT 20`;
      return json(200, { customers: rows });
    }
    if (request.method === 'PUT' && path === '/seller/onboarding-images') {
      const images = (await inputJson(request))?.images;
      if (!Array.isArray(images) || images.length !== 3) throw httpError(400, 'Choose exactly three banner slots.');
      for (const url of images) {
        if (url === null) continue;
        if (typeof url !== 'string' || !(await sql`SELECT url FROM ss_images WHERE url = ${url}`).length) {
          throw httpError(400, 'Upload banner images through Seller Studio.');
        }
      }
      await sql`INSERT INTO ss_onboarding_images (id, images) VALUES (1, ${JSON.stringify(images)}::jsonb) ON CONFLICT (id) DO UPDATE SET images = EXCLUDED.images`;
      return json(200, { images });
    }
    if (request.method === 'POST' && path === '/seller/password') {
      const input = await inputJson(request);
      if (typeof input?.currentPassword !== 'string' || typeof input?.newPassword !== 'string' || input.newPassword.length < 12 || input.newPassword.length > 200) {
        return json(400, { error: 'Use a new password of 12 to 200 characters.' });
      }
      const rows = await sql`SELECT salt, hash FROM ss_seller WHERE id = 1`;
      if (!rows.length || !equalSecret(passwordHash(input.currentPassword, rows[0].salt).hash, rows[0].hash)) {
        return json(403, { error: 'Current password is incorrect.' });
      }
      const credentials = passwordHash(input.newPassword);
      await sql`UPDATE ss_seller SET salt = ${credentials.salt}, hash = ${credentials.hash} WHERE id = 1`;
      return json(200, { ok: true });
    }
    if (request.method === 'POST' && path === '/seller/images') return json(201, { url: await imageUpload(await inputJson(request)) });
    if (request.method === 'POST' && path === '/seller/products') {
      const product = { ...await validProduct(await inputJson(request)), id: randomUUID(), rating: 0, reviewCount: 0, createdAt: new Date().toISOString() };
      await sql`INSERT INTO ss_products (id, data, sort_order) VALUES (${product.id}, ${JSON.stringify(product)}::jsonb, ${-Date.now()})`;
      return json(201, { product });
    }
    const match = path.match(/^\/seller\/products\/([A-Za-z0-9-]+)$/);
    if (match && (request.method === 'PUT' || request.method === 'DELETE')) {
      const id = match[1];
      if (request.method === 'DELETE') {
        const rows = await sql`DELETE FROM ss_products WHERE id = ${id} RETURNING id`;
        return rows.length ? json(200, { ok: true }) : json(404, { error: 'Product not found.' });
      }
      const rows = await sql`SELECT data FROM ss_products WHERE id = ${id}`;
      if (!rows.length) return json(404, { error: 'Product not found.' });
      const product = { ...rows[0].data, ...await validProduct(await inputJson(request), rows[0].data) };
      await sql`UPDATE ss_products SET data = ${JSON.stringify(product)}::jsonb WHERE id = ${id}`;
      return json(200, { product });
    }
  }
  return json(404, { error: 'Not found.' });
}

export default {
  async fetch(request) {
    try { return await handle(request); }
    catch (error) {
      if (error.status) return json(error.status, { error: error.message });
      console.error('Store API error', error);
      return json(500, { error: 'The store is temporarily unavailable. Try again shortly.' });
    }
  },
};
