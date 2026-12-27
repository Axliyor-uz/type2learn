"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Selector } from "@astryxdesign/core/Selector";
import { Slider } from "@astryxdesign/core/Slider";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Choice } from "@/components/Choice";
import { FileButton } from "@/components/FileButton";
import { VoiceHelp } from "@/components/VoiceHelp";
import { useSpeaker, useVoices } from "@/hooks/useSpeaker";
import { useTouch } from "@/hooks/useTouch";
import { APP_NAME, STORAGE_PREFIX } from "@/lib/app";
import { dayKey } from "@/lib/day";
import { readFile, saveFile } from "@/lib/files";
import { MOTION, RATE, REPEATS, type Settings } from "@/lib/settings";
import { playSuccess } from "@/lib/sounds";
import { makeBackup, readBackup, type Backup } from "@/lib/transfer";
import { useSavedDataReady } from "@/store/hydration";
import { useSettings } from "@/store/settings";
import { Comparison, savedNow, useReplaceProgress } from "./ReplaceProgress";

/** More than localStorage can hold, so it only stops wrong files. */
const MOST_BYTES = 20_000_000;

/** The value in the list when the learner did not choose a voice. */
const BEST_VOICE = "best";

const SAMPLE = "This is my voice. Let’s listen, type, recall and write.";

const motionText = (motion: (typeof MOTION)[number], touch: boolean) =>
  ({ system: touch ? "Like this device" : "Like my computer", reduce: "On", full: "Off" })[motion];

const change = (settings: Partial<Settings>) => useSettings.setState(settings);

export function SettingsView() {
  const ready = useSavedDataReady();
  if (!ready) return <div aria-busy className="min-h-96" />;
  return (
    <div className="mt-8 animate-open">
      <div className="divide-y divide-line border-y border-line">
        <VoiceSetting />
        <SpeedSetting />
        <OtherSettings />
        <Data />
      </div>
      <Credit />
    </div>
  );
}

/** The licence of the pictures wants their name, a link, and what is different. */
function Credit() {
  const link = "underline decoration-line underline-offset-4 transition-colors hover:text-paper";
  return (
    <p className="mt-6 text-pretty text-sm text-paper-soft">
      Pictures:{" "}
      <a href="https://openmoji.org" className={link}>
        OpenMoji
      </a>
      ,{" "}
      <a href="https://creativecommons.org/licenses/by-sa/4.0/" className={link}>
        CC BY-SA 4.0
      </a>
      . Their black lines are dark blue here.
    </p>
  );
}

function Row({ title, about, children }: { title: string; about?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 py-7 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {about && <p className="mt-1 text-pretty text-sm text-paper-soft">{about}</p>}
      </div>
      {/* The name of a voice can be longer than the screen of a phone. */}
      <div className="min-w-0">{children}</div>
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
          <Selector
            label="Voice"
            isLabelHidden
            width="100%"
            containerClassName="min-w-0 max-w-[22.5rem] flex-1 basis-60"
            value={known ? chosen! : BEST_VOICE}
            options={[
              { value: BEST_VOICE, label: `Best voice (${voices[0].name})` },
              ...voices.map((voice) => ({ value: voice.voiceURI, label: voice.name })),
            ]}
            onChange={(voice) => change({ voice: voice === BEST_VOICE ? null : voice })}
          />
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
  return (
    <Row title="Speed" about="How fast the voice speaks. 1x is normal speed.">
      <Slider
        label="Speed"
        isLabelHidden
        containerClassName="max-w-md"
        {...RATE}
        value={rate}
        valueDisplay="text"
        formatValue={(value) => `${value.toFixed(2)}x`}
        // Steps of 0.05 are not exact in a computer.
        onChange={(value: number) => change({ rate: Number(value.toFixed(2)) })}
      />
    </Row>
  );
}

function OtherSettings() {
  const { repeats, sounds, motion } = useSettings();
  const touch = useTouch();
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
          options={MOTION.map((value) => ({ value, label: motionText(value, touch) }))}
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
      about={`${APP_NAME} saves everything in this browser. Export a file to keep a copy, or to move to another browser. Your own exercises and the lines of your movies are in it too. You can also save online on the Account page.`}
    >
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => saveFile(`${STORAGE_PREFIX}-${dayKey()}.json`, makeBackup(savedNow(), new Date()))}>
          Export progress
        </Button>
        <FileButton onFile={open}>Import progress</FileButton>
      </div>
      <div role="status">
        {problem && <Banner status="error" title={problem} className="mt-4 max-w-xl" />}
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
