"use client";

import { useId, useState } from "react";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { FileButton } from "@/components/FileButton";
import { UndoBar, type Removed } from "@/components/UndoBar";
import { VoiceHelp } from "@/components/VoiceHelp";
import { useSpeaker, useVoices } from "@/hooks/useSpeaker";
import { useToday } from "@/hooks/useToday";
import { APP_NAME, STORAGE_PREFIX } from "@/lib/app";
import { dayKey } from "@/lib/day";
import { readFile, saveFile } from "@/lib/files";
import { longDay, plural } from "@/lib/format";
import { MOTION, RATE, REPEATS, type Settings } from "@/lib/settings";
import { playSuccess } from "@/lib/sounds";
import { makeBackup, readBackup, type Backup, type SavedData } from "@/lib/transfer";
import { saveExercises, useExercises } from "@/store/exercises";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";
import { useSettings } from "@/store/settings";

/** More than localStorage can hold, so it only stops wrong files. */
const MOST_BYTES = 20_000_000;

const SAMPLE = "This is my voice. Let’s listen, type, recall and write.";

const MOTION_TEXT: Record<(typeof MOTION)[number], string> = {
  system: "Like my computer",
  reduce: "On",
  full: "Off",
};

const change = (settings: Partial<Settings>) => useSettings.setState(settings);

export function SettingsView() {
  const ready = useSavedDataReady();
  if (!ready) return <div aria-busy className="min-h-96" />;
  return (
    <div className="mt-8 animate-open divide-y divide-line border-y border-line">
      <VoiceSetting />
      <SpeedSetting />
      <OtherSettings />
      <Data />
    </div>
  );
}

function Row({ title, about, children }: { title: string; about?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 py-7 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {about && <p className="mt-1 text-pretty text-sm text-paper-soft">{about}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

function VoiceSetting() {
  const { status, voices } = useVoices();
  const chosen = useSettings((settings) => settings.voice);
  const speaker = useSpeaker();
  const known = voices.some((voice) => voice.voiceURI === chosen);

  return (
    <Row title="Voice" about="Voices come from your browser, so every browser has different ones.">
      {status === "loading" && <p className="text-paper-soft">Looking for voices…</p>}
      {status === "none" && (
        <div className="text-sm leading-relaxed text-paper-soft">
          <p className="font-semibold text-paper">This browser has no English voice.</p>
          <VoiceHelp />
        </div>
      )}
      {status === "ready" && (
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Voice"
            value={known ? chosen! : ""}
            onChange={(event) => change({ voice: event.target.value || null })}
            className="h-11 min-w-0 max-w-full rounded-lg border-r-12 border-transparent bg-ink-raised pl-4 pr-2 text-paper hover:bg-ink-high"
          >
            <option value="">Best voice ({voices[0].name})</option>
            {voices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name}
              </option>
            ))}
          </select>
          <Button onClick={() => (speaker.reading?.speaking ? speaker.stop() : speaker.play(SAMPLE))}>
            {speaker.reading?.speaking ? "Stop" : "Listen"}
          </Button>
          {speaker.failed && (
            <p role="status" className="text-sm text-bad">
              This voice did not play. Choose another one.
            </p>
          )}
        </div>
      )}
    </Row>
  );
}

function SpeedSetting() {
  const rate = useSettings((settings) => settings.rate);
  const id = useId();
  return (
    <Row title="Speed" about="How fast the voice speaks. 1x is normal speed.">
      <div className="flex max-w-md items-center gap-4">
        <label htmlFor={id} className="sr-only">
          Speed
        </label>
        <input
          id={id}
          type="range"
          {...RATE}
          value={rate}
          onChange={(event) => change({ rate: Number(event.target.value) })}
          className="slider h-11 flex-1 rounded-lg"
        />
        <output htmlFor={id} className="w-14 text-right text-lg font-semibold tabular-nums">
          {rate.toFixed(2)}x
        </output>
      </div>
    </Row>
  );
}

function OtherSettings() {
  const { repeats, sounds, motion } = useSettings();
  return (
    <>
      <Row title="Audio repeats" about="How many times every word and sentence is read.">
        <Choice
          label="Audio repeats"
          hideLabel
          value={repeats}
          options={REPEATS.map((value) => ({ value, label: String(value) }))}
          onChange={(repeats) => change({ repeats })}
        />
      </Row>
      <Row title="Sounds" about="Soft sounds for keys, right answers and mistakes.">
        <Choice
          label="Sounds"
          hideLabel
          value={sounds ? "on" : "off"}
          options={[
            { value: "on", label: "On" },
            { value: "off", label: "Off" },
          ]}
          onChange={(value) => {
            change({ sounds: value === "on" });
            if (value === "on") playSuccess(1);
          }}
        />
      </Row>
      <Row title="Reduce motion" about="On: things do not jump or slide.">
        <Choice
          label="Reduce motion"
          hideLabel
          value={motion}
          options={MOTION.map((value) => ({ value, label: MOTION_TEXT[value] }))}
          onChange={(motion) => change({ motion })}
        />
      </Row>
    </>
  );
}

/** For example "12 finished rounds, 4 sentences, 9 items in review, 2 exercises". */
function contentOf({ progress, exercises }: Pick<Backup, "progress" | "exercises">): string {
  return [
    plural(progress.sessions.length, "finished round"),
    plural(progress.writings.length, "sentence"),
    `${plural(Object.keys(progress.cards).length, "item")} in review`,
    exercises && plural(exercises.length, "exercise"),
  ]
    .filter(Boolean)
    .join(", ");
}

const savedNow = (): SavedData => ({
  progress: useProgress.getState(),
  settings: useSettings.getState(),
  exercises: useExercises.getState().exercises,
});

/** Replaces everything. The answer is false when the browser could not save all of it. */
function putAll({ progress, settings, exercises }: Omit<Backup, "exportedAt">): boolean {
  return (
    (exercises === null || saveExercises(() => exercises)) &&
    useProgress.setState(progress, true) !== false &&
    useSettings.setState(settings, true) !== false
  );
}

/** Export and import. An import replaces everything, so it asks first. */
function Data() {
  const today = useToday();
  const progress = useProgress();
  const exercises = useExercises((state) => state.exercises);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [replaced, setReplaced] = useState<Removed | null>(null);

  async function open(file: File) {
    const read = await readFile(file, MOST_BYTES);
    const result = "text" in read ? readBackup(read.text) : read;
    setBackup("backup" in result ? result.backup : null);
    setProblem("problem" in result ? result.problem : null);
    setReplaced(null);
  }

  function replace(next: Backup) {
    const before = savedNow();
    setBackup(null);
    if (putAll(next)) {
      setReplaced({ text: "Your progress is imported.", undo: () => putAll(before) });
    } else {
      putAll(before);
      setProblem("This browser has no room for this file, so nothing changed.");
    }
  }

  const savedOn = backup?.exportedAt ? dayKey(new Date(backup.exportedAt)) : null;
  return (
    <Row
      title="Your progress"
      about={`${APP_NAME} saves everything in this browser only. Export a file to keep a copy, or to move to another browser. Your own exercises are in it too.`}
    >
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => saveFile(`${STORAGE_PREFIX}-${dayKey()}.json`, makeBackup(savedNow(), new Date()))}>
          Export progress
        </Button>
        <FileButton onFile={open}>Import progress</FileButton>
      </div>
      <div role="status">
        {problem && <p className="mt-4 font-medium text-bad">{problem}</p>}
        {backup && (
          <div className="mt-5 max-w-xl animate-open rounded-2xl bg-ink-raised p-5">
            <h3 className="font-semibold">Replace your progress with this file?</h3>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-paper-soft">The file{savedOn && `, from ${longDay(savedOn, today)}`}</dt>
                <dd>{contentOf(backup)}</dd>
              </div>
              <div>
                <dt className="text-paper-soft">This browser now</dt>
                <dd>{contentOf({ progress, exercises })}</dd>
              </div>
            </dl>
            {backup.exercises === null && exercises.length > 0 && (
              <p className="mt-3 text-sm text-paper-soft">This is an old file without exercises, so yours stay.</p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Button kind="main" onClick={() => replace(backup)}>
                Replace
              </Button>
              <Button kind="onCard" onClick={() => setBackup(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
      <UndoBar removed={replaced} onClose={() => setReplaced(null)} />
    </Row>
  );
}
