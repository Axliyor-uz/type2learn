import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { LessonsView } from "@/components/pages/LessonsView";

export const metadata: Metadata = { title: "Lessons" };

export default function LessonsPage() {
  return (
    <>
      <PageTitle about="Start with Level 1 and go down the list. Write is for your own sentences, after the other modes.">
        Lessons
      </PageTitle>
      <LessonsView />
    </>
  );
}
