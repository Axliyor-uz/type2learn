import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { LessonsView } from "@/components/pages/LessonsView";

export const metadata: Metadata = { title: "Lessons" };

export default function LessonsPage() {
  return (
    <>
      <PageTitle
        about={
          <>
            <span className="phone:hidden">
              Start with Level 1 and go down the list. Write is for your own sentences, after the other modes.
            </span>
            <span className="hidden phone:inline">Go on where you stopped, or open a lesson to see all its modes.</span>
          </>
        }
      >
        Lessons
      </PageTitle>
      <LessonsView />
    </>
  );
}
