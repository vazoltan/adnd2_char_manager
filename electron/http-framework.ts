/**
 * Minimal Express-compatible HTTP framework for Electron.
 * Replaces express + cors (~1.5MB) with ~300 lines of code.
 * 
 * Provides: Router (with Express-compatible API), JSON body parsing,
 * URL parameter matching, query string parsing, static file serving, CORS.
 */

import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
};

// ---- Request / Response ----

export interface MiniRequest {
  params: Record<string, string>;
  query: Record<string, string>;
  body: any;
  headers: http.IncomingHttpHeaders;
  method: string;
  url: string;
  path: string;
}

export interface MiniResponse {
  statusCode: number;
  _headers: Record<string, string>;
  json(data: any): void;
  status(code: number): MiniResponse;
  setHeader(name: string, value: string): MiniResponse;
  sendFile(filePath: string): void;
  send(statusCode: number, data?: any): void;
}

type Handler = (req: MiniRequest, res: MiniResponse) => void | Promise<void>;

function createResponse(res: http.ServerResponse): MiniResponse {
  const r: MiniResponse = {
    statusCode: 200,
    _headers: {},
    status(code: number) { this.statusCode = code; return this; },
    setHeader(name: string, value: string) { this._headers[name.toLowerCase()] = value; return this; },
    json(data: any) {
      const body = JSON.stringify(data);
      this._headers['content-type'] = this._headers['content-type'] || 'application/json';
      this._headers['content-length'] = String(Buffer.byteLength(body));
      res.writeHead(this.statusCode, this._headers);
      res.end(body);
    },
    send(statusCode: number, data?: any) {
      this.statusCode = statusCode;
      if (data !== undefined) this.json(data);
      else { res.writeHead(this.statusCode, this._headers); res.end(); }
    },
    sendFile(filePath: string) {
      try {
        if (!fs.existsSync(filePath)) { this.statusCode = 404; res.writeHead(404); res.end('Not found'); return; }
        const ext = path.extname(filePath);
        this._headers['content-type'] = MIME_TYPES[ext] || 'application/octet-stream';
        const content = fs.readFileSync(filePath);
        this._headers['content-length'] = String(content.length);
        res.writeHead(this.statusCode, this._headers);
        res.end(content);
      } catch { this.statusCode = 500; res.writeHead(500); res.end('Error'); }
    },
  };
  return r;
}

// ---- Router (Express-compatible) ----

interface RouteEntry {
  method: string;
  pattern: RegExp;
  paramNames: string[];
  handler: Handler;
}

class MiniRouter {
  private routes: RouteEntry[] = [];
  private _middlewares: { prefix: string; router: MiniRouter }[] = [];

  private addRoute(method: string, pathPattern: string, handler: Handler) {
    const paramNames: string[] = [];
    const regexStr = pathPattern.replace(/:([a-zA-Z_]+)/g, (_m, name) => {
      paramNames.push(name);
      return '([^/]+)';
    });
    this.routes.push({
      method: method.toUpperCase(),
      pattern: new RegExp(`^${regexStr}/?$`),
      paramNames,
      handler,
    });
  }

  get(p: string, h: Handler) { this.addRoute('GET', p, h); }
  post(p: string, h: Handler) { this.addRoute('POST', p, h); }
  put(p: string, h: Handler) { this.addRoute('PUT', p, h); }
  delete(p: string, h: Handler) { this.addRoute('DELETE', p, h); }
  patch(p: string, h: Handler) { this.addRoute('PATCH', p, h); }

  /** Express-compatible: mount a sub-router at a path prefix */
  use(prefixOrRouter: string | MiniRouter, maybeRouter?: MiniRouter) {
    if (typeof prefixOrRouter === 'string' && maybeRouter) {
      this._middlewares.push({ prefix: prefixOrRouter, router: maybeRouter });
    } else if (typeof prefixOrRouter !== 'string') {
      // use(router) without prefix — mounted at /
      this._middlewares.push({ prefix: '', router: prefixOrRouter });
    }
  }

  handle(method: string, pathname: string, req: MiniRequest, res: MiniResponse): boolean {
    // Try sub-routers first (Express mounts in order)
    for (const mw of this._middlewares) {
      if (pathname === mw.prefix || pathname.startsWith(mw.prefix + '/')) {
        const subPath = pathname.slice(mw.prefix.length) || '/';
        if (mw.router.handle(method, subPath, req, res)) return true;
      }
    }
    // Try own routes
    for (const route of this.routes) {
      if (route.method !== method.toUpperCase()) continue;
      const match = pathname.match(route.pattern);
      if (match) {
        req.params = {};
        route.paramNames.forEach((name, i) => { req.params[name] = decodeURIComponent(match[i + 1]); });
        route.handler(req, res);
        return true;
      }
    }
    return false;
  }
}

// ---- Body parsing ----

function parseBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve) => {
    if (req.method === 'GET' || req.method === 'DELETE') { resolve(undefined); return; }
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (c: Buffer) => { total += c.length; if (total > 10 * 1024 * 1024) { req.destroy(); resolve(undefined); return; } chunks.push(c); });
    req.on('end', () => {
      if (!chunks.length) { resolve(undefined); return; }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(req.headers['content-type']?.includes('application/json') ? JSON.parse(raw) : raw);
      } catch { resolve(undefined); }
    });
    req.on('error', () => resolve(undefined));
  });
}

function parseQuery(qs: string | undefined): Record<string, string> {
  const q: Record<string, string> = {};
  if (!qs) return q;
  const s = qs.startsWith('?') ? qs.slice(1) : qs;
  if (!s) return q;
  for (const pair of s.split('&')) {
    const [k, v] = pair.split('=');
    if (k) q[decodeURIComponent(k)] = v ? decodeURIComponent(v) : '';
  }
  return q;
}

// ---- Static file serving ----

function serveStatic(dir: string, pathname: string, res: MiniResponse): boolean {
  const fp = path.join(dir, pathname);
  if (fs.existsSync(fp) && fs.statSync(fp).isFile()) { res.sendFile(fp); return true; }
  if (!path.extname(fp)) {
    const withHtml = fp + '.html';
    if (fs.existsSync(withHtml)) { res.sendFile(withHtml); return true; }
  }
  const index = path.join(dir, 'index.html');
  if (fs.existsSync(index)) { res.sendFile(index); return true; }
  return false;
}

// ---- App factory ----

export function createMiniApp(clientDistPath?: string) {
  const router = new MiniRouter();

  const requestHandler = (req: http.IncomingMessage, res: http.ServerResponse) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    const parsed = url.parse(req.url || '/', false);
    const pathname = parsed.pathname || '/';

    parseBody(req).then((body) => {
      const miniReq: MiniRequest = {
        params: {}, query: parseQuery(typeof parsed.query === 'string' ? parsed.query : undefined), body,
        headers: req.headers, method: req.method || 'GET', url: req.url || '/', path: pathname,
      };
      const miniRes = createResponse(res);
      try {
        if (pathname.startsWith('/api/')) {
          if (!router.handle(req.method || 'GET', pathname, miniReq, miniRes)) {
            miniRes.status(404).json({ error: 'Endpoint nem található' });
          }
        } else if (clientDistPath) {
          serveStatic(clientDistPath, pathname, miniRes);
        } else {
          miniRes.status(404).json({ error: 'Not found' });
        }
      } catch (err) {
        console.error('Server error:', err);
        miniRes.status(500).json({ error: 'Internal server error' });
      }
    });
  };

  return { router, app: requestHandler };
}

// Express-compatible: Router() without 'new' creates a new MiniRouter instance
export function Router(): MiniRouter { return new MiniRouter(); }
export type { MiniRequest as Request, MiniResponse as Response };
