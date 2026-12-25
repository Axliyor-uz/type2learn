import type { Metadata } from "next";
import { ButtonLink } from "@/components/Button";
import { MessagePage } from "@/components/MessagePage";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <MessagePage title="This page does not exist" text="The address is wrong, or the lesson has a new id.">
      <ButtonLink href="/" kind="main">
        Home
      </ButtonLink>
      <ButtonLink href="/lessons">All lessons</ButtonLink>
    </MessagePage>
  );
}
