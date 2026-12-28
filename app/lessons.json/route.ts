import { loadLessons } from "@/lib/load-lessons";

/** One file with all lessons, made at the build. Without it, every page has all of them inside. */
export const dynamic = "force-static";

export function GET(): Response {
  return Response.json(loadLessons());
}
