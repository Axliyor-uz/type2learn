import type { Lesson, LessonPage, Mode, MovieMode, PracticeMode, Topic } from "./types";

interface PageInfo {
  name: string;
  short: string;
  about: string;
}

export const MODE_INFO: Record<Mode, PageInfo> = {
  "level-1": {
    name: "Level 1",
    short: "Copy",
    about: "See the English text and copy it while you listen.",
  },
  "level-2": {
    name: "Level 2",
    short: "First letters",
    about: "Listen, and see the Uzbek and the first letter of each word.",
  },
  "level-3": {
    name: "Level 3",
    short: "Listen only",
    about: "Only listen, then type everything you hear.",
  },
  translate: {
    name: "Translate",
    short: "From Uzbek",
    about: "See the Uzbek and write the English. No audio before the answer.",
  },
  write: {
    name: "Write",
    short: "Your sentences",
    about: "Use words from the lesson in your own sentences.",
  },
};

const LEARN_INFO: Record<Topic, PageInfo> = {
  words: { name: "Learn", short: "See the words", about: "See the new words with pictures, and listen to them." },
  grammar: { name: "Learn", short: "See the rule", about: "See the rule in a picture, then answer a few short questions." },
};

/** Learn or a mode. The first page of a grammar lesson has another text. */
export function pageInfo({ learn }: Pick<Lesson, "learn">, page: LessonPage): PageInfo {
  return page === "learn" ? LEARN_INFO[learn ? "grammar" : "words"] : MODE_INFO[page];
}

/** The levels in a movie. There is no Uzbek text, and the movie waits after every line. */
export const MOVIE_ABOUT: Record<MovieMode, string> = {
  "level-1": "See every line on the screen and copy it.",
  "level-2": "Listen, and see only the first letter of each word.",
  "level-3": "Only listen, then type everything you hear.",
};

/** What the learner sees and hears, and how the answer is typed. */
export interface ModeRules {
  prompt: "english" | "uzbek" | "audio";
  /** One field per word, or one free text box. */
  input: "words" | "text";
  firstLetters: boolean;
  /** Is the audio free to play before the answer is right? */
  audioFirst: boolean;
  /** Accept the other translations and short forms, not only `english`. */
  otherAnswers: boolean;
}

const RULES: Record<PracticeMode, ModeRules> = {
  "level-1": { prompt: "english", input: "words", firstLetters: false, audioFirst: true, otherAnswers: false },
  "level-2": { prompt: "uzbek", input: "words", firstLetters: true, audioFirst: true, otherAnswers: false },
  "level-3": { prompt: "audio", input: "text", firstLetters: false, audioFirst: true, otherAnswers: false },
  translate: { prompt: "uzbek", input: "text", firstLetters: false, audioFirst: false, otherAnswers: true },
};

/**
 * Level 3 is impossible without a voice, so it shows the Uzbek text then, and
 * every correct translation counts.
 */
export function rulesFor(mode: PracticeMode, hasVoice: boolean): ModeRules {
  if (mode === "level-3" && !hasVoice) {
    return { ...RULES["level-3"], prompt: "uzbek", otherAnswers: true };
  }
  return RULES[mode];
}
