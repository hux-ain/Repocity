// Test ka mahol: yeh file HAR test file mein sab se pehle import hoti hai.
// Asli .env bilkul nahi padhi jati, is liye asli Neon, GitHub ya Gemini kabhi nahi chhuye jate.
process.env.DOTENV_CONFIG_PATH = '/nonexistent/.env.test';
process.env.DOTENV_CONFIG_QUIET = 'true';

Object.assign(process.env, {
  NODE_ENV: 'test',
  PORT: '5999', // asal port test mein 0 (koi bhi khali port) hota hai
  DATABASE_URL: 'postgres://test:test@localhost/test',
  GITHUB_TOKEN: 'test-github-token',
  GEMINI_API_KEY: 'test-gemini-key',
  GEMINI_MODEL: 'test-model',
  GEMINI_FALLBACK_MODEL: '',
  CORS_ORIGIN: 'http://localhost:3000',
  FRONTEND_URL: 'http://localhost:3000',
  GITHUB_CALLBACK_URL: 'http://localhost:3000/api/auth/github/callback',
  GITHUB_CLIENT_ID: 'Iv1.testclient',
  GITHUB_CLIENT_SECRET: 'test-client-secret',
  GUEST_FREE_QUESTIONS: '3',
  GUEST_FREE_REPOS: '2',
});

// App ki log lines test runner ke paighamat ko gadbad karti hain, is liye chup.
// Dekhni hon to: TEST_LOGS=1 npm test
if (!process.env.TEST_LOGS) {
  const silent = () => undefined;
  console.log = silent;
  console.info = silent;
  console.warn = silent;
  console.error = silent;
}
