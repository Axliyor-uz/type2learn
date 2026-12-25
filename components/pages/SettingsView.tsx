"use client";

import { useId, useState } from "react";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { FileButton } from "@/components/FileButton";
import { VoiceHelp } from "@/components/VoiceHelp";
import { useSpeaker, useVoices } from "@/hooks/useSpeaker";
import { APP_NAME, STORAGE_PREFIX } from "@/lib/app";
import { dayKey } from "@/lib/day";
import { readFile, saveFile } from "@/lib/files";
import { MOTION, RATE, REPEATS, type Settings } from "@/lib/settings";
import { playSuccess } from "@/lib/sounds";
import { makeBackup, readBackup, type Backup } from "@/lib/transfer";
import { useSavedDataReady } from "@/store/hydration";
import { useSettings } from "@/store/settings";
import { CloudSaving } from "./CloudSaving";
import { Comparison, savedNow, useReplaceProgress } from "./ReplaceProgress";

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
      <Row title="Firebase" about="Save a copy online, and load it on another computer. You sign in with Google.">
        <CloudSaving />
      </Row>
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

/** Export and import. An import replaces everything, so it asks first. */
function Data() {
  const [backup, setBackup] = useState<Backup | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { replace, forgetUndo, undoBar } = useReplaceProgress(setProblem, "Your progress is imported.");

  async function open(file: File) {
    const read = await readFile(file, MOST_BYTES);
    const result = "text" in read ? readBackup(read.text) : read;
    setBackup("backup" in result ? result.backup : null);
    setProblem("problem" in result ? result.problem : null);
    forgetUndo();
  }

  return (
    <Row
      title="Your progress"
      about={`${APP_NAME} saves everything in this browser. Export a file to keep a copy, or to move to another browser. Your own exercises are in it too.`}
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
          <Comparison
            question="Replace your progress with this file?"
            source="The file"
            backup={backup}
            replaceLabel="Replace"
            onReplace={() => {
              setBackup(null);
              replace(backup);
            }}
            onCancel={() => setBackup(null)}
          />
        )}
      </div>
      {undoBar}
    </Row>
  );
}
