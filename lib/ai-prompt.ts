/** Texts for an AI chat, which turns the learner's new words into exercises. */
import { exerciseText } from "./exercises";
import { problemText, type LessonFile, type Problem } from "./lesson-file";

/**
 * One exercise is one part of a long list. More words make a very long round, and
 * many AI chats stop in the middle of a very long answer.
 */
export const WORDS_PER_EXERCISE = 20;

/** Shows the format in the prompt. */
export const PROMPT_EXAMPLE: LessonFile = {
  version: 1,
  id: "project-words-1",
  title: "Project words 1",
  level: "B1",
  items: [
    {
      word: "deadline",
      partOfSpeech: "noun",
      ipa: "/ˈdedlaɪn/",
      uzbek: "topshirish muddati",
      sentence: "The deadline for this project is Friday.",
      sentenceUzbek: "Bu loyihaning topshirish muddati juma kuni.",
      formInSentence: "deadline",
      note: "Use 'the deadline for' before a task.",
      acceptedSentences: ["Friday is the deadline for this project."],
    },
    {
      word: "launch",
      partOfSpeech: "verb",
      ipa: "/lɔːntʃ/",
      uzbek: "ishga tushirmoq",
      sentence: "Our small team launched the app in three months.",
      sentenceUzbek: "Kichik jamoamiz ilovani uch oyda ishga tushirdi.",
      formInSentence: "launched",
      note: "We launch a new app, a website or a product.",
    },
  ],
  mixedSentences: [
    {
      sentence: "We launched the app two days before the deadline.",
      sentenceUzbek: "Biz ilovani muddatidan ikki kun oldin ishga tushirdik.",
      acceptedSentences: ["Two days before the deadline, we launched the app."],
    },
  ],
};

const FENCE = "```";
const FIRST_LINE = "I speak Uzbek and I am learning English. My level is about B1.";

/** How to write a good exercise. The MCP server gives these rules to an AI app too. */
export const WRITING_RULES = `# items: every word with its own sentence
- word: the basic form, without "to", "a" or "the".
- partOfSpeech: for example noun, verb, phrasal verb, adjective, adverb or expression.
- ipa: British pronunciation between slashes.
- uzbek: a short translation, with the meaning from the sentence.
- sentence: one natural sentence of 5 to 10 words. The new word is the only difficult word in it.
- sentenceUzbek: a natural translation, not word for word.
- formInSentence: the new word exactly as it is in the sentence, for example "launched" for "launch". Keep a phrase together: "hand in my essay", not "hand my essay in".
- note: one short tip in simple English, for example a typical partner word, the right preposition or a typical mistake.
- acceptedSentences: 1 to 3 other correct English translations of sentenceUzbek. Leave it out if there are none.

# mixedSentences: my new words together
Here I meet every new word again. Each sentence has 8 to 14 words, and it uses 2 or more of my new words. The fields are sentence, sentenceUzbek and acceptedSentences, as above. The app shows each sentence when I know all of its words, so keep this order:
1. For every group of 5 items, in the order of the items: 2 sentences with words from this group, mixed with words from the groups before it.
2. At the end: a short story in 4 sentences, with as many of my new words as possible.
Every new word must be in at least one mixed sentence. From the second exercise on, also mix in some words from the exercises before.

# Rules for all sentences
- Start easy, and get a little harder.
- Use different tenses, questions and negative sentences. Do not start every sentence with "I".
- I also hear the sentences without the text. So write numbers as words, and use no names of people, no abbreviations, no brackets and no quotation marks.
- Write correct, natural Uzbek in Latin script.`;

const PROMPT = `${FIRST_LINE} I practise with an app: I listen to words and sentences, and I type them. Please make exercises for this app from my new words. The words are at the end of this message. If there are no words, ask me for them.

# How to work
- Make one exercise from the first ${WORDS_PER_EXERCISE} words. Answer only with its JSON, in one ${FENCE}json code block, and stop.
- When I write "next", make a new exercise from the next ${WORDS_PER_EXERCISE} words, until all words are used. If only 1 to 5 words would be left, take them too.
- Every word gets its own item. Do not leave out a word, and do not shorten the JSON with "..." or a comment.
- If there is a translation next to a word, use this meaning. Correct spelling mistakes in my words.

${WRITING_RULES}

# Format
Use exactly the fields from this short example. version is always 1. id and title are new for every exercise: the topic and a number. id has only a-z, 0-9 and "-". level is A2, B1 or B2.

${FENCE}json
${exerciseText(PROMPT_EXAMPLE)}${FENCE}

Before you answer, check that the JSON is valid, that no word is missing, and that every formInSentence is really in its sentence.

# My new words
`;

/** Ends with the words. Without them, the learner adds the words in the chat. */
export function aiPrompt(words = ""): string {
  const list = words.trim();
  return list ? `${PROMPT}${list}\n` : PROMPT;
}

/** The prompt has a small exercise in it, but it is not the answer of the AI. */
export function isPrompt(text: string): boolean {
  return text.includes(FIRST_LINE);
}

/** What to write back when the exercise from the AI has mistakes. */
export function problemsForAi(problems: readonly Problem[]): string {
  return [
    "My app cannot import this JSON:",
    ...problems.slice(0, 30).map((problem) => `- ${problemText(problem)}`),
    `Please correct it, and send the complete JSON again in one ${FENCE}json code block.`,
  ].join("\n");
}
