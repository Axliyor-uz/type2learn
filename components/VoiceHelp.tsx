/** What to do on each system. Tested on Linux with Firefox, Brave and Chromium. */
export function VoiceHelp() {
  return (
    <ul className="mt-2 list-disc space-y-1.5 pl-5">
      <li className="pointer-coarse:hidden">
        <b className="font-semibold text-paper">Linux:</b> open this page in Firefox. Or close Brave completely and
        start it again with{" "}
        <code className="whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-paper">
          brave-browser --enable-speech-dispatcher
        </code>
      </li>
      <li className="pointer-coarse:hidden">
        <b className="font-semibold text-paper">Windows and Mac:</b> add an English voice in the speech settings of
        your computer, then start the browser again.
      </li>
      <li className="hidden pointer-coarse:list-item">
        <b className="font-semibold text-paper">Android:</b> open the Settings of your phone, search for “text to
        speech”, and add English.
      </li>
      <li className="hidden pointer-coarse:list-item">
        <b className="font-semibold text-paper">iPhone and iPad:</b> open Settings, search for “Voices”, and add an
        English voice.
      </li>
      <li className="hidden pointer-coarse:list-item">Then close the browser and open this page again.</li>
    </ul>
  );
}
