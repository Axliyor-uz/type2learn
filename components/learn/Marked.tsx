/** "I **have lived** here" with the words between the signs in colour. */
export function Marked({ text }: { text: string }) {
  return text.split("**").map((part, i) =>
    i % 2 === 1 ? (
      <b key={i} className="font-bold text-crest">
        {part}
      </b>
    ) : (
      part
    ),
  );
}

export const withoutMarks = (text: string) => text.replaceAll("**", "");
