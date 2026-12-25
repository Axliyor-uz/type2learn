import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { StatsView } from "@/components/pages/StatsView";

export const metadata: Metadata = { title: "Stats" };

export default function StatsPage() {
  return (
    <>
      <PageTitle>Stats</PageTitle>
      <StatsView />
    </>
  );
}
