import './env';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { PGlite } from '@electric-sql/pglite';
import { installFakeNetwork } from './fakeNetwork';

/* ---------- Nakli database: asli Postgres jo memory mein chalta hai ---------- */

export const db = new PGlite();

// Neon ke `sql` jaisa hi: sql`SELECT ${x}` aur sql.query(text, params)
function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  let text = strings[0];
  values.forEach((_, i) => {
    text += `$${i + 1}${strings[i + 1]}`;
  });
  return db.query(text, values as unknown[]).then((r) => r.rows as Record<string, unknown>[]);
}
sql.query = (text: string, params: unknown[] = []) =>
  db.query(text, params).then((r) => r.rows as Record<string, unknown>[]);

// App jab '../config/db' maangegi to use yeh nakli DB milega
const dbModulePath = require.resolve('../../src/config/db');
require.cache[dbModulePath] = {
  id: dbModulePath,
  filename: dbModulePath,
  loaded: true,
  exports: { sql, checkDbConnection: async () => ({ now: new Date().toISOString() }) },
} as NodeJS.Module;

export const network = installFakeNetwork();

/* ---------- App chalao ---------- */

export interface TestApp {
  baseUrl: string;
  close: () => Promise<void>;
}

export async function startTestApp(): Promise<TestApp> {
  const schema = readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8');
  await db.exec(schema);

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { app } = require('../../src/app') as typeof import('../../src/app');
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

/* ---------- Requests bhejne ke chhote helpers ---------- */

export const FRONTEND = 'http://localhost:3000';

export interface Client {
  get: (path: string, headers?: Record<string, string>) => Promise<Response>;
  send: (method: string, path: string, body?: unknown, headers?: Record<string, string>) => Promise<Response>;
}

// cookie do to logged-in user, na do to guest
export function client(baseUrl: string, cookie?: string): Client {
  const withCookie = (headers: Record<string, string> = {}) => (cookie ? { cookie, ...headers } : headers);
  return {
    get: (path, headers) => network.realFetch(baseUrl + path, { redirect: 'manual', headers: withCookie(headers) }),
    send: (method, path, body, headers) =>
      network.realFetch(baseUrl + path, {
        method,
        redirect: 'manual',
        headers: withCookie({ 'content-type': 'application/json', origin: FRONTEND, ...headers }),
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
  };
}

export function cookieValue(response: Response, name: string): string | null {
  const line = response.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));
  if (!line) return null;
  const value = line.split(';')[0];
  return value === `${name}=` ? null : value;
}

// Poora GitHub login chala kar session cookie wapas do
export async function loginAs(
  baseUrl: string,
  user: { id: number; login: string; name?: string | null }
): Promise<string> {
  network.githubUser = { id: user.id, login: user.login, name: user.name ?? null, avatar_url: null };

  const guest = client(baseUrl);
  const start = await guest.get('/api/auth/github?returnTo=/');
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
  const cookies = [cookieValue(start, 'rc_oauth_state'), cookieValue(start, 'rc_oauth_return')].join('; ');

  const callback = await guest.get(`/api/auth/github/callback?code=good-code&state=${state}`, { cookie: cookies });
  const session = cookieValue(callback, 'rc_session');
  if (!session) throw new Error(`Login failed, redirected to ${callback.headers.get('location')}`);
  return session;
}
