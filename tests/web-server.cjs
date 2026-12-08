'use strict';
const http = require('node:http'),
  fs = require('node:fs/promises'),
  path = require('node:path');
const root = path.join(__dirname, '..', 'web'),
  types = {
    'help.css': 'text/css; charset=utf-8',
    'help-data.js': 'text/javascript; charset=utf-8',
    'help-core.js': 'text/javascript; charset=utf-8',
    'help-ui.js': 'text/javascript; charset=utf-8',
    'ui-shell.js': 'text/javascript; charset=utf-8',
    'help-plate.svg': 'image/svg+xml',
    'help-disc.svg': 'image/svg+xml',
    'help-section.svg': 'image/svg+xml',
    'help-tube.svg': 'image/svg+xml',
    'help-circuit.svg': 'image/svg+xml',
    'help-coordinates.svg': 'image/svg+xml',
    'locale-data.js': 'text/javascript; charset=utf-8',
    'locale.js': 'text/javascript; charset=utf-8',
    'index.html': 'text/html; charset=utf-8',
    'geometry.js': 'text/javascript; charset=utf-8',
    'drawing.js': 'text/javascript; charset=utf-8',
    'parts.js': 'text/javascript; charset=utf-8',
    'model3d.js': 'text/javascript; charset=utf-8',
    'dxf-import.js': 'text/javascript; charset=utf-8',
    'missions.js': 'text/javascript; charset=utf-8',
    'electrical.js': 'text/javascript; charset=utf-8',
    'edu-progress.js': 'text/javascript; charset=utf-8',
    'sync-core.js': 'text/javascript; charset=utf-8',
    'sync-ui.js': 'text/javascript; charset=utf-8',
    'update-ui.js': 'text/javascript; charset=utf-8',
    'exam-practice.js': 'text/javascript; charset=utf-8',
    'exam-ui.js': 'text/javascript; charset=utf-8',
    'app.js': 'text/javascript; charset=utf-8',
    'style.css': 'text/css; charset=utf-8',
    'sw.js': 'text/javascript; charset=utf-8',
    'manifest.webmanifest': 'application/manifest+json',
    'icon.svg': 'image/svg+xml',
    'icon-192.png': 'image/png',
    'icon-512.png': 'image/png'
  };
const port = Number(process.env.PORT || 8080);
http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!Object.hasOwn(types, name) || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(404);
      res.end();
      return;
    }
    const body = await fs.readFile(path.join(root, name));
    res.writeHead(200, {
      'Content-Type': types[name],
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(500);
    res.end();
  }
}).listen(port, '127.0.0.1', () => console.log('CAD WEB: http://127.0.0.1:' + port));
