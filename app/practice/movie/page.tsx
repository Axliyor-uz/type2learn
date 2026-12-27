import type { Metadata } from "next";
import { Suspense } from "react";
import { MoviePractice } from "@/components/practice/MoviePractice";

export const metadata: Metadata = { title: "Movie" };

/** One static page for every part of every movie: /practice/movie?id=…&part=1&mode=level-1 */
export default function MoviePracticePage() {
  return (
    <Suspense fallback={<div aria-busy className="min-h-dvh" />}>
      <MoviePractice />
    </Suspense>
  );
}
