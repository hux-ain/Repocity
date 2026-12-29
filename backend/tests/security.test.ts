import './helpers/env';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { client, startTestApp, type TestApp } from './helpers/testApp';

let app: TestApp;
before(async () => {
  app = await startTestApp();
});
after(() => app.close());

describe('Security basics', () => {
  it('sends security headers (helmet)', async () => {
    const res = await client(app.baseUrl).get('/api/health');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(res.headers.get('content-security-policy'));
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  it('rejects bad repo names before calling GitHub', async () => {
    for (const path of ['/api/repos/..%2F..%2Fetc/passwd', '/api/repos/a b/c', '/api/repos/owner/' + 'x'.repeat(200)]) {
      const res = await client(app.baseUrl).get(path);
      assert.ok(res.status === 400 || res.status === 404, `${path} -> ${res.status}`);
    }
  });

  it('unknown routes return a JSON 404', async () => {
    const res = await client(app.baseUrl).get('/api/nope');
    assert.equal(res.status, 404);
    assert.equal((await res.json()).success, false);
  });

  it('errors do not leak stack traces', async () => {
    const res = await client(app.baseUrl).get('/api/repos/missing/repo');
    const text = await res.text();
    assert.ok(!text.includes('at ') || !text.includes('.ts:'), 'no stack trace in response');
  });

  it('logout from another website is blocked (CSRF)', async () => {
    const res = await client(app.baseUrl, 'rc_session=x').send('POST', '/api/auth/logout', undefined, {
      origin: 'https://evil.com',
    });
    assert.equal(res.status, 403);
  });

  it('CORS allows only the frontend', async () => {
    const good = await client(app.baseUrl).get('/api/health', { origin: 'http://localhost:3000' });
    const evil = await client(app.baseUrl).get('/api/health', { origin: 'https://evil.com' });
    assert.equal(good.headers.get('access-control-allow-origin'), 'http://localhost:3000');
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
  });
});
