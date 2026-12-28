"use client";

import dynamic from "next/dynamic";
import { useSavedDataReady } from "@/store/hydration";

const Waiting = () => <div aria-busy className="min-h-96" />;

/** The rules are in their own file, so a link to this page does not load them on the other pages. */
const RuleList = dynamic(() => import("./RuleList").then((file) => file.RuleList), { loading: Waiting });

export function RulesView() {
  return useSavedDataReady() ? <RuleList /> : <Waiting />;
}
