import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { AccountView } from "@/components/pages/AccountView";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <>
      <PageTitle about="Sign in to save your progress online, and use it on another computer.">Account</PageTitle>
      <AccountView />
    </>
  );
}
