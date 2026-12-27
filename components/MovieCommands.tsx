import { CopyButton } from "./CopyButton";

const COMMANDS = [
  {
    about: "Make a file that the browser can play:",
    command: "ffmpeg -i movie.mkv -map 0:v:0 -map 0:a:0 -c:v copy -c:a aac -ac 2 movie.mp4",
  },
  {
    about: "No picture in the new file? This one is slow, but it changes the picture too:",
    command: "ffmpeg -i movie.mkv -map 0:v:0 -map 0:a:0 -c:v libx264 -pix_fmt yuv420p -c:a aac -ac 2 movie.mp4",
  },
  {
    about: "Take the subtitles out of the movie:",
    command: "ffmpeg -i movie.mkv -map 0:s:0 movie.srt",
  },
];

/** What to do with a movie file that a browser does not understand. */
export function MovieCommands() {
  return (
    <div className="text-left text-base">
      <p className="text-pretty text-paper-soft">
        <span className="hidden pointer-coarse:inline">Do this on a computer, and then copy the new file to this device. </span>
        The free program ffmpeg can change your file. Open a terminal in the folder of the movie, and write the name of
        your file in place of movie.mkv.
      </p>
      <ul className="mt-4 space-y-4">
        {COMMANDS.map(({ about, command }) => (
          <li key={command}>
            <p className="mb-1.5 text-sm">{about}</p>
            <div className="flex flex-wrap items-center gap-3">
              <code className="min-w-0 flex-1 basis-80 break-words rounded-lg bg-ink-raised px-3 py-2 font-mono text-xs leading-relaxed text-paper-soft">
                {command}
              </code>
              <CopyButton text={command} small>
                Copy
              </CopyButton>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
