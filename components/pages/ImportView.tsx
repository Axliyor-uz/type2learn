"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { CopyButton } from "@/components/CopyButton";
import { FileButton } from "@/components/FileButton";
import { useLessons } from "@/components/LessonsProvider";
import { SmallButton, SmallLink } from "@/components/SmallButton";
import { UndoBar, type Removed } from "@/components/UndoBar";
import { useKeys } from "@/hooks/useKeys";
import { aiPrompt, isPrompt, problemsForAi, WORDS_PER_EXERCISE } from "@/lib/ai-prompt";
import { openExerciseLink } from "@/lib/exercise-link";
import {
  exerciseFileName,
  exerciseText,
  putExercise,
  removeExercise,
  renameExercise,
  restoreExercise,
  withFreeId,
} from "@/lib/exercises";
import { readFile, saveFile } from "@/lib/files";
import { MOST_CHARACTERS, readLesson, type LessonFile, type Problem } from "@/lib/lesson-file";
import { firstWords, practiceHref, sizeOf } from "@/lib/lessons";
import { saveExercises, useExercises } from "@/store/exercises";
import { useSavedDataReady } from "@/store/hydration";

const MOST_PROBLEMS = 10;
const NOT_SAVED = "This browser could not save it, so nothing changed. Its storage is full or turned off.";

export function ImportView() {
  const ready = useSavedDataReady();
  const [removed, setRemoved] = useState<Removed | null>(null);
  if (!ready) return <div aria-busy className="min-h-96" />;
  return (
    <div className="mt-8 animate-open">
      <NewExercise onImport={() => setRemoved(null)} />
      <YourExercises onRemove={setRemoved} />
      <UndoBar removed={removed} onClose={() => setRemoved(null)} />
    </div>
  );
}

/** The text box, and next to it what the app found in the text. */
function NewExercise({ onImport }: { onImport: () => void }) {
  const [source, setSource] = useState("");
  /** Everything from the last text. It can have more than one exercise. */
  const [imported, setImported] = useState<readonly LessonFile[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  /** With the cursor in the box, keys write text and do not press buttons. */
  const [writing, setWriting] = useState(false);
  const check = useMemo(() => (source.trim() === "" ? null : readLesson(source)), [source]);

  function change(text: string) {
    setSource(text);
    setImported([]);
    setProblem(null);
  }

  async function open(file: File) {
    const result = await readFile(file, MOST_CHARACTERS);
    change("text" in result ? result.text : "");
    if ("problem" in result) setProblem(result.problem);
  }

  function save(file: LessonFile) {
    if (!saveExercises((exercises) => putExercise(exercises, file))) return setProblem(NOT_SAVED);
    setSource(check?.rest ?? "");
    setImported([...imported, file]);
    setProblem(null);
    onImport();
  }

  // Ctrl+V works on the whole page, so the box needs no click first.
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    if (event.target instanceof Element && event.target.closest("input, textarea")) return;
    const text = event.clipboardData?.getData("text");
    if (text) change(text);
  });
  useEffect(() => {
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  // A link from an AI app, which made the exercise with the MCP server.
  const showLinked = useEffectEvent((result: { text: string } | { problem: string }) => {
    window.history.replaceState(null, "", window.location.pathname);
    change("text" in result ? result.text : "");
    if ("problem" in result) setProblem(result.problem);
  });
  useEffect(() => {
    let gone = false;
    const look = async () => {
      const result = await openExerciseLink(window.location.hash);
      if (!gone && result) showLinked(result);
    };
    void look();
    window.addEventListener("hashchange", look);
    return () => {
      gone = true;
      window.removeEventListener("hashchange", look);
    };
  }, []);

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
      <div>
        <TextArea
          label="Your exercise as JSON"
          isLabelHidden
          placeholder="Paste the exercise here (Ctrl + V)"
          value={source}
          onChange={change}
          onFocus={() => setWriting(true)}
          onBlur={() => setWriting(false)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            const file = event.dataTransfer.files[0];
            if (!file) return;
            // Without this, the browser leaves the page and shows the file.
            event.preventDefault();
            void open(file);
          }}
          hasSpellCheck={false}
          autoComplete="off"
          controlClassName="[&_textarea]:h-[27rem] [&_textarea]:font-mono [&_textarea]:text-sm [&_textarea]:leading-relaxed [&_textarea]:caret-crest"
        />
        <div className="mt-4 flex flex-wrap gap-3">
          <FileButton onFile={open}>Open a file</FileButton>
          {source !== "" && <Button onClick={() => change("")}>Clear</Button>}
        </div>
      </div>
      <div aria-live="polite">
        {problem && <Banner status="error" title={problem} className="mb-6" />}
        {check !== null && imported.length > 0 && (
          <p className="mb-6 text-pretty text-paper-soft">
            “{imported.at(-1)!.title}” is imported. Your text has one more exercise:
          </p>
        )}
        {check === null ? (
          imported.length > 0 ? (
            <Imported files={imported} showKeys={!writing} />
          ) : (
            <AskAi showKeys={!writing} />
          )
        ) : isPrompt(source) || !source.includes("{") ? (
          <NoExercise source={source} showKeys={!writing} />
        ) : "problems" in check ? (
          <Problems problems={check.problems} showKeys={!writing} />
        ) : (
          <Preview
            // A new one for each exercise, so the second Enter of a double press does not import the next one.
            key={imported.length}
            waitMs={imported.length > 0 ? 500 : 0}
            file={check.file}
            notUsed={check.notUsed}
            showKeys={!writing}
            onSave={save}
          />
        )}
      </div>
    </div>
  );
}

/** How to make an exercise from new words. */
function AskAi({ showKeys }: { showKeys: boolean }) {
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">Make an exercise from your new words</h2>
      <p className="mt-2 text-pretty text-paper-soft">
        An AI writes it for you. Every word gets its own sentence. Then come sentences that mix your words, and a short
        story at the end.
      </p>
      <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-pretty marker:text-paper-faint">
        <li>Copy the prompt and paste it in an AI chat.</li>
        <li>Add your new words at the end, for example 40 or 100 words. Send it.</li>
        <li>Copy the answer and paste it on this page.</li>
        <li>One answer has {WORDS_PER_EXERCISE} words. Write “next” in the chat to get the next {WORDS_PER_EXERCISE}.</li>
      </ol>
      <Prompt words="" showKeys={showKeys}>
        Copy the prompt
      </Prompt>
    </section>
  );
}

/** The text is no exercise: maybe the new words, or the prompt before it went to the AI. */
function NoExercise({ source, showKeys }: { source: string; showKeys: boolean }) {
  const prompt = isPrompt(source);
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">
        {prompt ? "This is the prompt, not the answer" : "Are these your new words?"}
      </h2>
      <p className="mt-2 text-pretty text-paper-soft">
        {prompt
          ? "Paste it in an AI chat, and add your new words at the end. Then copy the answer and paste it here."
          : "This text is not an exercise yet. Copy the prompt with these words and paste it in an AI chat. Then copy the answer and paste it here."}
      </p>
      {!prompt && (
        <Prompt words={source} showKeys={showKeys}>
          Copy the prompt with these words
        </Prompt>
      )}
    </section>
  );
}

/** The whole text is there to read. It scrolls, because it is long. */
function Prompt({ words, showKeys, children }: { words: string; showKeys: boolean; children: string }) {
  const prompt = aiPrompt(words);
  return (
    <div className="mt-5">
      <CopyButton text={prompt} showKey={showKeys}>
        {children}
      </CopyButton>
      <pre
        tabIndex={0}
        role="region"
        aria-label="The prompt"
        className="mt-5 max-h-72 overflow-y-auto whitespace-pre-wrap break-words border-l-2 border-line pl-4 pr-2 font-mono text-xs leading-relaxed text-paper-soft"
      >
        {prompt}
      </pre>
    </div>
  );
}

function Problems({ problems, showKeys }: { problems: readonly Problem[]; showKeys: boolean }) {
  const more = problems.length - MOST_PROBLEMS;
  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-tight text-bad">
        {problems.length === 1 ? "There is a problem" : `There are ${problems.length} problems`}
      </h2>
      <p className="mt-1 text-paper-soft">Nothing is imported. Change the text, and it is checked again.</p>
      <ul className="mt-5 space-y-3">
        {problems.slice(0, MOST_PROBLEMS).map(({ where, what }, i) => (
          <li key={i} className="border-l-2 border-bad pl-4">
            {where && <b className="block font-semibold">{where}</b>}
            <span className="break-words text-paper-soft">{what}</span>
          </li>
        ))}
      </ul>
      {more > 0 && <p className="mt-4 text-paper-soft">And {more} more.</p>}
      {/* A problem without a place is about the whole text, for example the wrong file. */}
      {problems[0].where && (
        <div className="mt-6 border-t border-line pt-5">
          <p className="mb-3 text-pretty text-paper-soft">
            Is it from an AI? Send it the problems, and paste the new answer here.
          </p>
          <CopyButton text={problemsForAi(problems)} showKey={showKeys}>
            Copy the problems
          </CopyButton>
        </div>
      )}
    </section>
  );
}

/** What is in the text. When the id is not free, it asks what to do. */
function Preview({
  file,
  notUsed,
  showKeys,
  waitMs,
  onSave,
}: {
  file: LessonFile;
  notUsed: readonly string[];
  showKeys: boolean;
  waitMs: number;
  onSave: (file: LessonFile) => void;
}) {
  const lessons = useLessons();
  const same = lessons.find(({ id }) => id === file.id);
  const save = () => onSave(file);
  const keepBoth = () => onSave(withFreeId(file, new Set(lessons.map(({ id }) => id))));
  useKeys(same ? { r: save, k: keepBoth } : { Enter: save }, waitMs);

  return (
    <Card padding={6}>
      <p className="text-sm font-semibold text-good">This exercise is ready</p>
      <h2 className="mt-2 text-balance break-words text-3xl font-semibold tracking-tight">{file.title}</h2>
      <p className="mt-2">
        English level {file.level}, {sizeOf(file)}
      </p>
      <p className="mt-1 text-pretty break-words font-lesson text-lg leading-snug text-paper-soft">
        {firstWords(file.items)}
      </p>
      {notUsed.length > 0 && (
        <p className="mt-4 text-pretty text-sm text-paper-soft">
          The app does not know {notUsed.length === 1 ? "this field" : "these fields"} and does not use{" "}
          {notUsed.length === 1 ? "it" : "them"}: {notUsed.map((name) => `“${name}”`).join(", ")}.
        </p>
      )}
      {same && (
        <div className="mt-5 border-t border-line pt-5">
          <h3 className="text-pretty font-semibold">
            {same.imported ? "You already have" : `The lesson “${same.title}” already has`} the id “{file.id}”
          </h3>
          <p className="mt-1 text-pretty text-sm text-paper-soft">
            {same.imported
              ? `It is “${same.title}”, with ${sizeOf(same)}. If you replace it, you keep your progress for the words that stay.`
              : "If you replace it, you can delete your exercise later, and the lesson comes back."}
          </p>
        </div>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        {same ? (
          <>
            <Button kind="main" shortcut={showKeys ? "R" : undefined} onClick={save}>
              Replace
            </Button>
            <Button shortcut={showKeys ? "K" : undefined} onClick={keepBoth}>
              Keep both
            </Button>
          </>
        ) : (
          <Button kind="main" shortcut={showKeys ? "Enter" : undefined} onClick={save}>
            Import
          </Button>
        )}
      </div>
    </Card>
  );
}

function Imported({ files, showKeys }: { files: readonly LessonFile[]; showKeys: boolean }) {
  const router = useRouter();
  const [first, ...others] = files;
  const href = practiceHref({ id: first.id, imported: true }, "level-1");
  useKeys({ Enter: () => router.push(href) }, 500);
  return (
    <Card padding={6} className="animate-open">
      <p className="text-sm font-semibold text-good">Imported</p>
      <h2 className="mt-2 text-balance break-words text-3xl font-semibold tracking-tight">{first.title}</h2>
      {others.length > 0 && <p className="mt-1 break-words">and {others.map((file) => file.title).join(", ")}</p>}
      <p className="mt-2 text-pretty text-paper-soft">
        {others.length > 0 ? "They are" : "It is"} on the Lessons page now, with every level and mode. You can paste the
        next exercise here.
      </p>
      <ButtonLink href={href} kind="main" shortcut={showKeys ? "Enter" : undefined} className="mt-6">
        Open Level 1
      </ButtonLink>
    </Card>
  );
}

function YourExercises({ onRemove }: { onRemove: (removed: Removed) => void }) {
  const exercises = useExercises((state) => state.exercises);
  const [renaming, setRenaming] = useState<string | null>(null);
  if (exercises.length === 0) return null;

  function remove(file: LessonFile) {
    const place = exercises.indexOf(file);
    saveExercises((now) => removeExercise(now, file.id));
    onRemove({
      text: `“${file.title}” is deleted.`,
      undo: () => saveExercises((now) => restoreExercise(now, file, place)),
    });
  }

  return (
    <section className="mt-14">
      <h2 className="font-semibold">Your exercises</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {exercises.map((file) => (
          <li key={file.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
            {renaming === file.id ? (
              <Rename file={file} onClose={() => setRenaming(null)} />
            ) : (
              <>
                <div className="min-w-0 flex-1 basis-72">
                  <h3 className="break-words text-lg font-semibold leading-snug">{file.title}</h3>
                  <p className="mt-0.5 break-words text-sm text-paper-soft">
                    {file.level}, {sizeOf(file)}, id: {file.id}
                  </p>
                </div>
                <div className="-mx-3 flex flex-wrap text-sm text-paper-soft">
                  <SmallLink label={`Practise “${file.title}”`} href={practiceHref({ id: file.id, imported: true }, "level-1")}>
                    Practise
                  </SmallLink>
                  <SmallButton label={`Rename “${file.title}”`} onClick={() => setRenaming(file.id)}>
                    Rename
                  </SmallButton>
                  <SmallButton
                    label={`Export “${file.title}”`}
                    onClick={() => saveFile(exerciseFileName(file), exerciseText(file))}
                  >
                    Export
                  </SmallButton>
                  <SmallButton label={`Delete “${file.title}”`} onClick={() => remove(file)}>
                    Delete
                  </SmallButton>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Rename({ file, onClose }: { file: LessonFile; onClose: () => void }) {
  const [title, setTitle] = useState(file.title);
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const name = title.trim();
  useEffect(() => field.current?.select(), []);

  function save() {
    if (name === "") return;
    if (saveExercises((exercises) => renameExercise(exercises, file.id, name))) onClose();
    else setFailed(true);
  }

  return (
    <div className="flex w-full flex-wrap gap-3">
      <TextInput
        ref={field}
        label="New name"
        isLabelHidden
        value={title}
        onChange={setTitle}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") {
            event.preventDefault();
            save();
          } else if (event.key === "Escape") {
            onClose();
          }
        }}
        autoComplete="off"
        containerClassName="min-w-0 flex-1 basis-72"
      />
      <Button kind="main" shortcut="Enter" onClick={save} disabled={name === ""}>
        Save
      </Button>
      <Button shortcut="Esc" onClick={onClose}>
        Cancel
      </Button>
      {failed && (
        <p role="alert" className="w-full text-sm text-bad">
          {NOT_SAVED}
        </p>
      )}
    </div>
  );
}
