import type { Metadata } from "next";
import { Suspense } from "react";
import { ImportedPractice } from "@/components/practice/ImportedPractice";

export const metadata: Metadata = { title: "Your exercise" };

/** One static page for every imported exercise: /practice/imported?id=…&mode=level-1 */
export default function ImportedPracticePage() {
  return (
    <Suspense fallback={<div aria-busy className="min-h-dvh" />}>
      <ImportedPractice />
    </Suspense>
  );
}
