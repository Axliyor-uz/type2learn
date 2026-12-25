/** Who is signed in. Firebase remembers it in the browser, so this store saves nothing. */
import { create } from "zustand";
import { CLOUD, cloudAddress, signInProblem, type Account } from "@/lib/cloud";

interface AccountState {
  /** "off" without a Firebase project, "starting" until Firebase knows if somebody is signed in. */
  status: "off" | "starting" | "out" | "in" | "failed";
  account: Account | null;
  problem: string | null;
}

export const useAccount = create<AccountState>(() => ({
  status: CLOUD ? "starting" : "off",
  account: null,
  problem: null,
}));

let firebase: typeof import("@/lib/firebase") | null = null;
let started = false;

/** Loads Firebase once. Before the first click, because a sign-in window that opens later is blocked. */
export function startAccount(): void {
  if (!CLOUD || started) return;
  started = true;
  import("@/lib/firebase").then(
    (loaded) => {
      firebase = loaded;
      loaded.watchAccount((account) => useAccount.setState({ status: account ? "in" : "out", account }));
    },
    () => {
      started = false;
      useAccount.setState({ status: "failed", problem: "Firebase could not start. Reload the page." });
    },
  );
}

/** Opens Google's window. With somebody signed in, it changes the account. False when it did not work. */
export async function signIn(): Promise<boolean> {
  useAccount.setState({ problem: null });
  try {
    await firebase?.signIn();
    return true;
  } catch (error) {
    const problem = signInProblem(error);
    useAccount.setState({ problem });
    return problem === null;
  }
}

/** The progress stays in this browser. */
export async function signOut(): Promise<void> {
  useAccount.setState({ problem: null });
  await firebase?.leave();
}

/** The address of the learner's place in the database, with a fresh key. */
export async function cloudPlace(account: Account): Promise<string> {
  if (!CLOUD || !firebase) throw new Error("Firebase is not ready.");
  return cloudAddress(CLOUD.databaseURL, account.id, await firebase.freshToken());
}
