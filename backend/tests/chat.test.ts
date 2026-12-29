import './helpers/env';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { client, db, loginAs, startTestApp, type TestApp } from './helpers/testApp';

let app: TestApp;
let alice: string;
let bob: string;

before(async () => {
  app = await startTestApp();
  alice = await loginAs(app.baseUrl, { id: 201, login: 'alice' });
  bob = await loginAs(app.baseUrl, { id: 202, login: 'bob' });
  await client(app.baseUrl, alice).get('/api/repos/demo/app'); // repo pehle load
});
after(() => app.close());

const ask = (cookie: string | undefined, message: string) =>
  client(app.baseUrl, cookie).send('POST', '/api/repos/demo/app/chat', { message, history: [] });

describe('Chat history', () => {
  it('saves question and answer for a logged-in user, in order', async () => {
    assert.equal((await ask(alice, 'Where is the entry point?')).status, 200);
    assert.equal((await ask(alice, 'Second question')).status, 200);

    const history = (await (await client(app.baseUrl, alice).get('/api/repos/demo/app/chat/history')).json()).data;
    assert.deepEqual(history.map((m: { role: string }) => m.role), ['user', 'assistant', 'user', 'assistant']);
    assert.equal(history[0].content, 'Where is the entry point?');
  });

  it('removes files the AI invented from the saved answer', async () => {
    const history = (await (await client(app.baseUrl, alice).get('/api/repos/demo/app/chat/history')).json()).data;
    assert.deepEqual(history[1].relatedFiles, ['src/index.ts']);
  });

  it('one user can never see another user\'s chat', async () => {
    const history = (await (await client(app.baseUrl, bob).get('/api/repos/demo/app/chat/history')).json()).data;
    assert.equal(history.length, 0);
  });

  it('guests cannot read or delete any history', async () => {
    assert.equal((await client(app.baseUrl).get('/api/repos/demo/app/chat/history')).status, 401);
    assert.equal((await client(app.baseUrl).send('DELETE', '/api/repos/demo/app/chat/history')).status, 401);
  });

  it('guest chats are never saved', async () => {
    const before = (await db.query<{ n: number }>('SELECT count(*)::int AS n FROM chat_messages')).rows[0].n;
    assert.equal((await ask(undefined, 'guest question')).status, 200);
    const afterCount = (await db.query<{ n: number }>('SELECT count(*)::int AS n FROM chat_messages')).rows[0].n;
    assert.equal(afterCount, before);
  });

  it('bob deleting his history does not touch alice\'s', async () => {
    await ask(bob, 'bob question');
    const res = await client(app.baseUrl, bob).send('DELETE', '/api/repos/demo/app/chat/history');
    assert.equal((await res.json()).data.deleted, 2);
    const aliceHistory = (await (await client(app.baseUrl, alice).get('/api/repos/demo/app/chat/history')).json()).data;
    assert.equal(aliceHistory.length, 4);
  });

  it('a request from another website cannot delete history (CSRF)', async () => {
    const res = await client(app.baseUrl, alice).send('DELETE', '/api/repos/demo/app/chat/history', undefined, {
      origin: 'https://evil.com',
    });
    assert.equal(res.status, 403);
    const aliceHistory = (await (await client(app.baseUrl, alice).get('/api/repos/demo/app/chat/history')).json()).data;
    assert.equal(aliceHistory.length, 4);
  });

  it('opened repos show up in "recent cities" for that user only', async () => {
    const aliceRecent = (await (await client(app.baseUrl, alice).get('/api/me/recent')).json()).data;
    const bobRecent = (await (await client(app.baseUrl, bob).get('/api/me/recent')).json()).data;
    assert.equal(aliceRecent.length, 1);
    assert.equal(aliceRecent[0].name, 'app');
    assert.equal(bobRecent.length, 0);
  });

  it('"my repos" lists only public repos and needs login', async () => {
    assert.equal((await client(app.baseUrl).get('/api/me/repos')).status, 401);
    const repos = (await (await client(app.baseUrl, alice).get('/api/me/repos')).json()).data;
    assert.deepEqual(repos.map((r: { name: string }) => r.name), ['public-app']);
  });

  it('rejects an empty or huge message', async () => {
    assert.equal((await ask(alice, '')).status, 400);
    assert.equal((await ask(alice, 'x'.repeat(5000))).status, 400);
  });
});
