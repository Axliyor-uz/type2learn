/** Gives the Import page the exercise of a link from the MCP server. */
import { findExercise } from "@/lib/exercise-store";

export async function GET(_request: Request, { params }: RouteContext<"/api/exercise/[code]">) {
  const file = await findExercise((await params).code);
  const options = { headers: { "Cache-Control": "no-store" } };
  return file ? Response.json(file, options) : Response.json({ error: "not found" }, { ...options, status: 404 });
}
