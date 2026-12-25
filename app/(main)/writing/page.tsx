import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { WritingView } from "@/components/pages/WritingView";

export const metadata: Metadata = { title: "My writing" };

export default function WritingPage() {
  return (
    <>
      <PageTitle about="All the sentences you wrote. Read them again later and make them better.">My writing</PageTitle>
      <WritingView />
    </>
  );
}
