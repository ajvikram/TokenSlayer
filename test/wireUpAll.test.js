'use strict';

const { test, describe, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const vscode = require('./_mocks/vscode.js');
const { wireUpTool, SUPPORTED_TOOLS } = require('../out/copilot/wireUpAll.js');
const { refreshMcpServer } = require('../out/copilot/mcpServerInstall.js');

let tmp;
let workspace;
let context;
let savedEnv;

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tokenslayer-wireupall-'));
  workspace = path.join(tmp, 'workspace');
  fs.mkdirSync(workspace);
  context = {
    extensionPath: path.join(tmp, 'ajvikram.tokenslayer-1.0.0'),
    globalStorageUri: vscode.Uri.file(path.join(tmp, 'globalStorage')),
  };
  writeBundle('v1');
  vscode.__clearShownMessages();
  vscode.__setNextMessageResponse(undefined);

  // os.homedir() reads these, so Cline's user-level file lands in the temp dir.
  savedEnv = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE };
  process.env.HOME = process.env.USERPROFILE = path.join(tmp, 'home');
});

afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) { delete process.env[key]; } else { process.env[key] = value; }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
});

function writeBundle(content) {
  fs.mkdirSync(path.join(context.extensionPath, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(context.extensionPath, 'dist', 'mcp-server.cjs'), content);
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf-8'));

describe('wireUpTool', () => {
  const expectedFiles = {
    cursor: () => path.join(workspace, '.cursor/mcp.json'),
    cline: () => path.join(tmp, 'home/.cline/data/settings/cline_mcp_settings.json'),
    continue: () => path.join(workspace, '.continue/mcpServers/tokenslayer.json'),
    windsurf: () => path.join(workspace, '.devin/mcp_config.json'),
    'claude-code': () => path.join(workspace, '.mcp.json'),
  };

  test('every supported tool has an expected file', () => {
    assert.deepEqual(SUPPORTED_TOOLS.map(t => t.id).sort(), Object.keys(expectedFiles).sort());
  });

  for (const [id, file] of Object.entries(expectedFiles)) {
    test(`${id}: config points to a server file that exists`, async () => {
      await wireUpTool(id, workspace, context);
      const entry = readJson(file()).mcpServers.tokenslayer;
      assert.equal(entry.command, 'node');
      assert.equal(fs.readFileSync(entry.args[0], 'utf-8'), 'v1');
    });
  }

  test('keeps other servers and settings', async () => {
    const file = path.join(workspace, '.mcp.json');
    fs.writeFileSync(file, JSON.stringify({ other: 1, mcpServers: { mine: { command: 'python', args: [] } } }));
    await wireUpTool('claude-code', workspace, context);
    const config = readJson(file);
    assert.equal(config.other, 1);
    assert.equal(config.mcpServers.mine.command, 'python');
    assert.ok(config.mcpServers.tokenslayer);
  });

  test('replaces the entry that 1.5.0 wrote', async () => {
    const file = path.join(workspace, '.cursor/mcp.json');
    const missing = path.join(workspace, 'mcp-server/build/index.js');
    fs.mkdirSync(path.dirname(file));
    fs.writeFileSync(file, JSON.stringify({ mcpServers: { tokenslayer: { command: 'node', args: [missing] } } }));
    await wireUpTool('cursor', workspace, context);
    assert.ok(fs.existsSync(readJson(file).mcpServers.tokenslayer.args[0]));
  });

  test('second run changes nothing', async () => {
    await wireUpTool('cursor', workspace, context);
    vscode.__clearShownMessages();
    await wireUpTool('cursor', workspace, context);
    assert.match(vscode.__getShownMessages()[0].message, /already up to date/);
  });

  test('leaves a file with invalid JSON alone and shows an error', async () => {
    const file = path.join(workspace, '.mcp.json');
    fs.writeFileSync(file, '{ // comment\n "mcpServers": {} }');
    await wireUpTool('claude-code', workspace, context);
    assert.equal(fs.readFileSync(file, 'utf-8'), '{ // comment\n "mcpServers": {} }');
    assert.equal(vscode.__getShownMessages()[0].type, 'error');
  });
});

describe('MCP server copy across extension updates', () => {
  test('path stays the same and the content follows the new version', async () => {
    await wireUpTool('cursor', workspace, context);
    const serverPath = readJson(path.join(workspace, '.cursor/mcp.json')).mcpServers.tokenslayer.args[0];

    fs.rmSync(context.extensionPath, { recursive: true });
    context.extensionPath = path.join(tmp, 'ajvikram.tokenslayer-2.0.0');
    writeBundle('v2');
    await refreshMcpServer(context);

    assert.equal(fs.readFileSync(serverPath, 'utf-8'), 'v2');
  });

  test('activation copies nothing before the first wire-up', async () => {
    await refreshMcpServer(context);
    assert.ok(!fs.existsSync(context.globalStorageUri.fsPath));
  });
});
