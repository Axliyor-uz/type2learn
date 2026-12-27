const placeOf = ({ touches: [{ clientX, clientY }] }: TouchEvent) => ({ x: clientX, y: clientY });

/**
 * For a part of the page that uses swipes itself, like a slider. The style `touch-action` is not
 * enough: Chrome still takes a quick swipe for a scroll, and then it loses the next tap on a
 * button. The touch listeners of React are passive, so they cannot stop that. With "sideways",
 * the finger can still scroll the page up and down. Gives back a function that ends it.
 */
export function ownSwipes(part: HTMLElement, ways: "all" | "sideways"): () => void {
  let from = { x: 0, y: 0 };
  function start(event: TouchEvent) {
    from = placeOf(event);
    if (ways === "all") event.preventDefault();
  }
  function move(event: TouchEvent) {
    const { x, y } = placeOf(event);
    if (event.cancelable && Math.abs(x - from.x) > Math.abs(y - from.y)) event.preventDefault();
  }
  part.addEventListener("touchstart", start, { passive: false });
  part.addEventListener("touchmove", move, { passive: false });
  return () => {
    part.removeEventListener("touchstart", start);
    part.removeEventListener("touchmove", move);
  };
}
