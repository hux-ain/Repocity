import './helpers/env';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { client, db, loginAs, network, startTestApp, type TestApp } from './helpers/testApp';

let app: TestApp;
before(async () => {
  app = await startTestApp();
});
after(() => app.close());

const guest = () => client(app.baseUrl);

describe('Guest limits', () => {
  it('a repo that does not exist does not use up a free slot', async () => {
    assert.equal((await guest().get('/api/repos/missing/nothing')).status, 404);
    const me = (await (await guest().get('/api/auth/me')).json()).data;
    assert.deepEqual(me.guestRepos, []);
  });

  it('private repos are refused', async () => {
    assert.notEqual((await guest().get('/api/repos/private/secret')).status, 200);
  });

  it('a guest can open 2 repos (city + overview + diagrams)', async () => {
    for (const repo of ['one/app', 'two/app']) {
      assert.equal((await guest().get(`/api/repos/${repo}`)).status, 200, repo);
      assert.equal((await guest().get(`/api/repos/${repo}/overview`)).status, 200, `${repo} overview`);
    }
    assert.equal((await guest().get('/api/repos/one/app/diagrams')).status, 200);
    const me = (await (await guest().get('/api/auth/me')).json()).data;
    assert.deepEqual(me.guestRepos, ['one/app', 'two/app']);
  });

  it('the same 2 repos can be opened again (even with different capital letters)', async () => {
    assert.equal((await guest().get('/api/repos/One/App')).status, 200);
  });

  it('a 3rd repo is blocked with GUEST_REPO_LIMIT, on every route', async () => {
    for (const path of ['/api/repos/three/app', '/api/repos/three/app/overview', '/api/repos/three/app/diagrams', '/api/repos/three/app/summary?path=src/index.ts']) {
      const res = await guest().get(path);
      assert.equal(res.status, 403, path);
      assert.equal((await res.json()).code, 'GUEST_REPO_LIMIT', path);
    }
    const chat = await guest().send('POST', '/api/repos/three/app/chat', { message: 'hi', history: [] });
    assert.equal(chat.status, 403);
  });

  it('a logged-in user has no repo limit', async () => {
    const session = await loginAs(app.baseUrl, { id: 301, login: 'member' });
    assert.equal((await client(app.baseUrl, session).get('/api/repos/three/app')).status, 200);
    assert.equal((await client(app.baseUrl, session).get('/api/repos/four/app')).status, 200);
  });

  it('the guest IP is stored only as a hash', async () => {
    const rows = JSON.stringify([
      (await db.query('SELECT * FROM guest_repo_views')).rows,
      (await db.query('SELECT * FROM guest_ai_usage')).rows,
    ]);
    assert.ok(!rows.includes('127.0.0.1') && !rows.includes('::1'));
  });
});

describe('Guest AI questions', () => {
  const ask = (message: string) => guest().send('POST', '/api/repos/one/app/chat', { message, history: [] });

  it('a failed AI answer gives the question back', async () => {
    network.failGemini = true;
    assert.notEqual((await ask('this fails')).status, 200);
    network.failGemini = false;
    const me = (await (await guest().get('/api/auth/me')).json()).data;
    assert.equal(me.guestQuestionsLeft, 3);
  });

  it('allows 3 questions, then blocks with GUEST_LIMIT', async () => {
    for (let i = 1; i <= 3; i++) {
      const body = await (await ask(`question ${i}`)).json();
      assert.equal(body.data.guestQuestionsLeft, 3 - i);
    }
    const blocked = await ask('question 4');
    assert.equal(blocked.status, 403);
    assert.equal((await blocked.json()).code, 'GUEST_LIMIT');
  });

  it('sending many questions at once cannot go past the limit', async () => {
    await db.query('UPDATE guest_ai_usage SET used = 2');
    const statuses = await Promise.all(Array.from({ length: 5 }, () => ask('race').then((r) => r.status)));
    assert.equal(statuses.filter((s) => s === 200).length, 1);
  });
});
