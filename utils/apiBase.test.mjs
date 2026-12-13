import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveApiBase } from './apiBase.ts';

test('mobile web uses the storefront hostname to reach the shared API', () => {
  assert.equal(resolveApiBase({ platform: 'web', browserHostname: '172.27.41.246', metroHost: 'localhost:8083' }), 'http://172.27.41.246:4000');
  assert.equal(resolveApiBase({ platform: 'web', browserHostname: 'localhost' }), 'http://localhost:4000');
});

test('an explicit API URL takes precedence for deployed websites', () => {
  assert.equal(resolveApiBase({ platform: 'web', browserHostname: 'shop.example', configured: 'https://api.example.com/' }), 'https://api.example.com');
});

test('hosted web uses its own HTTPS API', () => {
  assert.equal(resolveApiBase({ platform: 'web', browserHostname: 'shop.example', browserOrigin: 'https://shop.example' }), 'https://shop.example/api');
  assert.equal(resolveApiBase({ platform: 'web', browserHostname: 'shop.example', browserOrigin: 'https://shop.example', configured: 'http://localhost:4000' }), 'https://shop.example/api');
});

test('Expo Go still uses the Metro host on native devices', () => {
  assert.equal(resolveApiBase({ platform: 'android', metroHost: '172.27.41.246:8081' }), 'http://172.27.41.246:4000');
});
