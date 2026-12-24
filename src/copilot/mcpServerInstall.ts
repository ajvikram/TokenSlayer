import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

const SERVER_FILE = 'mcp-server.cjs';

function installedPath(context: vscode.ExtensionContext): string {
  return path.join(context.globalStorageUri.fsPath, SERVER_FILE);
}

/**
 * Copy the bundled MCP server to global storage and return its path.
 *
 * The extension folder name contains the version, so a config that points there
 * breaks on the next update. The global storage path stays the same.
 */
export async function installMcpServer(context: vscode.ExtensionContext): Promise<string> {
  const target = installedPath(context);
  await fs.promises.mkdir(path.dirname(target), { recursive: true });

  // Rename is atomic, so an MCP client never starts a half-written file.
  const partial = `${target}.${process.pid}.tmp`;
  await fs.promises.copyFile(path.join(context.extensionPath, 'dist', SERVER_FILE), partial);
  await fs.promises.rename(partial, target);
  return target;
}

/** Bring an existing copy up to date after an extension update. */
export async function refreshMcpServer(context: vscode.ExtensionContext): Promise<void> {
  if (fs.existsSync(installedPath(context))) {
    await installMcpServer(context);
  }
}
