"use client";

import { TextArea } from "@astryxdesign/core/TextArea";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { Highlighted } from "@/components/Highlighted";
import { RATING_TEXT, RatingButtons } from "@/components/RatingButtons";
import { SmallButton } from "@/components/SmallButton";
import { UndoBar, type Removed } from "@/components/UndoBar";
import { useToday } from "@/hooks/useToday";
import { dayKey } from "@/lib/day";
import { longDay, plural } from "@/lib/format";
import { editWriting, removeWriting, restoreWriting, type WritingEntry } from "@/lib/progress";
import type { DayKey } from "@/lib/types";
import { markExpression } from "@/lib/writing";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";

export function WritingView() {
  const ready = useSavedDataReady();
  const today = useToday();
  if (!ready) return <div aria-busy className="min-h-96" />;
  return <Writing today={today} />;
}

function Writing({ today }: { today: DayKey }) {
  const writings = useProgress((progress) => progress.writings);
  const [removed, setRemoved] = useState<Removed | null>(null);

  function remove(entry: WritingEntry) {
    useProgress.setState((progress) => removeWriting(progress, entry.id));
    setRemoved({
      text: "Your sentence is deleted.",
      undo: () => useProgress.setState((progress) => restoreWriting(progress, entry)),
    });
  }

  return (
    <div className="animate-open">
      {writings.length === 0 ? (
        <div className="mt-10 border-t border-line pt-8">
          <h2 className="text-2xl font-semibold">No sentences yet</h2>
          <p className="mt-2 max-w-[52ch] text-paper-soft">
            Open a lesson and choose Write. You get three words, and you write a sentence with each.
          </p>
          <ButtonLink href="/lessons" kind="main" className="mt-6">
            Choose a lesson
          </ButtonLink>
        </div>
      ) : (
        <>
          <p className="mt-8 text-sm text-paper-soft">{plural(writings.length, "sentence")}, the newest first</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {[...writings].reverse().map((entry) => (
              <li key={entry.id} className="py-6">
                <Entry entry={entry} today={today} onRemove={() => remove(entry)} />
              </li>
            ))}
          </ul>
        </>
      )}
      <UndoBar removed={removed} onClose={() => setRemoved(null)} />
    </div>
  );
}

function Entry({ entry, today, onRemove }: { entry: WritingEntry; today: DayKey; onRemove: () => void }) {
  const [editing, setEditing] = useState(false);
  const day = longDay(dayKey(new Date(entry.at)), today);
  return (
    <article className="grid gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,1fr)_12rem]">
      <div>
        {editing ? (
          <EditSentence entry={entry} onClose={() => setEditing(false)} />
        ) : (
          <p className="text-pretty font-lesson text-2xl leading-snug">
            <Highlighted pieces={markExpression(entry.sentence, entry)} />
          </p>
        )}
        <p className="mt-2 text-pretty text-paper-soft">
          <span className="mr-1.5 text-sm">Example:</span>
          <span className="font-lesson text-lg leading-snug">{entry.model}</span>
        </p>
      </div>
      <div className="text-sm text-paper-soft">
        <p className="break-words">
          {entry.lessonTitle}, {day}
        </p>
        <p className="mt-0.5">{entry.rating === null ? "Not rated" : RATING_TEXT[entry.rating]}</p>
        {!editing && (
          <div className="-ml-3 mt-2 flex pointer-coarse:gap-2">
            <SmallButton label={`Edit “${entry.sentence}”`} onClick={() => setEditing(true)}>
              Edit
            </SmallButton>
            <SmallButton label={`Delete “${entry.sentence}”`} onClick={onRemove}>
              Delete
            </SmallButton>
          </div>
        )}
      </div>
    </article>
  );
}

function EditSentence({ entry, onClose }: { entry: WritingEntry; onClose: () => void }) {
  const [text, setText] = useState(entry.sentence);
  const [rating, setRating] = useState(entry.rating);
  const field = useRef<HTMLTextAreaElement>(null);
  const sentence = text.trim();

  useEffect(() => {
    const area = field.current!;
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
  }, []);

  function save() {
    if (!sentence) return;
    useProgress.setState((progress) => editWriting(progress, entry.id, { sentence, rating }));
    onClose();
  }

  return (
    <div className="mb-5">
      <TextArea
        ref={field}
        rows={2}
        label="Your sentence"
        isLabelHidden
        value={text}
        onChange={(value) => setText(value.replace(/\s*\n\s*/g, " "))}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") {
            event.preventDefault();
            save();
          } else if (event.key === "Escape") {
            onClose();
          }
        }}
        controlClassName="[&_textarea]:resize-none [&_textarea]:font-lesson [&_textarea]:text-2xl [&_textarea]:leading-snug [&_textarea]:caret-crest"
        hasSpellCheck={false}
      />
      <div className="mt-4">
        <RatingButtons value={rating} onChange={setRating} />
      </div>
      <div className="mt-4 flex gap-2">
        <Button kind="main" shortcut="Enter" onClick={save} disabled={!sentence}>
          Save
        </Button>
        <Button shortcut="Esc" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
