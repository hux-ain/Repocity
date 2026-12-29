// Nakli GitHub aur Gemini: tests kabhi internet par nahi jate

export interface FakeNetwork {
  realFetch: typeof fetch;
  calls: { url: string; method: string; body?: string }[];
  githubUser: { id: number; login: string; name: string | null; avatar_url: string | null };
  failGemini: boolean;
  geminiCalls: () => number;
}

const REPO_TREE = [
  { path: 'README.md', type: 'blob', sha: 'r1', size: 300 },
  { path: 'package.json', type: 'blob', sha: 'r2', size: 400 },
  { path: 'src/index.ts', type: 'blob', sha: 'r3', size: 900 },
  { path: 'src/models/User.ts', type: 'blob', sha: 'r4', size: 1200 },
  { path: 'src/services/auth.service.ts', type: 'blob', sha: 'r5', size: 1500 },
];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function gemini(payload: unknown): Response {
  return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] });
}

export function installFakeNetwork(): FakeNetwork {
  const realFetch = globalThis.fetch;
  const network: FakeNetwork = {
    realFetch,
    calls: [],
    githubUser: { id: 1, login: 'tester', name: 'Tester', avatar_url: null },
    failGemini: false,
    geminiCalls: () => network.calls.filter((c) => c.url.includes('generativelanguage')).length,
  };

  globalThis.fetch = async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) return realFetch(input, init);

    const body = typeof init.body === 'string' ? init.body : undefined;
    network.calls.push({ url, method: init.method ?? 'GET', body });

    // GitHub login
    if (url === 'https://github.com/login/oauth/access_token') {
      const code = body ? (JSON.parse(body) as { code?: string }).code : undefined;
      return code === 'good-code' ? json({ access_token: 'gho_FAKE_TOKEN' }) : json({ error: 'bad_verification_code' });
    }
    if (url === 'https://api.github.com/user') return json(network.githubUser);
    if (url.startsWith('https://api.github.com/applications/')) return new Response(null, { status: 204 });

    // User ki repos
    if (url.startsWith('https://api.github.com/users/')) {
      return json([
        { name: 'public-app', owner: { login: network.githubUser.login }, description: 'Demo', language: 'TypeScript', stargazers_count: 3, fork: false, private: false, archived: false, pushed_at: '2026-12-01T00:00:00Z' },
        { name: 'secret-app', owner: { login: network.githubUser.login }, description: null, language: null, stargazers_count: 0, fork: false, private: true, archived: false, pushed_at: null },
      ]);
    }

    // Repos: "missing/*" GitHub par nahi hai, "private/*" private hai
    const repoMatch = url.match(/^https:\/\/api\.github\.com\/repos\/([^/]+)\/([^/?]+)(.*)$/);
    if (repoMatch) {
      const [, owner, name, rest] = repoMatch;
      if (owner === 'missing') return json({ message: 'Not Found' }, 404);
      if (rest.startsWith('/git/trees')) return json({ truncated: false, tree: REPO_TREE });
      if (rest.startsWith('/git/blobs')) return new Response('export const value = 1;', { status: 200 });
      return json({
        owner: { login: owner },
        name,
        private: owner === 'private',
        default_branch: 'main',
        description: 'Test repo',
        stargazers_count: 7,
      });
    }

    // Gemini
    if (url.includes('generativelanguage')) {
      if (network.failGemini) return json({ error: { message: 'boom' } }, 400);
      const prompt = body ?? '';
      if (prompt.includes('filesToRead')) return gemini({ filesToRead: ['src/index.ts'] });
      if (prompt.includes('keyPoints')) {
        return gemini({ summary: 'Entry file.', purpose: 'Starts app.', keyPoints: ['Boots'], connections: ['src/models/User.ts', 'ghost.ts'] });
      }
      if (prompt.includes('FOUR UML diagrams')) {
        return gemini({
          useCase: { systemName: 'Test', actors: [{ id: 'user', name: 'User' }], useCases: [{ id: 'login', name: 'Log in' }], links: [{ actor: 'user', useCase: 'login' }], relations: [] },
          classDiagram: { classes: [{ name: 'User', stereotype: 'model', path: 'src/models/User.ts', attributes: ['+email: string'], methods: ['+login()'] }], relations: [] },
          activity: { title: 'Login', steps: [{ id: 's', type: 'start', label: 'Start' }, { id: 'e', type: 'end', label: 'End' }], transitions: [{ from: 's', to: 'e', label: '' }] },
          sequence: { title: 'Login', participants: [{ id: 'u', name: 'User', kind: 'actor' }, { id: 'api', name: 'API', kind: 'participant' }], messages: [{ from: 'u', to: 'api', text: 'POST /login', kind: 'call' }] },
        });
      }
      if (prompt.includes('outOfScope') || prompt.includes('"layers"')) {
        return gemini({
          summary: 'Test app.', purpose: 'Testing.', audience: 'Developers.', features: ['Login'], outOfScope: [], techStack: ['TypeScript'],
          layers: [{ name: 'Core', description: 'Core code', paths: ['src'] }],
          flow: { nodes: [{ id: 'a', label: 'User' }, { id: 'b', label: 'API' }], edges: [{ from: 'a', to: 'b', label: 'calls' }] },
          folders: [{ path: 'src', description: 'Source' }],
        });
      }
      return gemini({ answer: 'The entry point is src/index.ts.', relatedFiles: ['src/index.ts', 'invented/file.ts'] });
    }

    throw new Error(`Test tried to reach the internet: ${url}`);
  };

  return network;
}
