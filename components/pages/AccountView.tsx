"use client";

import { Avatar } from "@astryxdesign/core/Avatar";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { useToday } from "@/hooks/useToday";
import { CloudError, isFromElsewhere, readCloud, readMark, writeCloud, writeMark, type Account, type CloudSave } from "@/lib/cloud";
import { dayKey } from "@/lib/day";
import { clockTime, longDay } from "@/lib/format";
import { makeBackup, readBackup, type Backup } from "@/lib/transfer";
import { cloudPlace, signIn, signOut, useAccount } from "@/store/account";
import { useSavedDataReady } from "@/store/hydration";
import { Comparison, contentOf, savedNow, useReplaceProgress } from "./ReplaceProgress";

export function AccountView() {
  const ready = useSavedDataReady();
  const { status, account, problem } = useAccount();
  if (!ready || status === "starting") {
    return (
      <div aria-busy className="mt-8 max-w-3xl">
        <Skeleton width="100%" height={180} />
      </div>
    );
  }
  return (
    <div className="mt-8 max-w-3xl animate-open space-y-6">
      {problem && <Banner status="error" title={problem} />}
      {status === "off" && (
        <Banner
          status="info"
          title="Firebase is not set up yet"
          description="The README shows how to connect it. Everything else works without an account."
        />
      )}
      {status === "out" && <SignedOut />}
      {account && (
        <>
          <Profile account={account} />
          {/* A new one for each account, so nothing from the last one stays on the screen. */}
          <OnlineSave key={account.id} account={account} />
        </>
      )}
    </div>
  );
}

function SignedOut() {
  return (
    <Card padding={6}>
      <h2 className="text-2xl font-semibold tracking-tight">You are not signed in</h2>
      <p className="mt-2 max-w-[56ch] text-pretty text-paper-soft">
        Your progress is saved in this browser. With a Google account you can also save it online, and load it in another
        browser.
      </p>
      <div className="mt-6">
        <Button kind="main" onClick={() => void signIn()}>
          Sign in with Google
        </Button>
      </div>
    </Card>
  );
}

function Profile({ account }: { account: Account }) {
  return (
    <Card padding={6}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <Avatar src={account.photo ?? undefined} name={account.name} size={64} tooltip={false} />
        <div className="min-w-0 flex-1 basis-52">
          <h2 className="break-words text-2xl font-semibold leading-snug tracking-tight">{account.name}</h2>
          <p className="break-words text-paper-soft">{account.email}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void signIn()}>Use another account</Button>
          <Button onClick={() => void signOut()}>Sign out</Button>
        </div>
      </div>
      <p className="mt-5 border-t border-line pt-4 text-sm text-paper-soft">
        If you sign out, your progress stays in this browser.
      </p>
    </Card>
  );
}

/** An online save that waits for a yes: to load it, or to write over it. */
interface Question {
  action: "load" | "overwrite";
  save: CloudSave;
  backup: Backup;
}

/** Save and load. Nothing is sent by itself. */
function OnlineSave({ account }: { account: Account }) {
  const today = useToday();
  /** undefined while it is not known, null when there is none. */
  const [there, setThere] = useState<CloudSave | null>();
  const [busy, setBusy] = useState<"save" | "load" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const { replace, forgetUndo, undoBar } = useReplaceProgress(setProblem, "Your online save is loaded.");

  // Shows when the last save was. A problem is shown here too, before the learner needs it.
  useEffect(() => {
    let gone = false;
    cloudPlace(account)
      .then(readCloud)
      .then(
        (save) => !gone && setThere(save),
        (error) => !gone && setProblem(messageOf(error)),
      );
    return () => {
      gone = true;
    };
  }, [account]);

  function clear() {
    setProblem(null);
    setNotice(null);
    setQuestion(null);
    forgetUndo();
  }

  /** Runs one thing with Firebase at a time, and says what went wrong. */
  async function withCloud(name: "save" | "load", work: (address: string) => Promise<void>) {
    clear();
    setBusy(name);
    try {
      await work(await cloudPlace(account));
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy(null);
    }
  }

  async function write(address: string) {
    const now = new Date();
    const save = { data: makeBackup(savedNow(), now), savedAt: now.getTime() };
    await writeCloud(address, save);
    writeMark({ userId: account.id, savedAt: save.savedAt });
    setThere(save);
    setNotice("Saved online.");
  }

  function ask(action: Question["action"], save: CloudSave) {
    const result = readBackup(save.data);
    if ("problem" in result) {
      return setProblem("The online save cannot be read. It may come from a newer version of the app.");
    }
    setQuestion({ action, save, backup: result.backup });
  }

  const save = () =>
    withCloud("save", async (address) => {
      const now = await readCloud(address);
      setThere(now);
      if (now && isFromElsewhere(now, readMark(), account.id)) ask("overwrite", now);
      else await write(address);
    });

  const load = () =>
    withCloud("load", async (address) => {
      const now = await readCloud(address);
      setThere(now);
      if (now) ask("load", now);
      else setNotice("There is no online save yet. Save first.");
    });

  function answer({ action, save, backup }: Question) {
    if (action === "overwrite") return void withCloud("save", write);
    clear();
    const before = readMark();
    // After Undo this browser is not up to date, so the mark goes back too.
    if (replace(backup, () => writeMark(before))) writeMark({ userId: account.id, savedAt: save.savedAt });
  }

  return (
    <Card padding={6}>
      <h2 className="text-2xl font-semibold tracking-tight">Online save</h2>
      <div className="mt-2 min-h-12 text-paper-soft">
        {there === undefined ? (
          <p>{problem ? "The app could not look for your save." : "Looking for your save…"}</p>
        ) : there === null ? (
          <p>Nothing is saved online yet.</p>
        ) : (
          <LastSave save={there} here={!isFromElsewhere(there, readMark(), account.id)} today={today} />
        )}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button kind="main" onClick={save} loading={busy === "save"} disabled={busy === "load"}>
          Save online
        </Button>
        <Button onClick={load} loading={busy === "load"} disabled={busy === "save"}>
          Load online save
        </Button>
      </div>
      {problem && <Banner status="error" title={problem} className="mt-5" />}
      {notice && <Banner status="success" title={notice} className="mt-5" />}
      {question && (
        <Comparison
          question={
            question.action === "load"
              ? "Replace your progress with the online save?"
              : "This online save is not from this browser. Write over it?"
          }
          source="Online"
          backup={question.backup}
          replaceLabel={question.action === "load" ? "Replace" : "Write over it"}
          onReplace={() => answer(question)}
          onCancel={clear}
        />
      )}
      {undoBar}
    </Card>
  );
}

function LastSave({ save, here, today }: { save: CloudSave; here: boolean; today: string }) {
  const at = new Date(save.savedAt);
  const read = readBackup(save.data);
  return (
    <>
      <p>
        Last saved on {longDay(dayKey(at), today)} at {clockTime(at)}, {here ? "from this browser" : "not from this browser"}.
      </p>
      {"backup" in read && <p className="text-sm">{contentOf(read.backup)}</p>}
    </>
  );
}

const messageOf = (error: unknown) =>
  error instanceof CloudError ? error.message : "Firebase did not answer. Try again.";
