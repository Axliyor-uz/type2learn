/** What to do on each system. Tested on Linux with Firefox, Brave and Chromium. */
export function VoiceHelp() {
  return (
    <ul className="mt-2 list-disc space-y-1.5 pl-5">
      <li>
        <b className="font-semibold text-paper">Linux:</b> open this page in Firefox. Or close Brave completely and
        start it again with{" "}
        <code className="whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-paper">
          brave-browser --enable-speech-dispatcher
        </code>
      </li>
      <li>
        <b className="font-semibold text-paper">Windows and Mac:</b> add an English voice in the speech settings of
        your computer, then start the browser again.
      </li>
    </ul>
  );
}
