/**
 * An MCP server, so an AI app can use the lessons and make new exercises. Its
 * address is /api/mcp. It answers only to the token in MCP_TOKEN. Without
 * MCP_TOKEN it answers to nobody.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { createMcpHandler, getPublicOrigin, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { WORDS_PER_EXERCISE, WRITING_RULES } from "@/lib/ai-prompt";
import { APP_NAME } from "@/lib/app";
import { exerciseLink } from "@/lib/exercise-link";
import { keepExercise } from "@/lib/exercise-store";
import { lessonSchema } from "@/lib/lesson-file";
import { sizeOf } from "@/lib/lessons";
import { loadLessons } from "@/lib/load-lessons";
import { practiceText, TEXT_LEVELS } from "@/lib/practice-text";

const lessons = loadLessons();

/** Claude Code cuts a description after about 2000 characters, so the rules have their own tool. */
const CREATE_EXERCISE = `Make a new exercise from the learner's new words. First call get_exercise_rules and write the exercise by these rules. This tool checks it and gives a link. The learner opens the link, sees the exercise and imports it. Nothing is in the app before that.

- One exercise has up to ${WORDS_PER_EXERCISE} words. For more words, call this tool again for each next part. If only 1 to 5 words would be left, take them too.
- If the answer is a list of problems, correct them and call this tool again.`;

const EXERCISE_RULES = `The learner speaks Uzbek and learns English, at about level B1. The learner wrote these rules.

- Every new word gets its own item. If there is a translation next to a word, use this meaning. Correct spelling mistakes in the words.
- id and title are new for every exercise: the topic and a number. id has only a-z, 0-9 and "-".

${WRITING_RULES}`;

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "get_practice_text",
      {
        description: "Get an English typing practice text for a level",
        inputSchema: z.object({ level: z.enum(TEXT_LEVELS) }),
      },
      async ({ level }) => ({ content: [{ type: "text", text: practiceText(lessons, level) }] }),
    );

    server.registerTool(
      "get_exercise_rules",
      { description: "Get the rules for writing a good exercise. Read them before create_exercise." },
      async () => ({ content: [{ type: "text", text: EXERCISE_RULES }] }),
    );

    server.registerTool(
      "create_exercise",
      { description: CREATE_EXERCISE, inputSchema: lessonSchema },
      async (file, context) => {
        const request = context.http?.req;
        if (!request) throw new Error("This works only over HTTP.");
        const code = await keepExercise(file);
        const next = code
          ? `Give the learner this link. It works for one day:

${exerciseLink(getPublicOrigin(request), code)}

Say that they open it in the browser where they practise, look at the exercise and press Import.`
          : "The app could not make a link now. Give the learner the complete JSON in a code block. They can paste it on the Import page.";
        const text = `“${file.title}” is right: level ${file.level}, ${sizeOf(file)}. It is not in the app yet. ${next}`;
        return { content: [{ type: "text", text }] };
      },
    );
  },
  { serverInfo: { name: APP_NAME, version: "1.1.0" } },
);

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
