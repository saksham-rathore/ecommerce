import { spawn } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

function freePort() {
  return new Promise((resolvePort) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolvePort(port));
    });
  });
}

test('only one seller can claim the account and only that seller can manage products', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'ss-api-test-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server/index.mjs'], {
    cwd: resolve(import.meta.dirname, '..'),
    env: { ...process.env, SS_DATA_DIR: dataDir, SS_API_PORT: String(port) },
    stdio: 'ignore',
  });
  const call = async (path, method = 'GET', data, token) => {
    const result = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    return { status: result.status, data: await result.json() };
  };
  try {
    let ready = false;
    for (let attempt = 0; attempt < 50; attempt++) {
      try { ready = (await call('/health')).status === 200; if (ready) break; } catch {}
      await new Promise((done) => setTimeout(done, 100));
    }
    assert.equal(ready, true, 'API started');
    assert.deepEqual((await call('/seller/status')).data, { claimed: false });
    assert.equal((await call('/seller/customer-check-ins')).status, 401);
    assert.equal((await call('/customer/check-in', 'POST', { name: 'A', phone: '123' })).status, 400);
    assert.equal((await call('/customer/check-in', 'POST', { name: 'Asha Patel', phone: '919876543210' })).status, 201);
    assert.deepEqual((await call('/onboarding-images')).data.images, [null, null, null]);
    assert.equal((await call('/seller/onboarding-images', 'PUT', { images: [null, null, null] })).status, 401);
    const starterProducts = (await call('/products')).data.products;
    assert.equal(starterProducts.length, 11);
    assert.deepEqual(['Girls', 'Kids', 'Men', 'Women'].every((department) => starterProducts.some((product) => product.department === department)), true);
    assert.equal((await call('/seller/products', 'POST', {})).status, 401);
    assert.equal((await call('/seller/register', 'POST', { email: 'owner@example.com', password: 'long-secret-password', setupKey: 'wrong' })).status, 403);
    const setupKey = readFileSync(join(dataDir, 'setup-key.txt'), 'utf8').trim();
    const registration = await call('/seller/register', 'POST', { email: 'owner@example.com', password: 'long-secret-password', setupKey });
    assert.equal(registration.status, 201);
    const token = registration.data.token;
    const customers = await call('/seller/customer-check-ins', 'GET', undefined, token);
    assert.equal(customers.status, 200);
    assert.equal(customers.data.customers[0].name, 'Asha Patel');
    assert.equal(customers.data.customers[0].phone, '919876543210');
    const starter = starterProducts[0];
    const starterEdit = await call(`/seller/products/${starter.id}`, 'PUT', { ...starter, price: starter.price + 10, deliveryCharge: 25, returnEligible: false }, token);
    assert.equal(starterEdit.status, 200, JSON.stringify(starterEdit.data));
    assert.equal(starterEdit.data.product.deliveryCharge, 25);
    assert.equal(starterEdit.data.product.returnEligible, false);
    assert.equal((await call('/seller/register', 'POST', { email: 'second@example.com', password: 'long-secret-password', setupKey })).status, 409);
    assert.equal((await call('/seller/login', 'POST', { email: 'owner@example.com', password: 'wrong' })).status, 401);
    assert.equal((await call('/seller/login', 'POST', { email: 'owner@example.com', password: 'long-secret-password' })).status, 200);
    const image = Buffer.alloc(120);
    Buffer.from('89504e470d0a1a0a', 'hex').copy(image);
    const upload = await call('/seller/images', 'POST', { mime: 'image/png', base64: image.toString('base64') }, token);
    assert.equal(upload.status, 201);
    assert.equal((await call('/seller/onboarding-images', 'PUT', { images: ['https://example.com/banner.png', null, null] }, token)).status, 400);
    const banners = [upload.data.url, null, null];
    assert.equal((await call('/seller/onboarding-images', 'PUT', { images: banners }, token)).status, 200);
    assert.deepEqual((await call('/onboarding-images')).data.images, banners);
    assert.deepEqual(JSON.parse(readFileSync(join(dataDir, 'store.json'), 'utf8')).onboardingImages, banners);
    const product = {
      name: 'Cotton Day Dress', subtitle: 'An easy favourite', category: 'Tees', department: 'Girls', price: 490, deliveryCharge: 49, returnEligible: true,
      description: 'A soft cotton piece for warm days.', fit: 'Relaxed fit',
      details: ['Cotton'], sizes: ['S', 'M'], colors: [{ name: 'Ivory', hex: '#F2E8D9' }, { name: 'Ink', hex: '#26272B' }],
      images: [upload.data.url],
    };
    const created = await call('/seller/products', 'POST', product, token);
    assert.equal(created.status, 201);
    assert.equal(created.data.product.returnEligible, true);
    assert.equal(created.data.product.baseSize, 'S');
    assert.equal(created.data.product.sizeStep, 20);
    assert.equal(created.data.product.deliveryDays, 7);
    assert.equal(created.data.product.colors.length, 2);
    assert.equal((await call('/products')).data.products.length, 12);
    const edited = await call(`/seller/products/${created.data.product.id}`, 'PUT', { ...product, price: 550, sizeStep: 30, deliveryDays: 9, deliveryCharge: 0, returnEligible: false }, token);
    assert.equal(edited.data.product.price, 550);
    assert.equal(edited.data.product.deliveryCharge, 0);
    assert.equal(edited.data.product.sizeStep, 30);
    assert.equal(edited.data.product.deliveryDays, 9);
    assert.equal(edited.data.product.returnEligible, false);
    assert.equal((await call('/products')).data.products[0].returnEligible, false);
    const raised = await call(`/seller/products/${created.data.product.id}`, 'PUT', { ...product, price: 590, deliveryCharge: 79, returnEligible: true }, token);
    assert.equal(raised.data.product.price, 590);
    assert.equal(raised.data.product.deliveryCharge, 79);
    assert.equal(raised.data.product.returnEligible, true);
    assert.equal((await call(`/seller/products/${created.data.product.id}`, 'DELETE', undefined, token)).status, 200);
    assert.equal((await call('/products')).data.products.length, 11);
    assert.equal((await call(`/seller/products/${starter.id}`, 'DELETE', undefined, token)).status, 200);
    assert.equal((await call('/products')).data.products.length, 10);
  } finally {
    child.kill();
    await new Promise((done) => child.once('exit', done));
    const safeRoot = resolve(tmpdir()) + sep;
    if (resolve(dataDir).startsWith(safeRoot) && dataDir.includes('ss-api-test-')) rmSync(dataDir, { recursive: true, force: true });
  }
});
