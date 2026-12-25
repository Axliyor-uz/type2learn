import { Button, ButtonLink } from "./Button";

export interface SmallButtonProps {
  /** Says what it is about, because a list has many buttons with the same text. */
  label: string;
  children: string;
}

/** A quiet button for the rows of a list. */
export function SmallButton(props: SmallButtonProps & { onClick: () => void }) {
  return <Button kind="quiet" size="sm" {...props} />;
}

export function SmallLink(props: SmallButtonProps & { href: string }) {
  return <ButtonLink kind="quiet" size="sm" {...props} />;
}
