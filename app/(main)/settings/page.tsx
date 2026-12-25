import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { SettingsView } from "@/components/pages/SettingsView";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageTitle>Settings</PageTitle>
      <SettingsView />
    </>
  );
}
