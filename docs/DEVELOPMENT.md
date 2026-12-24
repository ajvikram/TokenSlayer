# Development

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   VS Code Extension Host                │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐    ┌──────────────┐    ┌───────────┐  │
│  │  LM Tool     │    │  Dashboard   │    │ CodeLens  │  │
│  │  (Copilot)   │    │  (Webview)   │    │ Provider  │  │
│  └──────┬───────┘    └──────┬───────┘    └─────┬─────┘  │
│         │                   │                  │        │
│  ┌──────▼───────────────────▼──────────────────▼─────┐  │
│  │              Structural Summary Tool               │  │
│  ├────────────────────────────────────────────────────┤  │
│  │  ┌──────────┐  ┌──────────────┐  ┌─────────────┐  │  │
│  │  │ Secrets  │  │   Symbol     │  │  Skeleton   │  │  │
│  │  │ Detector │  │  Extractor   │  │  Builder    │  │  │
│  │  │          │  │  (1 LSP call)│  │             │  │  │
│  │  └────┬─────┘  └──────┬───────┘  └──────┬──────┘  │  │
│  │       │               │                 │         │  │
│  │  ┌────▼───────────────▼─────────────────▼──────┐  │  │
│  │  │          Domain Compactors (15 langs)         │  │  │
│  │  │  TS/JS │ Py │ Go │ Java │ Rust │ C# │ + 9    │  │  │
│  │  └────────────────────┬─────────────────────────┘  │  │
│  │                       │                            │  │
│  │  ┌────────────────────▼─────────────────────────┐  │  │
│  │  │           LRU Cache Manager                  │  │  │
│  │  │    Content-hash keys │ File watcher           │  │  │
│  │  │    Disk persistence  │ Auto-invalidation      │  │  │
│  │  └──────────────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────┐    ┌──────────────┐    ┌───────────┐  │
│  │  File Decor  │    │  Skeleton    │    │  Status   │  │
│  │  Provider    │    │  Preview     │    │  Bar      │  │
│  └──────────────┘    └──────────────┘    └───────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## Development

```bash
# Clone the repository
git clone https://github.com/ajvikram/TokenSlayer.git
cd TokenSlayer

# Install dependencies
npm install

# Type-check + compile to out/ (used by the test suite)
npm run compile

# Watch mode (auto-recompile on changes)
npm run watch

# Bundle the extension and the MCP server with esbuild (dist/, what ships in the VSIX)
(cd mcp-server && npm install)
npm run bundle

# Run the unit tests
npm test

# Package as VSIX (needs Node 22 or newer)
npx @vscode/vsce package --no-dependencies --allow-missing-repository
```

Press **F5** to launch the Extension Development Host for testing.

### Project Structure

```
TokenSlayer/
├── src/
│   ├── extension.ts              # Entry point — registers everything
│   ├── types.ts                  # Shared TypeScript interfaces
│   ├── extraction/
│   │   ├── symbolExtractor.ts    # LSP symbol tree extraction (1 API call)
│   │   └── skeletonBuilder.ts    # Symbol tree → compact text
│   ├── compaction/
│   │   ├── compactor.ts          # Interface + factory router
│   │   ├── typescriptCompactor.ts
│   │   ├── pythonCompactor.ts
│   │   ├── goCompactor.ts
│   │   ├── javaCompactor.ts
│   │   ├── rustCompactor.ts
│   │   ├── csharpCompactor.ts
│   │   ├── kotlinCompactor.ts
│   │   ├── htmlCompactor.ts
│   │   ├── cssCompactor.ts
│   │   └── docCommentExtractor.ts # Cross-language doc-comment preservation
│   ├── cache/
│   │   └── cacheManager.ts       # LRU cache with persistence + cost estimates
│   ├── copilot/
│   │   ├── wireUp.ts             # Wire Up Copilot logic
│   │   └── wireUpAll.ts          # Wire Up for Cursor, Cline, Continue, Windsurf, Claude Code
│   ├── graph/
│   │   └── callGraph.ts          # Pure BFS call-graph traversal + formatting (unit-tested)
│   ├── tools/
│   │   ├── structuralSummaryTool.ts  # LM Tool for Copilot (+ dependency-chain scope)
│   │   ├── callGraphTool.ts         # LM Tool: tokenslayer-call-graph (callers/callees/impact)
│   │   ├── expandNodeTool.ts        # LM Tool: tokenslayer-expand-node
│   │   └── patchTool.ts             # LM Tool: tokenslayer-apply-patch
│   ├── usage/
│   │   ├── llmUsageTracker.ts    # Per-workspace LLM token/request usage from transcripts
│   │   ├── toolInvocationTracker.ts # Per-workspace LM-tool take-up (all-time + monthly)
│   │   └── forecast.ts           # Month-end burn-rate projection (unit-tested)
│   ├── views/
│   │   ├── dashboardProvider.ts  # Sidebar webview dashboard (Overview + Monthly tabs)
│   │   ├── skeletonPreviewProvider.ts
│   │   ├── codeLensProvider.ts   # Inline ⚡ indicators
│   │   └── fileDecorationProvider.ts # Explorer badges
│   └── utils/
│       ├── logger.ts
│       ├── tokenEstimator.ts
│       ├── secretsDetector.ts    # Credentials scanner
│       ├── layoutOptimizer.ts    # BPE-aware layout optimization
│       ├── importResolver.ts     # Import extraction + dependency chain traversal
│       └── structuralPatch.ts    # Node tagging + structural patch engine
├── mcp-server/
│   ├── src/
│   │   ├── index.ts              # MCP server — 8 tools, v3.0
│   │   ├── parser.ts             # Heuristic parser — 15 languages + BPE + graph + patching
│   │   ├── stats.ts              # Stats persistence + cost estimates + timeline
│   │   └── dashboard.ts          # Standalone HTML dashboard
│   ├── test/
│   │   ├── parser.test.js        # Parser + language + feature tests
│   │   └── stats.test.js         # Stats aggregation tests
│   └── eval/
│       ├── run.js                # Signal-preservation eval harness
│       ├── questions.json        # 29 questions, 9 languages
│       └── fixtures/             # Test files for all supported languages
├── media/
│   ├── icon.png
│   └── dashboard.css
├── .github/workflows/
│   ├── ci.yml                    # CI: code check, build, security, package
│   └── release.yml               # Release: tag → VSIX → GitHub Release
└── package.json
```

---

## Quality: Tests & Eval Harness

TokenSlayer ships with **439 unit tests** across both the VS Code extension and the standalone MCP server, plus a **29-question signal-preservation eval** spanning 9 languages — so the savings numbers are defensible, not marketing.

### Latest run

```
VS Code extension:  258/258 pass     (test/, node --test)
Standalone MCP:     181/181 pass     (mcp-server/test/, node --test)
Eval questions:      29/29  PASS
Token reduction:     49%             (5,155 → 2,628 tokens across 9 fixtures)
Signal fidelity:     100%            (83/83 signals preserved)
```

### VS Code extension tests ([test/](../test/))

A `vscode` API mock ([test/_mocks/vscode.js](../test/_mocks/vscode.js)) is loaded via a `--require` setup hook ([test/_setup.js](../test/_setup.js)), so the extension's logic runs under plain Node without spinning up an Electron host. `workspace.fs` is backed by a real temp directory, so file-modifying tests verify against real I/O.

| Suite | Tests | What it covers |
|---|---|---|
| **[secretsDetector.test.js](../test/secretsDetector.test.js)** | 46 | Safety-critical: AWS / GitHub / GitLab / Stripe / Slack / Google / Bearer / RSA / PGP / DB connection strings, false-positive guards, 5000-char perf bound |
| **[wireUp.test.js](../test/wireUp.test.js)** | 12 | Idempotency, managed-block boundary preservation, other MCP servers preserved, malformed-JSON recovery, no-workspace guard |
| **[tokenEstimator.test.js](../test/tokenEstimator.test.js)** | 15 | Char-fallback, divide-by-zero guard, negative reduction, thousands formatting |
| **[compactors.test.js](../test/compactors.test.js)** | 103 | All 9 VS Code compactors (TS, Python, Go, Java, Rust, C#, Kotlin, HTML, CSS) — signatures, decorators, annotations, attributes, doc-comments, Python decorator allow-list (~55 tests), doc-comment preservation (~21 tests) |
| **[extensionFeatures.test.js](../test/extensionFeatures.test.js)** | 30 | Layout optimization (7), import extraction (5), import resolution (4), dependency chain (3), node tagging (4), node ID decode (3), structural patching (4) |

### Standalone MCP server tests ([mcp-server/test/](../mcp-server/test/))

Zero external dependencies (built-in `node:test`):

- **[parser.test.js](../mcp-server/test/parser.test.js)** — all 15 language compactors, plus: `extractSymbol`, `scoreRelevance`, `pruneToFit`, `tokenize`, `optimizeLayout`, `extractImportSpecifiers`, `resolveImport`, `buildDependencyChain`, `tagAllNodes`, `decodeNodeId`, `applyPatches`.
- **[stats.test.js](../mcp-server/test/stats.test.js)** — stats persistence: round-trip, aggregation totals, top-savers, language breakdown, malformed-line resilience, `avgSavedPerFile`, `estimatedCost`, timeline accumulation and capping.

### What the eval harness measures

The eval ([`mcp-server/eval/`](../mcp-server/eval/)) uses a deterministic proxy for "would an LLM still answer correctly from the compacted version?" — **signal preservation**.

For each `(file, question)` pair in [questions.json](../mcp-server/eval/questions.json), it records the substrings that *must* appear in the compacted output for the question to be answerable, then verifies all of them survived compaction. No API key needed; runs in ~50ms.

Example entry:

```json
{
  "id": "java-2",
  "file": "UserController.java",
  "question": "What HTTP methods does the controller expose?",
  "signals": ["@GetMapping", "@PostMapping", "@DeleteMapping"]
}
```

Questions span 9 languages (TS, Python, Go, Java, Rust, C#, Kotlin, HTML, CSS) and cover orientation patterns devs actually ask: *"what's the signature of X?"*, *"what's the public API?"*, *"what fields does this struct have?"*, *"what annotations are on this class?"*.

### Run it yourself

```bash
# VS Code extension tests (258 tests)
npm test                            # alias for test:unit; compiles first
npm run test:unit                   # explicit

# Standalone MCP server tests + eval
cd mcp-server
npm test                            # 181 unit tests
npm run eval                        # 29-question fidelity report (colored)
npm run eval -- --json              # machine-readable, for CI dashboards
```

Both exit cleanly (`0`) on success. The eval treats entries marked `knownLimitation` as expected gaps and does not fail the run — see [questions.json](../mcp-server/eval/questions.json).

### Known limitation

The parsers are based on patterns, not a full syntax tree. The MCP server passes all 29 questions, but the simpler parser in `standalone/tokenslayer.js` misses TypeScript methods declared without a return type, such as `middleware()`.

---

## Roadmap

| Feature | Status | Description |
|---|---|---|
| **Cross-file graph splicing** | **Shipped** | `analyze_dependency_chain` MCP tool — follows imports via BFS and returns a merged skeleton of the full dependency chain |
| **AST-driven structural patching** | **Shipped** | `apply_patch` MCP tool — `tagAllNodes` assigns node IDs to every skeleton element; models return AST diffs instead of full rewrites |
| **Tokenizer-aware layout optimization** | **Shipped** | `targetModel` parameter enables real BPE tokenizer + `optimizeLayout` whitespace/indent minimization |
| **Extension feature parity** | **Shipped (v0.4.0)** | All 3 architectural features (BPE layout, dependency chain, structural patching) now available in the VS Code extension via LM Tools + commands |
| **Parser unification** | Planned | Unify the VS Code LSP-based compactors with the MCP heuristic parser into a single tree-sitter-backed engine |
| **Secrets detection in MCP server** | **Shipped** | The MCP server refuses files that contain secrets, like the extension does |

See [CHANGELOG.md](../CHANGELOG.md) for what shipped in the latest release.

## CI/CD Pipeline

| Job | Description | Status |
|---|---|---|
| 🔍 **Code Quality** | TypeScript type checking, linting | [![CI](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml/badge.svg)](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml) |
| 🔨 **Build** | Multi-node compilation (Node 18, 20, 22) | [![CI](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml/badge.svg)](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml) |
| 🛡️ **Security** | npm audit, secrets scan, license compliance | [![CI](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml/badge.svg)](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml) |
| 📦 **Package** | VSIX artifact upload | [![CI](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml/badge.svg)](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml) |
| 🚀 **Release** | Tag-triggered VSIX release | [![Release](https://github.com/ajvikram/TokenSlayer/actions/workflows/release.yml/badge.svg)](https://github.com/ajvikram/TokenSlayer/actions/workflows/release.yml) |

### Creating a Release

```bash
# Tag a release
git tag v0.1.0
git push origin v0.1.0

# GitHub Actions will automatically:
# 1. Run all CI checks
# 2. Package the VSIX
# 3. Create a GitHub Release with the VSIX attached
```
