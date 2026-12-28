import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { RulesView } from "@/components/pages/RulesView";

export const metadata: Metadata = { title: "Grammar rules" };

export default function RulesPage() {
  return (
    <>
      <PageTitle>Grammar rules</PageTitle>
      <RulesView />
    </>
  );
}
