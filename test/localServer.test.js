'use strict';

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');

const { LocalServer } = require('../out/server/localServer.js');

const cacheManager = {
  getSavings: () => ({ totalSaved: 1, filesAnalyzed: 2, reductionPercent: 3 }),
};

let api;
let port;

before(async () => {
  api = new LocalServer(cacheManager, 0);
  api.start();
  await once(api.server, 'listening');
  port = api.server.address().port;
});

after(() => api.stop());

function request(headers = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    http.request({ host: '127.0.0.1', port, path: '/stats', method, headers }, (res) => {
      res.resume();
      res.on('end', () => resolve(res));
    }).on('error', reject).end();
  });
}

describe('LocalServer request guard', () => {
  test('answers a local script', async () => {
    assert.equal((await request()).statusCode, 200);
    assert.equal((await request({ Host: `localhost:${port}` })).statusCode, 200);
  });

  test('sends no CORS header', async () => {
    assert.equal((await request()).headers['access-control-allow-origin'], undefined);
  });

  test('rejects a request from a web page', async () => {
    assert.equal((await request({ Origin: 'https://example.com' })).statusCode, 403);
    assert.equal((await request({ Origin: 'null' })).statusCode, 403);
    assert.equal((await request({ 'Sec-Fetch-Site': 'cross-site' })).statusCode, 403);
  });

  test('rejects a CORS preflight', async () => {
    assert.equal((await request({ Origin: 'https://example.com' }, 'OPTIONS')).statusCode, 403);
  });

  test('rejects a foreign Host header (DNS rebinding)', async () => {
    assert.equal((await request({ Host: `evil.example:${port}` })).statusCode, 403);
    assert.equal((await request({ Host: `localhost.evil.example:${port}` })).statusCode, 403);
  });
});
