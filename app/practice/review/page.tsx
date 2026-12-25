import type { Metadata } from "next";
import { ReviewPractice } from "@/components/practice/ReviewPractice";

export const metadata: Metadata = { title: "Review" };

export default function ReviewPracticePage() {
  return <ReviewPractice />;
}
