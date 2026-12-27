import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { MoviesView } from "@/components/pages/MoviesView";

export const metadata: Metadata = { title: "Movies" };

export default function MoviesPage() {
  return (
    <>
      <PageTitle about="Watch a movie and type what people say. The movie stops after every line and waits for you.">
        Movies
      </PageTitle>
      <MoviesView />
    </>
  );
}
