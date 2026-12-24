'use strict';

// Bundles the extension into dist/extension.js and the standalone MCP server into
// dist/mcp-server.cjs (needs `npm ci` in mcp-server/ first), so the published VSIX
// ships ~3MB instead of ~26MB. The 26MB was gpt-tokenizer's full encoding data;
// esbuild tree-shakes it to only the cl100k encoding the extension actually uses
// (verified: encode() works identically post-bundle). `vscode` is provided by
// the host at runtime and must stay external.

const esbuild = require('esbuild');

const production = process.argv.includes('--production');

const shared = {
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  minify: production,
  sourcemap: !production,
  logLevel: 'info',
};

Promise.all([
  esbuild.build({
    ...shared,
    entryPoints: ['src/extension.ts'],
    outfile: 'dist/extension.js',
    external: ['vscode'],
  }),
  esbuild.build({
    ...shared,
    entryPoints: ['mcp-server/src/index.ts'],
    outfile: 'dist/mcp-server.cjs',
  }),
]).catch((err) => {
  console.error(err);
  process.exit(1);
});
