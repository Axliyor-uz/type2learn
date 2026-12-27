/**
 * Reads subtitles: .srt, .vtt, and plain text with a start time before each line.
 * Pure functions, no React and no browser APIs.
 *
 * Only what somebody says stays, because the learner has to hear it and type it.
 */
import { splitWords } from "./answer";

/** One subtitle, and one line to type. The times are milliseconds from the start of the movie. */
export interface MovieLine {
  start: number;
  end: number;
  text: string;
}

export type Subtitles = { lines: MovieLine[] } | { problem: string };

/** The last line of a plain text has no next line, so nobody knows its end. */
const LAST_LINE_MS = 5000;
/** For a subtitle that ends before it starts. */
const SHORT_LINE_MS = 2000;

/** Most files are UTF-8. Old ones are often in the Windows encoding of Western Europe. */
export function decodeSubtitles(bytes: Uint8Array): string {
  // Notepad calls these two "Unicode".
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** The lines to type, or the place in the file that cannot be read. */
export function readSubtitles(source: string): Subtitles {
  const rows = source.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  const first = rows.findIndex((row) => row.trim() !== "");
  if (first === -1) return { problem: "This file is empty." };

  const read = rows.some((row) => row.includes("-->"))
    ? readCues(rows, rows[first].startsWith("WEBVTT"))
    : readPlainText(rows);
  if ("problem" in read) return read;
  if (read.cues.length === 0) {
    return {
      problem: `Line ${first + 1}: there is no time here. Every subtitle needs a time before its text, for example 0:05.`,
    };
  }
  const lines = toLines(read.cues);
  return lines.length > 0
    ? { lines }
    : { problem: "There is nothing to type in this file. It has only sounds, songs or empty lines." };
}

/** A subtitle as it is in the file, before the cleaning. */
type Cue = MovieLine;
type Cues = { cues: Cue[] } | { problem: string };

const TIME = String.raw`(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})(?:[.,:]\s?(\d{1,3}))?`;
const TIMES = new RegExp(String.raw`^\s*${TIME}\s*-+>\s*${TIME}(?!\d)`);
/** A row that wants to be a time, also when it is damaged. */
const LIKE_TIMES = /-->|^\s*\d+:\d.*->/;
const PLAIN_TIME = new RegExp(String.raw`^\s*[[(]?${TIME}(?![\d:])[\])]?\s*[-–—:]?\s*(.*)$`);

function toMs([hours = "0", minutes, seconds, fraction = "0"]: (string | undefined)[]): number {
  return (
    ((Number(hours) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000 + Math.round(Number(`0.${fraction}`) * 1000)
  );
}

/** .srt and .vtt: a row with two times, and the text under it. */
function readCues(rows: readonly string[], vtt: boolean): Cues {
  const cues: { start: number; end: number; rows: string[] }[] = [];
  /** False between a finished .vtt subtitle and the next time. Comments and styles are there. */
  let inText = false;
  for (const [i, row] of rows.entries()) {
    const text = cues.at(-1)?.rows;
    if (LIKE_TIMES.test(row)) {
      const match = TIMES.exec(row);
      if (!match) return { problem: `Line ${i + 1}: the app cannot read this time: “${row.trim()}”.` };
      // In .srt, every time has its number in the row above.
      if (!vtt && text && /^\s*\d+\s*$/.test(text.at(-1) ?? "")) text.pop();
      const [start, end] = [toMs(match.slice(1, 5)), toMs(match.slice(5, 9))];
      cues.push({ start, end: end > start ? end : start + SHORT_LINE_MS, rows: [] });
      inText = true;
    } else if (vtt && row.trim() === "") {
      inText = false;
    } else if (inText) {
      text?.push(row);
    }
  }
  return { cues: cues.map(({ start, end, rows }) => ({ start, end, text: rows.join("\n") })) };
}

/** "0:05 Hello", or the time in one row and the text in the next. */
function readPlainText(rows: readonly string[]): Cues {
  const cues: { start: number; rows: string[] }[] = [];
  /** The times have their own rows. Then "10:30 is too late" is a text and not a time. */
  let ownRows = false;
  for (const [i, row] of rows.entries()) {
    const match = PLAIN_TIME.exec(row);
    const last = cues.at(-1);
    if (!match || (last && ownRows && match[5] !== "")) {
      last?.rows.push(row);
      continue;
    }
    const start = toMs(match.slice(1, 5));
    if (last && start < last.start) {
      return { problem: `Line ${i + 1}: this time is earlier than the time before it: “${row.trim()}”.` };
    }
    if (!last) ownRows = match[5] === "";
    cues.push({ start, rows: [match[5]] });
  }
  return {
    cues: cues.map(({ start, rows }) => ({
      start,
      end: cues.find((next) => next.start > start)?.start ?? start + LAST_LINE_MS,
      text: rows.join("\n"),
    })),
  };
}

/** Cleans the texts, and gives every moment of the movie at most one line. */
function toLines(cues: readonly Cue[]): MovieLine[] {
  const lines: MovieLine[] = [];
  const spoken = cues
    .map((cue) => ({ ...cue, text: cleanText(cue.text) }))
    .filter(({ text }) => splitWords(text).length > 0)
    .sort((a, b) => a.start - b.start);
  for (const line of spoken) {
    const last = lines.at(-1);
    if (last?.start !== line.start) {
      lines.push(line);
      continue;
    }
    // Some files have the same subtitle two times.
    if (last.text !== line.text) last.text += ` ${line.text}`;
    last.end = Math.max(last.end, line.end);
  }
  return lines.map((line, i) => ({ ...line, end: Math.min(line.end, lines[i + 1]?.start ?? line.end) }));
}

/** <i>, </font>, <v John>, <00:01.500> and {\an8}. But "I <3 you" is a text. */
const TAGS = /<\/?[a-z][^<>]*>|<\d[\d:.]*>|\{[^{}]*\}/gi;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", nbsp: " " };
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g;
/** [door closes] and (sighs), also on two rows. */
const SOUNDS = /\[[^\]]*\]|\([^)]*\)/g;
const NOTES = /[♩♪♫♬]/;

const ADS = [
  /\b(?:https?:\/\/|www\.)\S/i,
  /\b(?:open-?subtitles|addic7ed|subscene|podnapisi|yify)\b/i,
  /\b[\w-]*sub(?:s|titles?)[\w-]*\.(?:com|org|net|info|io|tv|me)\b/i,
  // "Subtitles by …", "Sync & corrections by …", "Captioning sponsored by …"
  /^\W*(?:subtitles?|subs|caption(?:s|ing)|(?:re-?)?sync\w*|correct(?:ed|ions?))\W+(?:(?:and|subtitles?|sync\w*|correct(?:ed|ions?)|edited|created|made|provided|sponsored|translated|downloaded)\W+)*(?:by|from)\b/im,
  /^\W*(?:subtitles?\s*:|downloaded from\b)/im,
  /\bbecome (?:a )?vip member\b|\badvertise your product\b|\brate this subtitle\b/i,
];

/** "JOHN:", "MAN 2:" or "McGRADY'S FATHER:". Not "AT 10:30", and not "Remember:". */
const SPEAKER = /^(?=[^:]*\p{Lu})(?:Ma?c(?=\p{Lu})|[\p{Lu}\p{N}\s.,'’"&#/-]){1,30}:(?!\d)\s*/u;

/** The words of one subtitle on one row, or an empty text when nobody speaks. */
export function cleanText(raw: string): string {
  const text = raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(TAGS, "")
    .replace(/&([a-z]+|#39);/gi, (entity, name: string) => ENTITIES[name.toLowerCase()] ?? entity)
    .replace(INVISIBLE, "")
    .replace(SOUNDS, " ");
  if (ADS.some((ad) => ad.test(text))) return "";
  return withSpaces(withoutSongs(text.split("\n")).flatMap(speakers).map(withoutName).join(" "))
    .replace(/\s+/g, " ")
    // "Hello [laughs], John" must not become "Hello , John".
    .replace(/ ([,;:.!?]+)(?= |$)/g, "$1")
    .trim();
}

/** A song can have its signs only at the start of the first row and at the end of the last one. */
function withoutSongs(rows: readonly string[]): string[] {
  const first = rows.findIndex((row) => NOTES.test(row));
  const last = rows.findLastIndex((row) => NOTES.test(row));
  return rows.filter((_, i) => first === -1 || i < first || i > last);
}

/** "- Hi. - Hello." has two speakers in one row. */
function speakers(row: string): string[] {
  return /^\s*[-–—]/.test(row) ? row.replace(/([.!?…"”])\s+[-–—]\s*(?=\S)/g, "$1\n").split("\n") : [row];
}

/** Without the dash or the name before the text. */
function withoutName(row: string): string {
  // A colon is left alone when its name was in brackets: "[JOHN]: Hi".
  return row.replace(/^[\s>‐‑–—-]+/, "").replace(SPEAKER, "").replace(/^\s*:\s*/, "");
}

/**
 * Words are split at spaces. So "Well...okay" would be one word, and the answer
 * "well okay" would be wrong. The same can happen after a dash, "!" and "?".
 * But "...okay" at the start is one word already.
 */
function withSpaces(text: string): string {
  return text
    .replace(/(?<=[^\s.-])(\.{2,}|…|—|–|-{2,})(?=["'“‘]?[\p{L}\p{N}])/gu, "$1 ")
    .replace(/(?<=\p{L})([!?])(?=\p{L})/gu, "$1 ");
}
