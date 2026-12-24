# Reference

Everything the [README](../README.md) leaves out: editor features, commands, settings, MCP tools and supported languages.

## Editor features

### Three-Layer Semantic Engine

| Layer | What It Does | Performance |
|---|---|---|
| **AST Extraction** | Single LSP API call → full symbol tree | ~10ms per file |
| **Domain Compaction** | Language-specific compactors strip bodies, keep signatures | ~5ms (pure string ops) |
| **Semantic Caching** | Content-hash LRU cache with file-watcher invalidation | Instant on repeat |

### Copilot Integration (4 LM Tools)

Four [Language Model Tools](https://code.visualstudio.com/api/extension-guides/language-model-tool) that Copilot can call autonomously:

| Tool | What It Does |
|---|---|
| `#tokenslayer-structural-summary` | Returns compact AST skeleton with `/* NODE:id */` markers. Supports `scope: "dependency-chain"` and `targetModel` for BPE optimization. |
| `#tokenslayer-call-graph` | Deterministic, zero-LLM call-graph queries via the language server's call hierarchy: `callers` (what calls X), `callees` (what X calls), `impact` (transitive callers — what breaks if you change X). Resolves overloads and methods correctly where a text search can't. |
| `#tokenslayer-apply-patch` | Applies structural patches by node ID — `replace`, `insert_after`, `delete`. Returns a unified diff. |
| `#tokenslayer-expand-node` | Expands a `NODE:<id>` marker back to that block's full source — drill into one function without re-reading the file. |

```
@user: #tokenslayer-structural-summary How is authentication structured?

TokenSlayer → returns compact skeleton with NODE markers → Copilot answers using 200 tokens instead of 5,000
```

### Wire Up Any AI Tool (One Command)

**`TokenSlayer: Wire Up AI Tool`** — a single QuickPick command that generates MCP configuration for your tool of choice:

| Tool | Config Generated |
|---|---|
| **GitHub Copilot** | `.github/copilot-instructions.md` + `.vscode/mcp.json` |
| **Cursor** | `.cursor/mcp.json` |
| **Cline** | `~/.cline/data/settings/cline_mcp_settings.json` (user-level: Cline has no project file) |
| **Continue** | `.continue/mcpServers/tokenslayer.json` |
| **Windsurf (Devin Desktop)** | `.devin/mcp_config.json` |
| **Claude Code** | `.mcp.json` |

The MCP server ships with the extension. Wire Up copies it to the extension's global storage folder, so the path in your config stays valid after updates. The server needs `node` on your `PATH`.

> **Versions up to 1.5.0** do not include the MCP server and write some of these configs to other files. The MCP entry points to a missing file. With those versions, set the server up [by hand](../README.md#claude-code-cursor-and-other-mcp-clients). After you update, run Wire Up again.

**Usage:**

1. Open the workspace where you want your AI tool to prefer skeletons.
2. `Cmd+Shift+P` → **`TokenSlayer: Wire Up AI Tool`** → pick your tool.
3. Reload your editor and start a chat session.

All wire-ups are idempotent — they merge into existing config files without clobbering other content. The legacy **`TokenSlayer: Wire Up Copilot`** command still works.

**What this actually fixes (and what it doesn't):**

| Surface | Before wire-up | After wire-up |
|---|---|---|
| Copilot Chat (ask mode) | Tool router may or may not call the skeleton | Explicit instructions push it to call the skeleton first |
| Copilot Chat (agent mode) | LM Tool only | LM Tool **+** MCP server registration |
| Explicit `#tokenslayer-structural-summary` | Works | Works |
| Inline ghost-text completions | No interception possible | **Still no interception** — Copilot's own context engine |
| `@workspace` queries | No interception possible | **Still no interception** — Copilot's own embeddings index |

Inline completions and `@workspace` are not part of any public extension API surface today. Wire-up moves chat-side savings from "best effort" toward "deterministic", but it cannot affect those two paths.

### Premium Sidebar Dashboard

<div align="center">
  <table>
    <tr>
      <td><img src="../media/screenshot-dashboard-top.png" alt="Dashboard — Stats, Coverage, Donut, Language Chart" width="320" /></td>
      <td><img src="../media/screenshot-dashboard-bottom.png" alt="Dashboard — Top Savers, Activity, Excluded Files" width="320" /></td>
    </tr>
    <tr>
      <td align="center"><em>Stats · Coverage Ring · Donut · Language Chart</em></td>
      <td align="center"><em>Timeline · Top Savers · Activity · Excluded Files</em></td>
    </tr>
  </table>
</div>

A real-time analytics dashboard with:

- **⚡ Hero Counter** — Animated token savings counter with gradient text
- **📈 Stats Grid** — Reduction %, files analyzed, cache hit rate, cached entries, tokens processed, avg saved/file
- **💰 Estimated Cost Saved** — Real-time cost estimates for GPT-4o and Claude Sonnet based on actual token savings
- **🤖 LLM Tokens Used** — Real token consumption for the workspace (input/output/cache, per-model breakdown), aggregated from Claude Code session transcripts
- **💬 Copilot Requests (monthly + total)** — Counts GitHub Copilot chat/agent requests for the workspace by parsing VS Code's local chat-session logs — per month, per model, and all-time — shown beside Claude usage in the Monthly tab, the budget bar, the forecast, and the CSV export. Local heuristic, not GitHub's billed premium-request meter.
- **📅 Monthly Tab + Forecast** — Per-calendar-month requests, tokens, models, tool calls, and compaction savings with month-over-month deltas, plus a burn-rate forecast projecting month-end usage against your request budget ("on track to hit budget around the 23rd")
- **🔧 Copilot Tool Take-up** — Per-workspace count of how often Copilot actually invokes the TokenSlayer LM tools, so you can see whether they're being used
- **🔵 Workspace Coverage Ring** — SVG circular progress showing analyzed vs total files
- **🍩 Donut Chart** — Animated circular chart showing compaction ratio
- **📊 Language Breakdown** — Horizontal bar chart with language icons (15 languages supported)
- **📈 Session Timeline** — Canvas sparkline showing savings over time
- **🏆 Top Savers Leaderboard** — Top 5 files by token savings with 🥇🥈🥉 medals
- **📋 Recent Activity** — Clickable file cards with reduction badges
- **🛡️ Excluded Files** — Files blocked for containing secrets, with severity badges
- **🔄 Auto-Refresh** — Dashboard updates every 5 seconds automatically

### Inline CodeLens

TokenSlayer adds reducibility indicators directly in your editor:

```
⚡ 69.7% reducible — 373 → 113 tokens        ← File-level indicator
class MemoryManager:
  ⚡ ~30 lines → ~9 lines skeleton             ← Class-level indicator
  def __init__(self, agent_id):
```

<div align="center">
  <img src="../media/screenshot-codelens.png" alt="CodeLens inline indicator" />
  <p><em>Real CodeLens indicator showing <code>⚡ ~119 lines → ~14 lines skeleton</code> above a class</em></p>
</div>

### File Explorer Badges

Color-coded badges appear on files in the Explorer sidebar:

| Badge | Meaning |
|---|---|
| ⚡ (green) | File analyzed & cached — shows reduction % on hover |
| 🔒 (red) | File excluded — contains detected secrets |

### Secrets Detection & Protection

Scans the first 5,000 characters of each file for credentials and blocks them from LLM context:

| Detection | Examples |
|---|---|
| **API Keys** | AWS (`AKIA...`), Google (`AIza...`), Stripe (`sk_live_...`) |
| **Tokens** | GitHub (`ghp_...`), GitLab (`glpat-...`), Slack (`xox...`) |
| **Private Keys** | RSA, PGP, SSH private keys, PEM/P12 certificates |
| **Database** | Connection strings (MongoDB, Postgres, MySQL, Redis) |
| **Passwords** | Hardcoded passwords, JWT secrets, SSH credentials |
| **Sensitive Files** | `.env`, `.pem`, `.key`, `credentials.json`, `.htpasswd` |

Excluded files appear in the dashboard with severity levels: 🔴 HIGH · 🟡 MEDIUM · 🟢 LOW

The standalone MCP server enforces the same protection: flagged files return an
`Excluded: secrets detected` error instead of a skeleton, and assigned values are
stripped from variable declarations and class fields (`const API_KEY = "sk-…"` →
`const API_KEY;`) so hardcoded values never reach model context.

### Export Report

Generate a formatted Markdown report with complete savings analytics:

```markdown
# TokenSlayer Report

## Summary
| Metric         | Value   |
|----------------|---------|
| Tokens Saved   | 191,283 |
| Reduction      | 95%     |
| Files Analyzed | 50      |

## Language Breakdown
| Language   | Files | Tokens Saved | Reduction |
|------------|-------|-------------|-----------|
| typescript | 12    | 144,060     | 96%       |
| python     | 38    | 47,223      | 67%       |
```

### Skeleton Preview

Side-by-side comparison of original file vs structural skeleton with `TokenSlayer: Preview Skeleton` command.

## Commands

| Command | Description |
|---|---|
| `TokenSlayer: Analyze Workspace` | Scan all supported files in the workspace |
| `TokenSlayer: Analyze Current File` | Analyze the active editor file |
| `TokenSlayer: Preview Skeleton` | Open skeleton preview alongside the file |
| `TokenSlayer: Show Dashboard` | Focus the sidebar dashboard |
| `TokenSlayer: Export Savings Report` | Generate a Markdown savings report |
| `TokenSlayer: Clear Cache` | Purge all cached skeletons |
| `TokenSlayer: Wire Up AI Tool` | Pick an AI tool (Copilot, Cursor, Cline, Continue, Windsurf, Claude Code) and generate its MCP config |
| `TokenSlayer: Wire Up Copilot` | Legacy — generates `.github/copilot-instructions.md` + `.vscode/mcp.json` |
| `TokenSlayer: Analyze Dependency Chain` | Follow local imports from the active file via BFS traversal and analyze the full chain |
| `TokenSlayer: Apply Structural Patch` | Read a JSON patch from clipboard, preview the diff, and optionally apply changes |

---

## Settings

| Setting | Default | Description |
|---|---|---|
| `tokenslayer.maxFileSizeKB` | `500` | Max file size to analyze (KB) |
| `tokenslayer.cacheMaxEntries` | `500` | Max cached skeletons before LRU eviction |
| `tokenslayer.verbosity` | `standard` | Skeleton detail level: `minimal` / `standard` / `detailed` |
| `tokenslayer.ignoredPaths` | `node_modules, dist, ...` | Glob patterns to exclude from analysis |
| `tokenslayer.targetModel` | `""` (disabled) | Target LLM for BPE layout optimization: `gpt-4o`, `gpt-4`, `claude`, `auto` |
| `tokenslayer.dependencyChainDepth` | `2` | Max import-follow depth for dependency chain analysis (1–5) |
| `tokenslayer.monthlyRequestBudget` | `0` (disabled) | Monthly request budget for the dashboard bar and forecast |
| `tokenslayer.budgetScope` | `copilot` | What counts toward the budget: `copilot` or `combined` |

## MCP server and CLI

### Claude Code (Global Default via `CLAUDE.md`)

If you use [Claude Code](https://claude.com/claude-code), registering the MCP server is only half the job — Claude won't reach for `analyze_files` unless instructed to prefer it over the built-in `Read` tool. Rather than mentioning TokenSlayer in every prompt, add a **one-time global instruction** that loads into every session in every project.

**Step 1 — Register the MCP server:**

```bash
claude mcp add tokenslayer -- node /absolute/path/to/TokenSlayer/mcp-server/build/index.js
```

Or add an `.mcp.json` to your project (same shape as the `.vscode/mcp.json` that `TokenSlayer: Wire Up Copilot` generates).

**Step 2 — Create `~/.claude/CLAUDE.md`** (if it doesn't exist) and add:

```markdown
## TokenSlayer MCP

For any code orientation, navigation, or "where is X defined / how is Y wired" question, call the `tokenslayer` MCP server's `analyze_files` (single or multiple files) or `analyze_workspace` (whole directory) tool BEFORE reading files with the `Read` tool.

Raw `Read` is only justified when you need exact line content — editing a file, debugging a specific line, or reading config/data files that have no code structure to compact.

Every `tokenslayer` response begins with a `📊 Session Stats: Saved X% tokens (original -> compacted)` header. Treat that as confirmation the tool ran; do not strip it away when relaying findings.
```

**Step 3 — Restart Claude Code** and ask any *"where is X defined?"* or *"how is auth wired?"* question. Claude should now call `mcp__tokenslayer__analyze_files` instead of `Read`, and every response will lead with the savings header — your per-call receipt.

**Step 4 (optional) — See cumulative savings.** Every call is also persisted to `~/.tokenslayer/stats.jsonl`. Ask Claude *"how much has TokenSlayer saved me?"* (calls the `get_stats` tool), or see [Standalone Dashboard](#standalone-dashboard-no-vs-code-required) below for terminal/browser views.

**Equivalents in other clients (same idea, different field):**

| Client | Where to paste the instruction |
|---|---|
| **Cursor** | Settings → Rules → "User Rules" (global across all projects) |
| **Windsurf** | Settings → Cascade → Global Rules |
| **Claude Desktop** | No global field — paste into each project's "Project Instructions" |

### Universal Standalone CLI & Agent Skill

If you use Windsurf, Antigravity, or just the terminal, TokenSlayer provides a 100% standalone, zero-dependency CLI parser: `standalone/tokenslayer.js`.

**How to use as an Agent Skill:**
Just tell your agent:
> *"Use `node /path/to/TokenSlayer/standalone/tokenslayer.js <filepath>` to read files instead of reading them directly."*

**How to use via CLI:**
```bash
node standalone/tokenslayer.js src/extension.ts
```

### Standalone Dashboard (No VS Code Required)

The standalone MCP server tracks cumulative savings to `~/.tokenslayer/stats.jsonl` and exposes those stats three ways — so you can see how much TokenSlayer has saved you regardless of which client you use (Claude Code, Cursor, Claude Desktop, Windsurf, CLI).

**1. Inline in chat — `get_stats` MCP tool**

Once the MCP server is registered, just ask your assistant: *"How much has TokenSlayer saved me?"* It will call the `get_stats` tool and return a markdown table inline:

```markdown
# TokenSlayer Stats

| Metric           | Value     |
|------------------|-----------|
| Tokens Saved     | 191,283   |
| Reduction        | 87%       |
| Tokens Processed | 219,980   |
| Avg Saved / File | 1,348     |
| Est. Cost Saved  | ~$0.48 (GPT-4o) / ~$0.57 (Claude Sonnet) |
| Total Analyses   | 142       |
| Unique Files     | 38        |
```

There is also a `clear_stats` tool to reset history.

**2. Terminal — `--stats` flag**

A colored ANSI dashboard in your terminal, on-demand:

```bash
node mcp-server/build/index.js --stats
```

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ⚡ TokenSlayer — Savings Dashboard
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Tokens Saved      10,246
  Reduction         81%
  Original          12,690
  Compacted         2,444

  By Language
  typescript     files=   5  saved=    10,246    81%

  Top Savers
  .../TokenSlayer/src/extension.ts        3,606    85%
  .../mcp-server/src/dashboard.ts         2,213    83%
```

**3. Browser — local HTML dashboard**

A live-refreshing dashboard with hero counter, cost estimates, sparkline timeline, language breakdown, top savers, and recent activity feed — feature-parity with the VS Code sidebar dashboard:

```bash
node mcp-server/build/index.js --dashboard         # default port 4734
node mcp-server/build/index.js --dashboard --port=4735
```

Then open <http://localhost:4734>. Auto-refreshes every 5 seconds.

**MCP tools reference (8 tools):**

| Tool | Description |
|---|---|
| `analyze_files` | Analyze one or more files — supports `symbol`, `query`, `maxTokens`, `format`, `expandable`, `targetModel` |
| `analyze_workspace` | Analyze an entire directory — supports `query`, `maxTokens`, `format`, `maxFiles`, `targetModel` |
| `analyze_dependency_chain` | Follow imports from a seed file — supports `depth`, `query`, `maxTokens`, `format`, `expandable`, `targetModel` |
| `expand_node` | Retrieve original source for a pruned node ID (lazy-loading) |
| `apply_patch` | Apply structural patches via node IDs — `replace`, `insert_after`, `delete` actions with `dryRun` safety |
| `session_health` | Score how far a Claude Code session has degraded (Context Rot Score), with the main cause |
| `get_stats` | Return cumulative savings with cost estimates and timeline |
| `clear_stats` | Reset all stats history |

**CLI reference:**

| Flag | Description |
|---|---|
| `--stats` | Print cumulative savings to terminal and exit |
| `--dashboard` | Start local HTML dashboard (default port 4734) |
| `--dashboard --port=N` | Use a custom port |
| `--clear-stats` | Delete the stats file |
| `--stats-file` | Print the stats file path |
| `--help` | Show all flags |

Stats are stored in JSONL at `~/.tokenslayer/stats.jsonl` — append-only, one record per file analysis, safe to read or delete by hand.

### Agent Capabilities (MCP Server v3.0 + Extension)

Both the standalone MCP server and the VS Code extension expose advanced features that turn TokenSlayer from a static file filter into a **dynamic context orchestrator** for AI agents. All capabilities below are available in both the MCP server (via tools) and the VS Code extension (via LM Tools + commands):

| Capability | Parameter | Description |
|---|---|---|
| **Symbol-level addressing** | `symbol: "UserService"` | Extract only the named class, function, or struct — skip the rest of the file |
| **JSON output** | `format: "json"` | Returns structured data with per-file metadata, token counts, and skeletons for programmatic agent consumption |
| **Query-based ranking** | `query: "auth login"` | Sorts results by keyword relevance — most important files surface first, filename matches boosted |
| **Budget-driven pruning** | `maxTokens: 1500` | Progressively strips doc comments, body hints, blank lines, then hard truncates to fit a strict token budget |
| **Expandable nodes** | `expandable: true` | Tags ALL skeleton elements with node IDs (`/* NODE:id */` for signatures/decls, `/* EXPAND:id */` for pruned bodies). Call `expand_node(nodeId)` to lazy-load any block's full source |
| **Dependency chain** | `analyze_dependency_chain` | Follow local imports from a seed file via BFS traversal, returning a merged skeleton of the entire call chain |
| **Structural patching** | `apply_patch` | Apply AST diffs (replace/insert/delete by node ID) — model returns 15 tokens of patch instead of 2,000 tokens of rewrite |
| **BPE-aware tokenizer** | `targetModel: "gpt-4o"` | Use a real BPE tokenizer for accurate token counting + whitespace/indent layout optimization for the target model |

**Example — budget-constrained, query-ranked workspace scan:**

```json
{
  "tool": "analyze_workspace",
  "arguments": {
    "directoryPath": "/path/to/project",
    "query": "authentication middleware",
    "maxTokens": 3000,
    "format": "json"
  }
}
```

**Example — follow imports from an entry point:**

```json
{
  "tool": "analyze_dependency_chain",
  "arguments": {
    "seedFile": "/path/to/project/src/main.ts",
    "depth": 2,
    "expandable": true,
    "targetModel": "gpt-4o"
  }
}
```

**Example — apply a structural patch (dry run):**

```json
{
  "tool": "apply_patch",
  "arguments": {
    "patches": [
      { "nodeId": "L3Vzci9zcmMvYXV0aC50czo1OjE1OnNpZw", "action": "replace", "content": "async function login(email: string, otp: string): Promise<Session> {" }
    ],
    "dryRun": true
  }
}
```

This enables three powerful agent patterns:
1. **Lazy loading** — read a skeleton, then `expand_node` just the functions needed for debugging
2. **Dependency tracing** — follow `analyze_dependency_chain` to see the full call graph across files
3. **Precision editing** — return 15-token `apply_patch` diffs instead of 2,000-token full file rewrites

### Local HTTP REST API (VS Code Extension Only)

If you prefer REST, running the VS Code Extension exposes a local HTTP API (port `4733`) so custom scripts can query the cache.
- `GET /analyze?path=/path/to/file` -> Returns JSON structural skeleton
- `GET /stats` -> Returns JSON token savings data
- `GET /session-health` -> Returns the Context Rot Score as JSON

Versions newer than 1.5.0 answer local scripts and agents only. They reject requests from web pages.

> This is distinct from the standalone MCP dashboard above (port `4734`), which runs without VS Code.

## Supported Languages (15)

All compactors preserve **doc-comment first lines** (JSDoc, Javadoc, KDoc, Rustdoc, C# XML `<summary>`, Go `//`, Python docstring), giving the LLM the *intent* of every symbol without the full body. Long doc lines are clamped to 120 chars.

| Language | Compactor Features |
|---|---|
| **TypeScript / JavaScript** | Strips bodies, keeps signatures, interfaces, types, compacted imports, **JSDoc first line** |
| **Python** | Keeps signatures with type hints, first-line docstrings, and a wide decorator allow-list (`@dataclass`, `@cached_property`, `@override`, FastAPI/Flask routes `@app.get`/`@bp.route`, Django `@login_required`/`@csrf_exempt`, Celery `@task`, click `@click.command`, pytest `@pytest.mark.*`, plus any qualified `@module.name` decorator) |
| **Go** | Keeps type/func signatures, struct fields, interface methods, **Go-style `//` doc comments** |
| **Java** | Keeps class/interface/enum, method signatures, Spring/Lombok/JPA/JUnit annotations, **Javadoc first line** |
| **Rust** | Keeps struct/enum/trait/impl, function signatures, derive macros, cfg/test attributes, **`///` and `/** */` doc-comments** |
| **C#** | Keeps record/struct/class, signatures, properties, ASP.NET attributes `[Route]`, `[ApiController]`, **XML `<summary>` doc-comments** |
| **Kotlin** | Keeps data class/object, val/var, JVM/Spring annotations `@RestController`, `@JvmStatic`, **KDoc first line** |
| **PHP** | Keeps namespace, use, class/interface/trait, function signatures, properties, attributes `#[...]` |
| **Ruby** | Keeps require, module/class, `def` signatures, `attr_*` declarations, constants, Rails macros |
| **Swift** | Keeps imports, class/struct/enum/protocol, func/init signatures, `@objc`/`@available` attributes |
| **SQL** | Keeps `CREATE TABLE`/`INDEX`/`VIEW`, column definitions, `SELECT`/`INSERT`/`UPDATE`/`DELETE` statements |
| **Vue** (`.vue`) | SFC-aware — splits `<template>`, `<script>`, `<style>` blocks and compacts each with the appropriate language processor |
| **Svelte** (`.svelte`) | Same SFC strategy as Vue — structural template + compacted script + compacted style |
| **HTML** | Keeps DOCTYPE, structural tags, `id`/`class`/`role`/`aria-*`/`data-*` attributes, script/link/meta, form/input/button. Preserves text inside structural label tags (`<title>`, `<h1>`–`<h6>`, `<label>`, `<button>`, `<a>`); elides long text inside generic containers (`<p>`, `<div>`); strips comments. |
| **CSS / SCSS / Less / Sass** | Keeps selectors, at-rules (`@media`, `@keyframes`, `@import`, `@font-face`, `@supports`), `:root` custom-property design tokens, brace structure. Strips property:value declarations inside rule bodies and block/line comments. |
