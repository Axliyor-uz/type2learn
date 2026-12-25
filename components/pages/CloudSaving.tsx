"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import {
  CLOUD,
  cloudAddress,
  CloudError,
  isFromElsewhere,
  readCloud,
  readMark,
  signInProblem,
  writeCloud,
  writeMark,
  type CloudSave,
} from "@/lib/cloud";
import type { User } from "@/lib/firebase";
import { makeBackup, readBackup, type Backup } from "@/lib/transfer";
import { Comparison, savedNow, useReplaceProgress } from "./ReplaceProgress";

type Firebase = typeof import("@/lib/firebase");

/** A save from the cloud that waits for a yes: to load it, or to write over it. */
interface Question {
  action: "load" | "overwrite";
  save: CloudSave;
  backup: Backup;
}

/** Sign in, save and load. Nothing happens by itself. */
export function CloudSaving() {
  if (!CLOUD) {
    return <p className="text-pretty text-paper-soft">Not set up yet. The README shows how to connect Firebase.</p>;
  }
  return <Connected databaseURL={CLOUD.databaseURL} />;
}

function Connected({ databaseURL }: { databaseURL: string }) {
  const [firebase, setFirebase] = useState<Firebase | null>(null);
  /** undefined while Firebase still looks for a signed-in user. */
  const [user, setUser] = useState<User | null>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const { replace, forgetUndo, undoBar } = useReplaceProgress(setProblem, "Your save from Firebase is loaded.");

  // Loaded before the first click: a sign-in window that opens later is blocked.
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("@/lib/firebase").then(
      (loaded) => {
        if (gone) return;
        setFirebase(loaded);
        stop = loaded.watchUser(setUser);
      },
      () => setProblem("Firebase could not start. Reload the page."),
    );
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  function clear() {
    setProblem(null);
    setNotice(null);
    setQuestion(null);
    forgetUndo();
  }

  /** Runs one thing with Firebase at a time, and says what went wrong. */
  async function withCloud(user: User, work: (address: string) => Promise<void>) {
    clear();
    setBusy(true);
    try {
      await work(cloudAddress(databaseURL, user.uid, await user.getIdToken()));
    } catch (error) {
      setProblem(error instanceof CloudError ? error.message : "Firebase did not answer. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function write(address: string, userId: string) {
    const now = new Date();
    const savedAt = now.getTime();
    await writeCloud(address, { data: makeBackup(savedNow(), now), savedAt });
    writeMark({ userId, savedAt });
    setNotice("Saved to Firebase.");
  }

  /** The save in the cloud, when there is one that this app can read. */
  async function ask(address: string, action: Question["action"], save: CloudSave | null) {
    if (!save) return setNotice("There is nothing in Firebase yet. Save first.");
    const result = readBackup(save.data);
    if ("problem" in result) {
      return setProblem("The save in Firebase cannot be read. It may come from a newer version of the app.");
    }
    setQuestion({ action, save, backup: result.backup });
  }

  const save = (user: User) =>
    withCloud(user, async (address) => {
      const there = await readCloud(address);
      if (isFromElsewhere(there, readMark(), user.uid)) await ask(address, "overwrite", there);
      else await write(address, user.uid);
    });

  const load = (user: User) =>
    withCloud(user, async (address) => ask(address, "load", await readCloud(address)));

  function answer(user: User, { action, save, backup }: Question) {
    if (action === "overwrite") return void withCloud(user, (address) => write(address, user.uid));
    clear();
    const before = readMark();
    // After Undo this browser is not up to date, so the mark goes back too.
    if (replace(backup, () => writeMark(before))) writeMark({ userId: user.uid, savedAt: save.savedAt });
  }

  const signIn = () => {
    clear();
    firebase?.signIn().catch((error) => setProblem(signInProblem(error)));
  };

  return (
    <>
      {user === undefined && !problem && <p className="text-paper-soft">Connecting…</p>}
      {user === null && (
        <Button onClick={signIn} disabled={!firebase}>
          Sign in with Google
        </Button>
      )}
      {user && (
        <>
          <p className="mb-3 break-words text-sm text-paper-soft">Signed in as {user.email ?? user.displayName}</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => save(user)} disabled={busy}>
              Save to Firebase
            </Button>
            <Button onClick={() => load(user)} disabled={busy}>
              Load from Firebase
            </Button>
            <Button
              onClick={() => {
                clear();
                void firebase?.leave();
              }}
              disabled={busy}
            >
              Sign out
            </Button>
          </div>
        </>
      )}
      <div role="status">
        {problem && <p className="mt-4 font-medium text-bad">{problem}</p>}
        {notice && <p className="mt-4 font-medium text-good">{notice}</p>}
        {user && question && (
          <Comparison
            question={
              question.action === "load"
                ? "Replace your progress with the save from Firebase?"
                : "Firebase has a save that this browser did not make. Write over it?"
            }
            source="In Firebase"
            backup={question.backup}
            replaceLabel={question.action === "load" ? "Replace" : "Write over it"}
            onReplace={() => answer(user, question)}
            onCancel={clear}
          />
        )}
      </div>
      {undoBar}
    </>
  );
}
