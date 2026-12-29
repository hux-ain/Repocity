import './helpers/env';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { client, cookieValue, db, loginAs, network, startTestApp, type TestApp } from './helpers/testApp';

let app: TestApp;
before(async () => {
  app = await startTestApp();
});
after(() => app.close());

describe('Login with GitHub', () => {
  it('guest /me has no user and shows the guest limits', async () => {
    const body = await (await client(app.baseUrl).get('/api/auth/me')).json();
    assert.equal(body.data.user, null);
    assert.equal(body.data.loginEnabled, true);
    assert.equal(body.data.guestQuestionLimit, 3);
    assert.equal(body.data.guestRepoLimit, 2);
  });

  it('sends the user to GitHub with a state and no scope', async () => {
    const res = await client(app.baseUrl).get('/api/auth/github?returnTo=/city/a/b');
    const location = new URL(res.headers.get('location')!);
    assert.equal(res.status, 302);
    assert.equal(location.origin + location.pathname, 'https://github.com/login/oauth/authorize');
    assert.equal(location.searchParams.has('scope'), false, 'no extra permissions asked');
    assert.ok(location.searchParams.get('state')!.length > 20);
    const stateCookie = res.headers.getSetCookie().find((c) => c.startsWith('rc_oauth_state='))!;
    assert.match(stateCookie, /HttpOnly/i);
    assert.match(stateCookie, /SameSite=Lax/i);
  });

  it('blocks open redirects in returnTo', async () => {
    for (const evil of ['//evil.com', 'https://evil.com', '/\\evil.com']) {
      const res = await client(app.baseUrl).get(`/api/auth/github?returnTo=${encodeURIComponent(evil)}`);
      assert.equal(cookieValue(res, 'rc_oauth_return'), 'rc_oauth_return=%2F', evil);
    }
  });

  it('rejects a callback whose state does not match (CSRF)', async () => {
    const guest = client(app.baseUrl);
    const start = await guest.get('/api/auth/github');
    const cookies = `${cookieValue(start, 'rc_oauth_state')}; ${cookieValue(start, 'rc_oauth_return')}`;
    const res = await guest.get('/api/auth/github/callback?code=good-code&state=WRONG', { cookie: cookies });
    assert.equal(res.headers.get('location'), 'http://localhost:3000/login?login=failed');
    assert.equal(cookieValue(res, 'rc_session'), null);
  });

  it('rejects a callback with no state cookie', async () => {
    const res = await client(app.baseUrl).get('/api/auth/github/callback?code=good-code&state=abc');
    assert.equal(res.headers.get('location'), 'http://localhost:3000/login?login=failed');
  });

  it('logs in, saves only a hash of the session and never the GitHub token', async () => {
    network.calls.length = 0;
    const session = await loginAs(app.baseUrl, { id: 101, login: 'hux-ain', name: 'Hussain' });

    const me = await (await client(app.baseUrl, session).get('/api/auth/me')).json();
    assert.equal(me.data.user.username, 'hux-ain');
    assert.equal(me.data.guestQuestionsLeft, null, 'logged-in users have no guest limit');

    const rawToken = decodeURIComponent(session.split('=')[1]);
    const sessions = (await db.query<{ token_hash: string }>('SELECT token_hash FROM sessions')).rows;
    assert.ok(sessions.every((s) => s.token_hash !== rawToken && s.token_hash.length === 64));

    const everything = JSON.stringify([
      (await db.query('SELECT * FROM users')).rows,
      (await db.query('SELECT * FROM sessions')).rows,
    ]);
    assert.ok(!everything.includes('gho_FAKE_TOKEN'), 'GitHub token must never be stored');
    assert.ok(
      network.calls.some((c) => c.method === 'DELETE' && c.url.includes('/applications/Iv1.testclient/token')),
      'GitHub token is revoked right after login'
    );
  });

  it('logout deletes the session so the old cookie stops working', async () => {
    const session = await loginAs(app.baseUrl, { id: 102, login: 'logout-user' });
    const res = await client(app.baseUrl, session).send('POST', '/api/auth/logout');
    assert.equal(res.status, 200);
    const me = await (await client(app.baseUrl, session).get('/api/auth/me')).json();
    assert.equal(me.data.user, null);
  });

  it('expired sessions are rejected', async () => {
    const session = await loginAs(app.baseUrl, { id: 103, login: 'expired-user' });
    await db.query(
      `UPDATE sessions SET expires_at = NOW() - interval '1 minute'
       WHERE user_id = (SELECT id FROM users WHERE username = 'expired-user')`
    );
    const me = await (await client(app.baseUrl, session).get('/api/auth/me')).json();
    assert.equal(me.data.user, null);
  });

  it('a made-up session cookie does not log anyone in', async () => {
    const me = await (await client(app.baseUrl, 'rc_session=made-up-token').get('/api/auth/me')).json();
    assert.equal(me.data.user, null);
  });
});
