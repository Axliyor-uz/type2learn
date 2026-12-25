/**
 * An MCP server, so an AI app can use the lessons. Its address is /api/mcp.
 * It answers only to the token in MCP_TOKEN. Without MCP_TOKEN it answers to nobody.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { APP_NAME } from "@/lib/app";
import { loadLessons } from "@/lib/load-lessons";
import { practiceText, TEXT_LEVELS } from "@/lib/practice-text";

const lessons = loadLessons();

const handler = createMcpHandler((server) => {
  server.registerTool(
    "get_practice_text",
    {
      description: "Get an English typing practice text for a level",
      inputSchema: z.object({ level: z.enum(TEXT_LEVELS) }),
    },
    async ({ level }) => ({ content: [{ type: "text", text: practiceText(lessons, level) }] }),
  );
}, { serverInfo: { name: APP_NAME, version: "1.0.0" } });

const authHandler = withMcpAuth(
  handler,
  (_request, token) => {
    const secret = process.env.MCP_TOKEN;
    if (!secret || !token || !isSame(token, secret)) return undefined;
    return { token, scopes: [], clientId: "me" };
  },
  { required: true },
);

/** Takes the same time for every wrong token, so the time says nothing about the right one. */
function isSame(a: string, b: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export { authHandler as GET, authHandler as POST };
