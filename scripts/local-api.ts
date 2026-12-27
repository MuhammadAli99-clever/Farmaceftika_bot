/**
 * Lokal ishlab chiqish uchun mini server: api/*.ts handler'larini
 * http://localhost:3001/api/* manzilida ishga tushiradi (Vercel'siz).
 *   npm run dev:api   (boshqa oynada)  npm run dev
 */
import { createServer } from 'http';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

// .env.local bo'lsa yuklaymiz (gitga tushmaydi)
for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*(#.*)?$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const PORT = Number(process.env.PORT || 3001);

createServer(async (req, res: any) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const name = url.pathname.replace(/^\/api\//, '').replace(/[^a-z0-9-]/gi, '');
  const file = resolve('api', `${name}.ts`);
  if (!url.pathname.startsWith('/api/') || !name || !existsSync(file)) {
    res.statusCode = 404;
    return res.end('not found');
  }
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const raw = Buffer.concat(chunks).toString();
  (req as any).body = raw && String(req.headers['content-type']).includes('json') ? JSON.parse(raw) : raw || undefined;
  (req as any).query = Object.fromEntries(url.searchParams);
  res.status = (c: number) => ((res.statusCode = c), res);
  res.json = (d: unknown) => (res.setHeader('content-type', 'application/json'), res.end(JSON.stringify(d)), res);
  res.send = (d: unknown) => (res.end(typeof d === 'string' ? d : JSON.stringify(d)), res);
  const mod = await import(file);
  const fn = mod.default?.default || mod.default;
  await fn(req, res);
}).listen(PORT, () => console.log(`API: http://localhost:${PORT}/api/*`));
