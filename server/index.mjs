import { createServer } from 'node:http';
import { randomBytes, randomUUID, scryptSync, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join, resolve } from 'node:path';

const port = Number(process.env.SS_API_PORT || process.env.PORT || 4000);
const dataDir = resolve(process.env.SS_DATA_DIR || join(import.meta.dirname, 'private'));
const uploadsDir = join(dataDir, 'uploads');
mkdirSync(uploadsDir, { recursive: true });
const dataFile = join(dataDir, 'store.json');
const setupFile = join(dataDir, 'setup-key.txt');
const signingFile = join(dataDir, 'signing-key.txt');

function getOrCreateSecret(file) {
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' });
  return readFileSync(file, 'utf8').trim();
}
const setupKey = getOrCreateSecret(setupFile);
const signingKey = getOrCreateSecret(signingFile);
let database = existsSync(dataFile) ? JSON.parse(readFileSync(dataFile, 'utf8')) : { seller: null, products: [] };
const failedAttempts = new Map();

function save() {
  const temporary = dataFile + '.tmp';
  writeFileSync(temporary, JSON.stringify(database, null, 2), { mode: 0o600 });
  renameSync(temporary, dataFile);
}
if (!database.seededCatalog) {
  const starterProducts = JSON.parse(readFileSync(join(import.meta.dirname, 'seed-products.json'), 'utf8'));
  const existingIds = new Set(database.products.map((product) => product.id));
  database.products.push(...starterProducts.filter((product) => !existingIds.has(product.id)));
  database.seededCatalog = true;
  save();
}
if (!database.catalogV2) {
  const additions = JSON.parse(readFileSync(join(import.meta.dirname, 'seed-products.json'), 'utf8'))
    .filter((product) => ['ss-mens-shirt', 'ss-kids-knit', 'ss-womens-layer'].includes(product.id));
  const existingIds = new Set(database.products.map((product) => product.id));
  database.products.push(...additions.filter((product) => !existingIds.has(product.id)));
  database.catalogV2 = true;
  save();
}
if (!database.deliveryPolicyV3) {
  database.products = database.products.map((product) => ({
    ...product,
    deliveryCharge: product.deliveryCharge == null || product.deliveryCharge === 99 ? 30 : product.deliveryCharge,
    deliveryDays: product.deliveryDays ?? 7,
    sizeStep: product.sizeStep ?? 20,
    baseSize: product.baseSize ?? (product.sizes.includes('S') ? 'S' : product.sizes[0]),
  }));
  database.deliveryPolicyV3 = true;
  save();
}
function reply(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end(JSON.stringify(payload));
}
function equalSecret(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
function passwordHash(password, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: scryptSync(password, salt, 64).toString('hex') };
}
function issueToken() {
  const payload = Buffer.from(JSON.stringify({ seller: true, exp: Date.now() + 7 * 86400000 })).toString('base64url');
  const signature = createHmac('sha256', signingKey).update(payload).digest('base64url');
  return payload + '.' + signature;
}
function isSeller(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer /i, '');
  const [payload, signature] = token.split('.');
  if (!database.seller || !payload || !signature) return false;
  const expected = createHmac('sha256', signingKey).update(payload).digest('base64url');
  if (!equalSecret(signature, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.seller === true && typeof data.exp === 'number' && data.exp > Date.now();
  } catch { return false; }
}
async function body(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 8 * 1024 * 1024) throw new Error('Request is too large (8 MB maximum).');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new Error('Invalid JSON.'); }
}
function limited(ip) {
  const now = Date.now();
  const entry = failedAttempts.get(ip);
  if (!entry || now - entry.start > 15 * 60000) return false;
  return entry.count >= 5;
}
function failed(ip) {
  const now = Date.now();
  const entry = failedAttempts.get(ip);
  failedAttempts.set(ip, !entry || now - entry.start > 15 * 60000 ? { start: now, count: 1 } : { ...entry, count: entry.count + 1 });
}
function validProduct(input, existing) {
  const categories = ['Outerwear', 'Hoodies', 'Knitwear', 'Trousers', 'Tees', 'Accessories'];
  const departments = ['Girls', 'Women', 'Men', 'Boys', 'Kids'];
  const deliveryCharge = input?.deliveryCharge ?? 30;
  const deliveryDays = input?.deliveryDays ?? 7;
  const sizeStep = input?.sizeStep ?? 20;
  if (typeof input?.name !== 'string' || input.name.trim().length < 3 || input.name.length > 100) throw new Error('Product name must be 3–100 characters.');
  if (!categories.includes(input.category)) throw new Error('Choose a valid category.');
  if (!departments.includes(input.department)) throw new Error('Choose Girls, Women, Men, Boys, or Kids.');
  if (!Number.isFinite(input.price) || input.price <= 0 || input.price > 1000000) throw new Error('Enter a valid price.');
  if (input.originalPrice != null && (!Number.isFinite(input.originalPrice) || input.originalPrice <= input.price || input.originalPrice > 1000000)) throw new Error('Actual price must be higher than the offer price.');
  if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0 || deliveryCharge > 10000) throw new Error('Enter a delivery charge from ₹0 to ₹10,000.');
  if (!Number.isInteger(deliveryDays) || deliveryDays < 1 || deliveryDays > 30) throw new Error('Enter delivery days from 1 to 30.');
  if (!Number.isFinite(sizeStep) || sizeStep < 0 || sizeStep > 10000) throw new Error('Enter a valid price increase per size.');
  if (input.returnEligible !== undefined && typeof input.returnEligible !== 'boolean') throw new Error('Choose a valid returns option.');
  if (typeof input.description !== 'string' || input.description.trim().length < 10 || input.description.length > 2000) throw new Error('Description must be 10–2000 characters.');
  if (!Array.isArray(input.sizes) || input.sizes.length < 1 || input.sizes.length > 12 || input.sizes.some((v) => typeof v !== 'string' || !v.trim() || v.length > 20)) throw new Error('Add at least one valid size.');
  const sizes = input.sizes.map((v) => v.trim());
  const baseSize = input.baseSize ?? (sizes.includes('S') ? 'S' : sizes[0]);
  if (!sizes.includes(baseSize)) throw new Error('Choose a base size from the size list.');
  if (input.price - sizes.indexOf(baseSize) * sizeStep <= 0) throw new Error('The smallest size needs a price above ₹0.');
  if (!Array.isArray(input.colors) || input.colors.length < 1 || input.colors.length > 8 || input.colors.some((v) => typeof v?.name !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v.hex))) throw new Error('Add at least one valid colour.');
  if (!Array.isArray(input.images) || input.images.length < 1 || input.images.length > 8 || input.images.some((path) => typeof path !== 'string' || !(existing?.images.includes(path) || /^\/uploads\/[0-9a-f-]+\.(jpg|png|webp)$/.test(path) && existsSync(join(dataDir, path.slice(1)))))) throw new Error('Upload at least one product photo.');
  return {
    name: input.name.trim(), subtitle: String(input.subtitle || '').trim().slice(0, 120),
    category: input.category, department: input.department, price: input.price, baseSize, sizeStep,
    originalPrice: input.originalPrice == null ? undefined : input.originalPrice,
    deliveryCharge, deliveryDays,
    returnEligible: input.returnEligible === undefined ? existing?.returnEligible !== false : input.returnEligible, description: input.description.trim(),
    fit: String(input.fit || 'Regular fit').trim().slice(0, 80),
    featured: input.featured === true,
    details: Array.isArray(input.details) ? input.details.filter((v) => typeof v === 'string').slice(0, 12).map((v) => v.trim().slice(0, 120)) : [],
    sizes,
    colors: input.colors.map((v) => ({ name: v.name.trim().slice(0, 40), hex: v.hex })),
    images: input.images,
  };
}
function imageUpload(input) {
  if (typeof input?.base64 !== 'string' || typeof input?.mime !== 'string') throw new Error('Choose a JPEG, PNG, or WebP image.');
  const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const extension = extensions[input.mime];
  if (!extension || !/^[A-Za-z0-9+/]+={0,2}$/.test(input.base64)) throw new Error('Unsupported image.');
  const bytes = Buffer.from(input.base64, 'base64');
  if (bytes.length < 100 || bytes.length > 5 * 1024 * 1024) throw new Error('Image must be under 5 MB.');
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const png = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const webp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!(extension === 'jpg' && jpeg || extension === 'png' && png || extension === 'webp' && webp)) throw new Error('Image content does not match its type.');
  const filename = randomUUID() + '.' + extension;
  writeFileSync(join(uploadsDir, filename), bytes, { flag: 'wx' });
  return '/uploads/' + filename;
}
function validCustomer(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const phone = typeof input?.phone === 'string' ? input.phone.replace(/\D/g, '') : '';
  if (name.length < 2 || name.length > 80 || !/^91[6-9]\d{9}$/.test(phone)) throw new Error('Enter your name and a valid mobile number.');
  return { name, phone };
}
function validOnboardingImages(input) {
  if (!Array.isArray(input?.images) || input.images.length !== 3) throw new Error('Choose exactly three banner slots.');
  for (const url of input.images) {
    if (url === null) continue;
    if (typeof url !== 'string' || !/^\/uploads\/[0-9a-f-]+\.(jpg|png|webp)$/.test(url) || !existsSync(join(dataDir, url.slice(1)))) {
      throw new Error('Upload banner images through Seller Studio.');
    }
  }
  return input.images;
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return reply(res, 204, {});
  const path = new URL(req.url, 'http://localhost').pathname;
  const ip = req.socket.remoteAddress || 'unknown';
  try {
    if (req.method === 'GET' && path === '/health') return reply(res, 200, { ok: true });
    if (req.method === 'GET' && path === '/products') return reply(res, 200, { products: database.products });
    if (req.method === 'POST' && path === '/customer/check-in') {
      const customer = validCustomer(await body(req));
      database.customerCheckIns = [{ ...customer, id: randomUUID(), at: new Date().toISOString() }, ...(database.customerCheckIns || [])].slice(0, 100);
      save();
      return reply(res, 201, { ok: true });
    }
    if (req.method === 'GET' && path === '/onboarding-images') return reply(res, 200, { images: database.onboardingImages || [null, null, null] });
    if (req.method === 'GET' && path === '/seller/status') return reply(res, 200, { claimed: !!database.seller });
    if (req.method === 'GET' && path === '/seller/me') return isSeller(req) ? reply(res, 200, { email: database.seller.email }) : reply(res, 401, { error: 'Sign in required.' });
    if (req.method === 'GET' && /^\/uploads\/[0-9a-f-]+\.(jpg|png|webp)$/.test(path)) {
      const filename = path.slice('/uploads/'.length);
      const file = join(uploadsDir, filename);
      if (!existsSync(file)) return reply(res, 404, { error: 'Image not found.' });
      res.writeHead(200, { 'Content-Type': filename.endsWith('.png') ? 'image/png' : filename.endsWith('.webp') ? 'image/webp' : 'image/jpeg', 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*' });
      return res.end(readFileSync(file));
    }
    if (req.method === 'POST' && path === '/seller/register') {
      if (database.seller) return reply(res, 409, { error: 'The seller account has already been created.' });
      if (limited(ip)) return reply(res, 429, { error: 'Too many attempts. Try again later.' });
      const input = await body(req);
      if (typeof input?.setupKey !== 'string' || !equalSecret(input.setupKey, setupKey)) { failed(ip); return reply(res, 403, { error: 'Invalid setup key.' }); }
      const email = String(input.email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || typeof input.password !== 'string' || input.password.length < 12 || input.password.length > 200) return reply(res, 400, { error: 'Use a valid email and a password of at least 12 characters.' });
      database.seller = { email, ...passwordHash(input.password) };
      save();
      return reply(res, 201, { token: issueToken(), email });
    }
    if (req.method === 'POST' && path === '/seller/login') {
      if (limited(ip)) return reply(res, 429, { error: 'Too many attempts. Try again later.' });
      const input = await body(req);
      const email = String(input?.email || '').trim().toLowerCase();
      const candidate = typeof input?.password === 'string' ? input.password : '';
      const hash = database.seller ? passwordHash(candidate, database.seller.salt).hash : '';
      if (!database.seller || email !== database.seller.email || !equalSecret(hash, database.seller.hash)) { failed(ip); return reply(res, 401, { error: 'Incorrect email or password.' }); }
      failedAttempts.delete(ip);
      return reply(res, 200, { token: issueToken(), email });
    }
    if (path.startsWith('/seller/')) {
      if (!isSeller(req)) return reply(res, 401, { error: 'Seller sign-in required.' });
      if (req.method === 'GET' && path === '/seller/customer-check-ins') return reply(res, 200, { customers: (database.customerCheckIns || []).slice(0, 20) });
      if (req.method === 'PUT' && path === '/seller/onboarding-images') {
        const images = validOnboardingImages(await body(req));
        database.onboardingImages = images;
        save();
        return reply(res, 200, { images });
      }
      if (req.method === 'POST' && path === '/seller/images') {
        const url = imageUpload(await body(req));
        return reply(res, 201, { url });
      }
      if (req.method === 'POST' && path === '/seller/products') {
        const product = { ...validProduct(await body(req)), id: randomUUID(), rating: 0, reviewCount: 0, createdAt: new Date().toISOString() };
        database.products.unshift(product);
        save();
        return reply(res, 201, { product });
      }
      const match = path.match(/^\/seller\/products\/([A-Za-z0-9-]+)$/);
      if (match && (req.method === 'PUT' || req.method === 'DELETE')) {
        const index = database.products.findIndex((item) => item.id === match[1]);
        if (index < 0) return reply(res, 404, { error: 'Product not found.' });
        if (req.method === 'DELETE') {
          database.products.splice(index, 1);
          save();
          return reply(res, 200, { ok: true });
        }
        database.products[index] = { ...database.products[index], ...validProduct(await body(req), database.products[index]) };
        save();
        return reply(res, 200, { product: database.products[index] });
      }
    }
    return reply(res, 404, { error: 'Not found.' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error.';
    return reply(res, message.includes('too large') ? 413 : 400, { error: message });
  }
});
server.listen(port, '0.0.0.0', () => {
  console.log(`SS Clothing API listening on port ${port}`);
  if (!database.seller) console.log(`Seller setup key: ${setupFile}`);
});
