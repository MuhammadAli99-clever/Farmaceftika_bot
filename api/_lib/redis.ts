import { env } from './env';

/** Upstash Redis REST (ixtiyoriy). Sozlanmagan bo'lsa `enabled` = false. */
export const redis = {
  get enabled() {
    return !!(env.redisUrl && env.redisToken);
  },
  async cmd<T = any>(...args: (string | number)[]): Promise<T> {
    const r = await fetch(env.redisUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.redisToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(args),
    });
    const data = (await r.json()) as { result?: T; error?: string };
    if (data.error) throw new Error(`Redis: ${data.error}`);
    return data.result as T;
  },
  async getJson<T>(key: string): Promise<T | null> {
    const v = await this.cmd<string | null>('GET', key);
    return v ? (JSON.parse(v) as T) : null;
  },
  async setJson(key: string, value: unknown) {
    await this.cmd('SET', key, JSON.stringify(value));
  },
};
