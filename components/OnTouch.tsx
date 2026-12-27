/**
 * Another text for a touch screen: <OnTouch say="Tap Save.">Press S.</OnTouch>.
 * The styles choose, so the server can draw both and the first moment is already right.
 */
export function OnTouch({ say, children }: { say: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <span className="pointer-coarse:hidden">{children}</span>
      <span className="hidden pointer-coarse:inline">{say}</span>
    </>
  );
}
