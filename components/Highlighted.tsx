import type { Piece } from "@/lib/writing";

/** A sentence with some of its words in colour. */
export function Highlighted({ pieces }: { pieces: readonly Piece[] }) {
  return pieces.map(({ text, used }, i) =>
    used ? (
      <span key={i} className="text-crest">
        {text}
      </span>
    ) : (
      text
    ),
  );
}
