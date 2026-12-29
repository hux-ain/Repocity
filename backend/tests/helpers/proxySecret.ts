// Sirf proxy.test.ts ke liye: production jaisa mahol (khufiya chabi lagi hui)
export const TEST_PROXY_SECRET = 'test-proxy-secret-0123456789-abcdefghij';
process.env.PROXY_SECRET = TEST_PROXY_SECRET;
