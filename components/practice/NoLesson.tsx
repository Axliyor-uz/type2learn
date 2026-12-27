import { ButtonLink } from "@/components/Button";
import { MessagePage } from "@/components/MessagePage";

/** The address has the id of an exercise that this browser does not have. */
export function NoLesson() {
  return (
    <MessagePage title="This exercise is not here" text="It was deleted, or you imported it in another browser.">
      <ButtonLink href="/import" kind="main">
        Import exercise
      </ButtonLink>
      <ButtonLink href="/lessons">All lessons</ButtonLink>
    </MessagePage>
  );
}
