/**
 * Standalone stdio transport adapter for local MCP clients (Claude Desktop, Cursor, etc.).
 * Run manually via: npm run mcp:stdio
 *
 * Uses built-in packaged knowledge only; does NOT access browser IndexedDB.
 */
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { createHiwsMcpServer } from './src/server';

async function main(): Promise<void> {
  const handle = await serveStdio(() => createHiwsMcpServer());
  process.stderr.write('HIWS MCP stdio adapter ready (packaged knowledge mode).\n');

  const shutdown = () => {
    void handle.close().finally(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  process.stderr.write(`HIWS MCP stdio startup failed: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
