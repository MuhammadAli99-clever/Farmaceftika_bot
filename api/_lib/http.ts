import type { IncomingMessage, ServerResponse } from 'http';

/** Vercel Node runtime'ning minimal turlari (@vercel/node'siz). */
export interface Req extends IncomingMessage {
  body?: any;
  query: Record<string, string | string[] | undefined>;
}
export interface Res extends ServerResponse {
  status(code: number): Res;
  json(data: unknown): Res;
  send(data: unknown): Res;
}

export class HttpError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message || code);
  }
}

export function handler(fn: (req: Req, res: Res) => Promise<unknown>) {
  return async (req: Req, res: Res) => {
    try {
      const out = await fn(req, res);
      if (!res.headersSent && out !== undefined) res.status(200).json(out);
    } catch (e) {
      if (e instanceof HttpError) {
        res.status(e.status).json({ ok: false, error: e.code, message: e.message });
        return;
      }
      console.error(e);
      if (!res.headersSent) res.status(500).json({ ok: false, error: 'internal' });
    }
  };
}

export function requireMethod(req: Req, ...methods: string[]) {
  if (!methods.includes(req.method || '')) throw new HttpError(405, 'method_not_allowed');
}

export function body<T = any>(req: Req): T {
  let b = req.body;
  if (typeof b === 'string') {
    try {
      b = JSON.parse(b);
    } catch {
      throw new HttpError(400, 'bad_json');
    }
  }
  if (!b || typeof b !== 'object') throw new HttpError(400, 'bad_body');
  return b as T;
}

export function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}
