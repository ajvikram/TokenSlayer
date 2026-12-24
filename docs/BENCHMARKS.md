# Benchmarks and comparison

## Measured on SpendBench

TokenSlayer's savings claims are backed by [SpendBench](https://github.com/ajvikram/spendbench) — an open benchmark that measures real billed tokens (via a local recording proxy at the API boundary) across identical orientation tasks, N=3 runs each.

**Results on orientation tasks (Claude Code + claude-sonnet-4-6):**

| Task | Config | Tokens (mean) | Cost USD (mean) | vs Baseline |
|---|---|---|---|---|
| `orient-express-view-sendfile` | baseline | 114,263 | $0.0768 | — |
| | **tokenslayer-mcp** | **99,230** | **$0.0558** | **-13% tokens · -27% cost** |
| | tokenwise-mcp | 106,049 | $0.0578 | -7% tokens · -25% cost |
| `orient-lodash-baseflatten` | baseline | 160,594 | $0.0761 | — |
| | **tokenslayer-mcp** | **153,024** | **$0.0771** | **-5% tokens · flat cost** |
| | tokenwise-mcp | 179,359 | $0.0900 | +12% tokens · +18% cost |
| `orient-tokenslayer-mcp-entry` | baseline | 98,279 | $0.1237 | — |
| | **tokenslayer-mcp** | **113,900** | **$0.0908** | +16% tokens · **-27% cost** |
| | tokenwise-mcp | 107,411 | $0.0835 | +9% tokens · **-33% cost** |

*Prices pinned to 2026-06-11. Cache reads billed at ~0.1× input rate, which is why cost and token count can diverge.*

The results are task-dependent and intentionally unfiltered — this is what a credible benchmark looks like. SpendBench is open source: the runner, configs and tasks are public. PRs adding other tools or tasks are welcome.

---

## How It Compares

**vs Graphify** (63k stars, knowledge graph for codebases):

| | TokenSlayer | Graphify |
|---|---|---|
| Call graph / "what calls X" | ✅ via VS Code call hierarchy (live, always current) | ✅ via pre-built knowledge graph |
| Setup required | ✅ Zero — auto-analyzes on open/save | ⚠️ Build graph first |
| Cross-file relationships | ✅ `analyze_dependency_chain` + call graph | ✅ |
| Secrets detection | ✅ | ❌ |
| External agent API | ✅ Port 4733 REST + MCP server | ❌ |
| Real usage telemetry | ✅ Claude Code transcripts + Copilot logs | ❌ |
| Languages | 15 | 33 (tree-sitter) |

They're complementary, not competing: Graphify for whole-codebase graph queries; TokenSlayer for file content compaction, live call graph, usage tracking, and structural patching. Both can run together.

**vs raw file reading:**

| Approach | API Calls/File | Token Cost | Latency |
|---|---|---|---|
| Raw file reading | 0 | 5,000+ tokens | Instant (but wasteful) |
| TokenSlayer | 1 (LSP) | 200–500 tokens | ~15ms (first), 0ms (cached) |
| Full AST parser (tree-sitter) | N/A | Low | High (heavy dependency) |

**Why 1 API call?** We deliberately cut Call Graph Extractor, Type Hierarchy Extractor, and Query Matcher to keep performance at a single `executeDocumentSymbolProvider` call per file instead of 60+.
