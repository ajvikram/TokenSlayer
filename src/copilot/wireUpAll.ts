import * as vscode from 'vscode';
import * as os from 'os';
import * as path from 'path';
import { installMcpServer } from './mcpServerInstall';

const MCP_SERVER_KEY = 'tokenslayer';

export interface ToolDefinition {
  id: string;
  label: string;
  /** Relative to the workspace, or to the home directory when it starts with `~/`. */
  configPath: string;
}

export const SUPPORTED_TOOLS: ToolDefinition[] = [
  { id: 'cursor',      label: 'Cursor',      configPath: '.cursor/mcp.json' },
  { id: 'cline',       label: 'Cline',       configPath: '~/.cline/data/settings/cline_mcp_settings.json' },
  { id: 'continue',    label: 'Continue',     configPath: '.continue/mcpServers/tokenslayer.json' },
  { id: 'windsurf',    label: 'Windsurf (Devin Desktop)', configPath: '.devin/mcp_config.json' },
  { id: 'claude-code', label: 'Claude Code',  configPath: '.mcp.json' },
];

interface McpServerEntry {
  command: string;
  args: string[];
  env?: Record<string, string>;
}

/**
 * Wire up a non-Copilot AI tool by writing/merging MCP server config
 * into the file that the tool reads: project-level where the tool has one,
 * otherwise the user-level file (Cline).
 *
 * Idempotent: merges with existing config and only writes when something changed.
 */
export async function wireUpTool(
  tool: string,
  workspaceRoot: string,
  context: vscode.ExtensionContext,
): Promise<void> {
  const def = SUPPORTED_TOOLS.find(t => t.id === tool);
  if (!def) {
    vscode.window.showWarningMessage(`TokenSlayer: unknown tool "${tool}".`);
    return;
  }

  const configUri = vscode.Uri.file(
    def.configPath.startsWith('~/')
      ? path.join(os.homedir(), def.configPath.slice(2))
      : path.join(workspaceRoot, def.configPath)
  );

  let wrote: boolean;
  try {
    wrote = await writeMcpServersConfig(configUri, await installMcpServer(context));
  } catch (error) {
    vscode.window.showErrorMessage(
      `TokenSlayer: could not update ${def.configPath}: ${error instanceof Error ? error.message : error}`
    );
    return;
  }

  if (!wrote) {
    vscode.window.showInformationMessage(
      `TokenSlayer: ${def.label} config already up to date.`
    );
    return;
  }

  const action = await vscode.window.showInformationMessage(
    `TokenSlayer: wired up ${def.label} — updated ${def.configPath}.`,
    'Open Config'
  );
  if (action === 'Open Config') {
    await vscode.window.showTextDocument(configUri);
  }
}

// ── Shared helpers ──────────────────────────────────────────────────────────

async function ensureParent(uri: vscode.Uri): Promise<void> {
  const parent = vscode.Uri.joinPath(uri, '..');
  try {
    await vscode.workspace.fs.createDirectory(parent);
  } catch {
    // Already exists.
  }
}

export async function readJsonFile(uri: vscode.Uri): Promise<Record<string, unknown>> {
  let bytes: Uint8Array;
  try {
    bytes = await vscode.workspace.fs.readFile(uri);
  } catch {
    // File does not exist yet.
    return {};
  }
  // Invalid JSON must throw: starting fresh would erase the user's other servers.
  const text = new TextDecoder().decode(bytes).trim();
  return text.length > 0 ? JSON.parse(text) as Record<string, unknown> : {};
}

async function writeJsonFile(uri: vscode.Uri, data: Record<string, unknown>): Promise<void> {
  const json = JSON.stringify(data, null, 2) + '\n';
  await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(json));
}

function buildServerEntry(serverPath: string): McpServerEntry {
  return { command: 'node', args: [serverPath], env: {} };
}

function serverEntryMatches(
  existing: McpServerEntry | undefined,
  desired: McpServerEntry,
): boolean {
  if (!existing) { return false; }
  return (
    existing.command === desired.command &&
    Array.isArray(existing.args) &&
    existing.args.length === desired.args.length &&
    existing.args.every((a, i) => a === desired.args[i])
  );
}

async function writeMcpServersConfig(
  uri: vscode.Uri,
  serverPath: string,
): Promise<boolean> {
  await ensureParent(uri);
  const config = await readJsonFile(uri);

  const servers = (config.mcpServers ?? {}) as Record<string, McpServerEntry>;
  const desired = buildServerEntry(serverPath);

  if (serverEntryMatches(servers[MCP_SERVER_KEY], desired)) {
    return false;
  }

  servers[MCP_SERVER_KEY] = desired;
  config.mcpServers = servers;
  await writeJsonFile(uri, config);
  return true;
}
