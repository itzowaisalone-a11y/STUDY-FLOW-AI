import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TtlCache,
  buildCacheKey,
  executeWithModelFallback,
  extractRetryDelayMs,
  isRateLimitMessage,
} from './resilience';

test('isRateLimitMessage detects 429 and RESOURCE_EXHAUSTED errors', () => {
  assert.equal(isRateLimitMessage('429 RESOURCE_EXHAUSTED: Quota exceeded'), true);
  assert.equal(isRateLimitMessage('API_KEY_INVALID'), false);
});

test('extractRetryDelayMs parses seconds and milliseconds safely capped', () => {
  assert.equal(extractRetryDelayMs('Please retry in 1.5s.'), 1500);
  assert.equal(extractRetryDelayMs('Retry after 12s.', 3000), 3000);
  assert.equal(extractRetryDelayMs('No delay info'), null);
});

test('TtlCache stores, expires, and evicts entries cleanly', () => {
  const cache = new TtlCache<string>(2, 1000);
  cache.set('a', 'one', 100);
  assert.equal(cache.get('a', 500), 'one');
  assert.equal(cache.get('a', 1200), undefined);

  cache.set('b', 'two', 1200);
  cache.set('c', 'three', 1200);
  assert.equal(cache.get('b', 1200), 'two');
  assert.equal(buildCacheKey('sum', 'hello').startsWith('sum:'), true);
});

test('executeWithModelFallback falls back to secondary model on 429 rate limits', async () => {
  const calls: string[] = [];
  const result = await executeWithModelFallback({
    primaryModel: 'gemini-4-hydrogen',
    fallbackModel: 'gemini-3.1-flash-lite',
    sleep: async () => {},
    callModel: async (model) => {
      calls.push(model);
      if (model === 'gemini-4-hydrogen') {
        throw new Error('429 RESOURCE_EXHAUSTED');
      }
      return 'ok-from-lite';
    },
  });

  assert.equal(result, 'ok-from-lite');
  assert.deepEqual(calls, [
    'gemini-4-hydrogen',
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite',
  ]);
});

test('executeWithModelFallback does not retry non-retryable errors like 403', async () => {
  const calls: string[] = [];
  await assert.rejects(
    () =>
      executeWithModelFallback({
        primaryModel: 'gemini-4-hydrogen',
        fallbackModel: 'gemini-3.1-flash-lite',
        sleep: async () => {},
        callModel: async (model) => {
          calls.push(model);
          throw new Error('403 PERMISSION_DENIED');
        },
      }),
    /PERMISSION_DENIED/
  );
  assert.deepEqual(calls, ['gemini-4-hydrogen']);
});
