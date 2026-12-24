'use strict';

// Usage: node scripts/check-vsix.js <unpacked-vsix-dir>
// Starts the MCP server from an unpacked VSIX and checks that it lists its tools.

const { spawn } = require('node:child_process');
const path = require('node:path');
const readline = require('node:readline');

const server = path.join(path.resolve(process.argv[2]), 'extension', 'dist', 'mcp-server.cjs');
const child = spawn(process.execPath, [server], { stdio: ['pipe', 'pipe', 'inherit'] });
const send = (message) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');

function finish(error) {
  clearTimeout(timer);
  child.kill();
  if (error) {
    console.error(`${server}: ${error}`);
    process.exitCode = 1;
  }
}

const timer = setTimeout(() => finish('no answer to tools/list within 10 s'), 10_000);
child.on('exit', (code) => { if (code) finish(`exited with code ${code}`); });

readline.createInterface({ input: child.stdout }).on('line', (line) => {
  const message = JSON.parse(line);
  if (message.id === 1) {
    send({ method: 'notifications/initialized' });
    send({ id: 2, method: 'tools/list' });
  } else if (message.id === 2) {
    const names = message.result?.tools.map((t) => t.name) ?? [];
    console.log(`tools/list: ${names.join(', ')}`);
    finish(names.includes('analyze_files') ? undefined : 'analyze_files is missing');
  }
});

send({
  id: 1,
  method: 'initialize',
  params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'check-vsix', version: '1' } },
});
