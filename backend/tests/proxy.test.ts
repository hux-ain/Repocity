import './helpers/env';
import { TEST_PROXY_SECRET } from './helpers/proxySecret';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { client, startTestApp, type TestApp } from './helpers/testApp';

let app: TestApp;
before(async () => {
  app = await startTestApp();
});
after(() => app.close());

// Frontend (Next.js) jaisi request: chabi + asli user IP
const viaFrontend = (ip: string) => ({ 'x-repocity-proxy-key': TEST_PROXY_SECRET, 'x-repocity-client-ip': ip });

describe('Production: frontend proxy secret', () => {
  it('blocks requests that come straight to the backend', async () => {
    assert.equal((await client(app.baseUrl).get('/api/auth/me')).status, 403);
    assert.equal((await client(app.baseUrl).get('/api/repos/one/app')).status, 403);
  });

  it('blocks a wrong key', async () => {
    const res = await client(app.baseUrl).get('/api/auth/me', { 'x-repocity-proxy-key': 'wrong', 'x-repocity-client-ip': '1.1.1.1' });
    assert.equal(res.status, 403);
  });

  it('health check still works for the hosting platform', async () => {
    assert.equal((await client(app.baseUrl).get('/api/health')).status, 200);
  });

  it('each real visitor gets their own guest limit', async () => {
    const a = client(app.baseUrl);
    for (const repo of ['one/app', 'two/app']) {
      assert.equal((await a.get(`/api/repos/${repo}`, viaFrontend('203.0.113.10'))).status, 200);
    }
    assert.equal((await a.get('/api/repos/three/app', viaFrontend('203.0.113.10'))).status, 403, 'visitor A is at the limit');
    assert.equal((await a.get('/api/repos/three/app', viaFrontend('198.51.100.20'))).status, 200, 'visitor B is not affected');
  });

  it('a fake IP header without the key changes nothing', async () => {
    const res = await client(app.baseUrl).get('/api/repos/four/app', { 'x-repocity-client-ip': '9.9.9.9' });
    assert.equal(res.status, 403);
  });
});
