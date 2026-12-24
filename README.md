<div align="center">
  <img src="media/icon.png" alt="TokenSlayer" width="96" />
  <h1>TokenSlayer</h1>
  <p><strong>Gives Copilot and other AI coding agents a compact map of your code instead of raw files.</strong></p>

  [![CI](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml/badge.svg)](https://github.com/ajvikram/TokenSlayer/actions/workflows/ci.yml)
  [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
</div>

![TokenSlayer turns a 77-line file into a 15-line skeleton](media/demo.gif)

An agent that wants to know what a file does usually reads all of it. TokenSlayer gives it a skeleton first: imports, types and signatures, without the function bodies. When the agent needs one function, it expands only that one.

It runs on your machine, as a VS Code extension for Copilot and as an MCP server for Claude Code, Cursor and other clients.

## Install

### VS Code with Copilot

```bash
code --install-extension ajvikram.tokenslayer
```

You can also get it from the [Marketplace](https://marketplace.visualstudio.com/items?itemName=ajvikram.tokenslayer) or as a `.vsix` from [Releases](https://github.com/ajvikram/TokenSlayer/releases). It needs VS Code 1.93 or newer and GitHub Copilot Chat.

Then ask in Copilot Chat:

```
#tokenslayer-structural-summary How is authentication structured?
```

### Claude Code, Cursor and other MCP clients

```bash
git clone https://github.com/ajvikram/TokenSlayer.git
cd TokenSlayer/mcp-server
npm install
```

For Claude Code, run this from the same folder:

```bash
claude mcp add tokenslayer -- node "$PWD/build/index.js"
```

For other clients, add a server with the command `node` and the full path to `mcp-server/build/index.js`.

Agents tend to keep reading whole files unless you tell them otherwise. Add [this instruction](docs/REFERENCE.md#claude-code-global-default-via-claudemd) to your global rules.

### Command line

Needs only Node, no install:

```bash
node standalone/tokenslayer.js path/to/file.ts
```

## What agents can do with it

| Task | Copilot tool | MCP tool |
|---|---|---|
| Read a file as a skeleton | `#tokenslayer-structural-summary` | `analyze_files`, `analyze_workspace` |
| Get one function in full | `#tokenslayer-expand-node` | `expand_node` |
| Edit by node instead of line number | `#tokenslayer-apply-patch` | `apply_patch` |
| Ask what calls a function, or what a change breaks | `#tokenslayer-call-graph` | |
| Follow imports from a file | `#tokenslayer-structural-summary` | `analyze_dependency_chain` |

It supports TypeScript, JavaScript, Python, Go, Java, Rust, C#, Kotlin, PHP, Ruby, Swift, SQL, Vue, Svelte, HTML and CSS.

The extension also has a dashboard with your real Claude Code and Copilot usage:

<div align="center">
  <img src="media/screenshot-dashboard-top.png" alt="TokenSlayer dashboard" width="360" />
</div>

## Does it save tokens?

On a single file, yes. Across the 9 test files in this repository, skeletons use 49% fewer tokens and keep every detail needed for 29 test questions. You can check with `npm run eval` in `mcp-server`.

Over a whole agent session, it depends on the task. In three [SpendBench](https://github.com/ajvikram/spendbench) tasks with Claude Code, cost fell 27% in two and stayed flat in one. Total tokens ranged from 13% lower to 16% higher. See the [full results](docs/BENCHMARKS.md).

It helps most with large files and "how does this work?" questions. For small files, JSON or config, reading the file directly is better.

## Limits

- It cannot change inline completions or `@workspace` answers. Copilot does not let extensions into those.
- The command line uses a simpler parser than the MCP server. It can miss TypeScript methods that have no return type.
- **Wire Up AI Tool** needs a version newer than 1.5.0. Version 1.5.0 and earlier write an MCP entry that points to a missing file. With those versions, use the MCP steps above. After you update, run Wire Up again.

## Privacy & Telemetry

- TokenSlayer sends your code nowhere. It hands skeletons to the AI client you already use.
- The extension and MCP server block files with detected secrets. The scan covers the first 5,000 characters of a file, so do not rely on it alone. The command line does not scan.
- The MCP server stores savings, including file paths, in `~/.tokenslayer/stats.jsonl`. Delete them with `node build/index.js --clear-stats`.

See [SECURITY.md](SECURITY.md) for known gaps and how to report a problem.

## More

- [Reference](docs/REFERENCE.md): commands, settings, MCP tools and languages
- [Benchmarks](docs/BENCHMARKS.md): SpendBench results and comparisons
- [Development](docs/DEVELOPMENT.md): architecture, tests and releases
- [Contributing](CONTRIBUTING.md) and [Changelog](CHANGELOG.md)

## License

[MIT](LICENSE)
