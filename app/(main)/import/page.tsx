import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { ImportView } from "@/components/pages/ImportView";

export const metadata: Metadata = { title: "Import exercise" };

export default function ImportPage() {
  return (
    <>
      <PageTitle about="Practise your own words. Paste an exercise, or open a .json file. You see it first, and then you import it.">
        Import exercise
      </PageTitle>
      <ImportView />
    </>
  );
}
