import { createHash } from 'node:crypto';

export function isRateLimitMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('resource_exhausted') ||
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests')
  );
}

export function isTransientServerMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('502') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('timeout') ||
    lower.includes('econnreset')
  );
}

export function extractRetryDelayMs(message: string, maxDelayMs = 4000): number | null {
  const match = message.match(/retry\s*(?:in|after)\s*(\d+(?:\.\d+)?)\s*(ms|s)/i);
  if (!match) {
    return null;
  }
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  const ms = match[2].toLowerCase() === 's' ? Math.round(value * 1000) : Math.round(value);
  return Math.min(ms, maxDelayMs);
}

export function buildCacheKey(namespace: string, content: string): string {
  const digest = createHash('sha256').update(content.trim()).digest('hex').slice(0, 24);
  return `${namespace}:${digest}`;
}

export class TtlCache<T> {
  private readonly maxEntries: number;
  private readonly ttlMs: number;
  private readonly store = new Map<string, { value: T; expiresAt: number }>();

  constructor(maxEntries = 50, ttlMs = 10 * 60 * 1000) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  get(key: string, now = Date.now()): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }
    if (now > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T, now = Date.now()): void {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: now + this.ttlMs,
    });
  }
}

export interface FallbackRunnerOptions<T> {
  primaryModel: string;
  fallbackModel?: string;
  callModel: (model: string) => Promise<T>;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function executeWithModelFallback<T>({
  primaryModel,
  fallbackModel,
  callModel,
  sleep = defaultSleep,
}: FallbackRunnerOptions<T>): Promise<T> {
  try {
    return await callModel(primaryModel);
  } catch (primaryErr) {
    const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
    const rateLimited = isRateLimitMessage(msg);
    const transient = isTransientServerMessage(msg);

    if (!rateLimited && !transient) {
      throw primaryErr;
    }

    // Brief retry on primary model for transient bursts
    const waitMs = extractRetryDelayMs(msg, 2000) ?? 1200;
    await sleep(waitMs);

    try {
      return await callModel(primaryModel);
    } catch (retryErr) {
      const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
      const canFallback =
        Boolean(fallbackModel) &&
        fallbackModel !== primaryModel &&
        (isRateLimitMessage(retryMsg) || isTransientServerMessage(retryMsg));

      if (!canFallback || !fallbackModel) {
        throw retryErr;
      }

      try {
        return await callModel(fallbackModel);
      } catch (fallbackErr) {
        const fbMsg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
        if (!isRateLimitMessage(fbMsg) && !isTransientServerMessage(fbMsg)) {
          throw fallbackErr;
        }
        const fbWait = extractRetryDelayMs(fbMsg, 2500) ?? 1800;
        await sleep(fbWait);
        return await callModel(fallbackModel);
      }
    }
  }
}
