import { Button as AstryxButton, type ButtonProps as AstryxButtonProps } from "@astryxdesign/core/Button";
import { cx } from "@/lib/cx";

export interface ButtonProps {
  /** The text on the button. */
  children: string;
  /** What to show in place of the text. */
  content?: React.ReactNode;
  kind?: "main" | "normal" | "quiet";
  size?: AstryxButtonProps["size"];
  icon?: React.ReactNode;
  /** For screen readers, when the text alone does not say enough. It starts with the text. */
  label?: string;
  /** The key that does the same, shown on the button. */
  shortcut?: string;
  className?: string;
}

const VARIANT = { main: "primary", normal: "secondary", quiet: "ghost" } as const;

function look({ children, content = children, kind = "normal", size, icon, label = children, shortcut, className }: ButtonProps) {
  return {
    label,
    children: content,
    variant: VARIANT[kind],
    size,
    icon,
    className,
    endContent: shortcut && <Shortcut main={kind === "main"}>{shortcut}</Shortcut>,
    "aria-keyshortcuts": shortcut,
  };
}

function Shortcut({ main, children }: { main: boolean; children: string }) {
  return (
    <kbd
      aria-hidden
      className={cx(
        "ml-1.5 rounded-[5px] border border-b-[3px] px-1.5 py-0.5 font-sans text-xs font-medium",
        main ? "border-ink/35" : "border-line bg-ink text-paper-soft",
      )}
    >
      {children}
    </kbd>
  );
}

export function Button({
  onClick,
  onMouseDown,
  disabled,
  loading,
  ...props
}: ButtonProps & {
  onClick: () => void;
  onMouseDown?: React.MouseEventHandler;
  disabled?: boolean;
  /** Shows that it works on something. */
  loading?: boolean;
}) {
  return (
    <AstryxButton
      {...look(props)}
      onClick={onClick}
      onMouseDown={onMouseDown}
      isDisabled={disabled}
      isLoading={loading}
    />
  );
}

export function ButtonLink({ href, ...props }: ButtonProps & { href: string }) {
  return <AstryxButton {...look(props)} href={href} />;
}
