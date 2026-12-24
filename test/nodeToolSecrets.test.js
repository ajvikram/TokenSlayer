'use strict';

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const { ExpandNodeTool } = require('../out/tools/expandNodeTool.js');
const { PatchTool } = require('../out/tools/patchTool.js');

const SECRET = 'hunter22';
const CONTENT = `const password = '${SECRET}';\nconst b = 1;\n`;

let tmp;
let file;
let nodeId;

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tokenslayer-nodesecrets-'));
  file = path.join(tmp, 'config.ts');
  fs.writeFileSync(file, CONTENT);
  // An agent can build this ID itself, without a skeleton.
  nodeId = Buffer.from(`${file}:1:1:body`).toString('base64url');
});

after(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe('node tools refuse files that contain secrets', () => {
  test('tokenslayer-expand-node', async () => {
    const result = await new ExpandNodeTool().invoke({ input: { nodeId } }, {});
    assert.match(result.content[0].value, /secrets detected/i);
    assert.ok(!result.content[0].value.includes(SECRET));
  });

  for (const dryRun of [true, false]) {
    test(`tokenslayer-apply-patch (dryRun=${dryRun})`, async () => {
      const input = { patches: [{ nodeId, action: 'delete' }], dryRun };
      const result = await new PatchTool().invoke({ input }, {});
      assert.match(result.content[0].value, /secrets detected/i);
      assert.ok(!result.content[0].value.includes(SECRET));
      assert.equal(fs.readFileSync(file, 'utf-8'), CONTENT);
    });
  }
});
