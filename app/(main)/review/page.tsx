import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { ReviewView } from "@/components/pages/ReviewView";

export const metadata: Metadata = { title: "Review" };

export default function ReviewPage() {
  return (
    <>
      <PageTitle about="Your mistakes and saved words come back after 1, 3, 7, 14 and 30 days.">Review</PageTitle>
      <ReviewView />
    </>
  );
}
