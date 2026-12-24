import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import * as http from 'node:http';
import { once } from 'node:events';

import { startDashboard } from '../build/dashboard.js';

let server;

before(async () => {
  server = startDashboard(0);
  await once(server, 'listening');
});

after(() => server.close());

function status(host) {
  const { port } = server.address();
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: '/', headers: { Host: `${host}:${port}` } }, (res) => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    }).on('error', reject);
  });
}

test('dashboard listens on loopback only', () => {
  assert.equal(server.address().address, '127.0.0.1');
});

test('dashboard answers localhost and rejects a foreign Host header', async () => {
  assert.equal(await status('localhost'), 200);
  assert.equal(await status('127.0.0.1'), 200);
  assert.equal(await status('evil.example'), 403);
});
