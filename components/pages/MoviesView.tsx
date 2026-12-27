"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { CardActions } from "@/components/CardActions";
import { FileButton } from "@/components/FileButton";
import { ModeLink } from "@/components/ModeLink";
import { MovieCommands } from "@/components/MovieCommands";
import { OnTouch } from "@/components/OnTouch";
import { NOT_SAVED, Rename } from "@/components/Rename";
import { SmallButton } from "@/components/SmallButton";
import { UndoBar, type Removed } from "@/components/UndoBar";
import { useKeys } from "@/hooks/useKeys";
import { useTouch } from "@/hooks/useTouch";
import { readBytes } from "@/lib/files";
import { clock, plural } from "@/lib/format";
import { MODE_INFO } from "@/lib/modes";
import { levelStatus, nextRound, removeMovieProgress } from "@/lib/movie-progress";
import {
  addMovie,
  changeMovie,
  movieHref,
  newMovieId,
  partRound,
  partsOf,
  removeMovie,
  restoreMovie,
  titleFrom,
  type Movie,
} from "@/lib/movies";
import { decodeSubtitles, readSubtitles, type MovieLine } from "@/lib/subtitles";
import { MOVIE_MODES, type MovieMode } from "@/lib/types";
import { useSavedDataReady } from "@/store/hydration";
import { saveMovieProgress, saveMovies, useMovieProgress, useMovies } from "@/store/movies";
import { openVideo } from "@/store/videos";

/** Subtitles are much smaller. This stops a movie that was opened as subtitles. */
const MOST_BYTES = 5_000_000;
const LINES_TO_SHOW = 5;

export function MoviesView() {
  const ready = useSavedDataReady();
  const movies = useMovies((state) => state.movies);
  const [removed, setRemoved] = useState<Removed | null>(null);
  const touch = useTouch();
  if (!ready) return <div aria-busy className="min-h-96" />;

  function remove(movie: Movie) {
    const place = movies.indexOf(movie);
    const progress = useMovieProgress.getState().progress[movie.id];
    saveMovies((now) => removeMovie(now, movie.id));
    saveMovieProgress((now) => removeMovieProgress(now, movie.id));
    setRemoved({
      text: `“${movie.title}” is deleted.`,
      undo: () => {
        saveMovies((now) => restoreMovie(now, movie, place));
        if (progress) saveMovieProgress((now) => ({ ...now, [movie.id]: progress }));
      },
    });
  }

  return (
    <div className="mt-8 animate-open space-y-12">
      {movies.length > 0 && (
        <section>
          <h2 className="sr-only">Your movies</h2>
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {movies.map((movie) => (
              <li key={movie.id}>
                <MovieCard movie={movie} onRemove={() => remove(movie)} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {movies.length === 0 && touch && <FromComputer />}
      <NewMovie onAdd={() => setRemoved(null)} />
      <UndoBar removed={removed} onClose={() => setRemoved(null)} />
    </div>
  );
}

/** A new phone has no movies, but the learner often has them on a computer already. */
function FromComputer() {
  return (
    <Card padding={6} className="max-w-2xl">
      <h2 className="text-xl font-semibold tracking-tight">Are your movies on a computer?</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-pretty text-paper-soft">
        <li>On the computer, open Account and press “Save online”.</li>
        <li>Here, open Account and tap “Load online save”.</li>
        <li>Copy the movie file to this device too, best as an .mp4 file. The online save has only its lines.</li>
      </ol>
      <ButtonLink href="/account" kind="main" className="mt-5">
        Open Account
      </ButtonLink>
    </Card>
  );
}

function MovieCard({ movie, onRemove }: { movie: Movie; onRemove: () => void }) {
  const [renaming, setRenaming] = useState(false);
  return (
    <Card role="article" height="100%" padding={0} className="flex flex-col px-5 pb-3 pt-5">
      {renaming ? (
        <Rename
          title={movie.title}
          onSave={(title) => saveMovies((now) => changeMovie(now, movie.id, { title }))}
          onClose={() => setRenaming(false)}
        />
      ) : (
        <h3 className="text-balance break-words text-xl font-semibold leading-snug">{movie.title}</h3>
      )}
      <p className="mb-5 mt-1 text-sm text-paper-soft">{sizeOf(movie.lines)}</p>
      <ul className="-mx-2 mt-auto pointer-coarse:space-y-2">
        {MOVIE_MODES.map((mode) => (
          <li key={mode}>
            <LevelLink movie={movie} mode={mode} />
          </li>
        ))}
      </ul>
      <div className="-mx-2 mt-2 flex text-sm text-paper-soft pointer-coarse:gap-2">
        <SmallButton label={`Rename “${movie.title}”`} onClick={() => setRenaming(true)}>
          Rename
        </SmallButton>
        <SmallButton label={`Delete “${movie.title}”`} onClick={onRemove}>
          Delete
        </SmallButton>
      </div>
    </Card>
  );
}

/** "698 lines in 35 parts" */
function sizeOf(lines: readonly MovieLine[]): string {
  return `${plural(lines.length, "line")} in ${plural(partsOf(lines.length).length, "part")}`;
}

/** Opens the round to go on with. */
function LevelLink({ movie, mode }: { movie: Movie; mode: MovieMode }) {
  const progress = useMovieProgress((state) => state.progress);
  const { done, share } = levelStatus(progress, movie, mode);
  const status = done === 0 ? "" : share === 1 ? "Finished" : `${done} of ${plural(movie.lines.length, "line")}`;
  return <ModeLink {...MODE_INFO[mode]} href={movieHref(movie.id, mode, nextRound(progress, movie, mode))} status={status} share={share} />;
}

/** Subtitles that were opened, with what the app found in them. */
interface Opened {
  name: string;
  lines: MovieLine[];
}

function NewMovie({ onAdd }: { onAdd: () => void }) {
  const [subtitles, setSubtitles] = useState<Opened | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  /** null until the learner writes a title. */
  const [title, setTitle] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [added, setAdded] = useState<Movie | null>(null);
  const name = title ?? titleFrom(video?.name ?? subtitles?.name ?? "");

  function clear() {
    setSubtitles(null);
    setVideo(null);
    setTitle(null);
    setProblem(null);
    setAdded(null);
  }

  async function openSubtitles(file: File) {
    const read = await readBytes(file, MOST_BYTES);
    const result = "bytes" in read ? readSubtitles(decodeSubtitles(read.bytes)) : read;
    setAdded(null);
    setSubtitles("lines" in result ? { name: file.name, lines: result.lines } : null);
    setProblem("problem" in result ? result.problem : null);
  }

  function add() {
    if (!subtitles || name.trim() === "") return;
    const movie: Movie = {
      id: newMovieId(Date.now(), useMovies.getState().movies),
      title: name.trim(),
      lines: subtitles.lines,
      shift: 0,
      file: video && { name: video.name, size: video.size },
    };
    if (!saveMovies((now) => addMovie(now, movie))) return setProblem(NOT_SAVED);
    if (video) openVideo(movie.id, video);
    clear();
    setAdded(movie);
    onAdd();
  }

  return (
    <section className="border-t border-line pt-8">
      <h2 className="text-xl font-semibold tracking-tight">Add a movie</h2>
      <p className="mt-2 max-w-[60ch] text-pretty text-paper-soft">
        Open the English subtitles (.srt, .vtt or a text with times) and the movie file. The movie stays on{" "}
        <OnTouch say="this device">your computer</OnTouch>. The app saves only the lines.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <FileButton accept=".srt,.vtt,.txt,text/plain" onFile={openSubtitles}>
          Open the subtitles
        </FileButton>
        <FileButton
          accept=""
          onFile={(file) => {
            setVideo(file);
            setAdded(null);
          }}
        >
          Open the movie file
        </FileButton>
        {video && <span className="min-w-0 break-words text-sm text-paper-soft">{video.name}</span>}
      </div>
      <div aria-live="polite">
        {problem && <Banner status="error" title={problem} className="mt-5 max-w-2xl" />}
        {subtitles ? (
          <Preview
            title={name}
            lines={subtitles.lines}
            hasVideo={video !== null}
            onTitle={setTitle}
            onAdd={add}
            onCancel={clear}
          />
        ) : (
          video && !problem && <p className="mt-5 text-paper-soft">Now open the subtitles of this movie.</p>
        )}
        {added && <Added movie={added} />}
      </div>
      <details className="mt-6 max-w-2xl">
        <summary className="w-fit rounded text-sm font-medium text-paper-soft hover:text-paper">
          Are the subtitles inside the movie, or does the movie not play?
        </summary>
        <div className="mt-4">
          <MovieCommands />
        </div>
      </details>
    </section>
  );
}

/** The first lines, so the learner sees if these are the right subtitles. */
function Preview({
  title,
  lines,
  hasVideo,
  onTitle,
  onAdd,
  onCancel,
}: {
  title: string;
  lines: readonly MovieLine[];
  hasVideo: boolean;
  onTitle: (title: string) => void;
  onAdd: () => void;
  onCancel: () => void;
}) {
  useKeys({ Enter: onAdd });
  return (
    <Card padding={6} className="mt-6 max-w-2xl animate-open phone:overflow-visible">
      <p className="text-sm font-semibold text-good">These subtitles are ready</p>
      <div className="mt-3">
        <TextInput
          label="Name of the movie"
          value={title}
          onChange={onTitle}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            onAdd();
          }}
          autoComplete="off"
        />
      </div>
      <p className="mt-4">{sizeOf(lines)}</p>
      <ol className="mt-3 space-y-1.5">
        {lines.slice(0, LINES_TO_SHOW).map((line) => (
          <li key={line.start} className="flex items-baseline gap-4">
            <span className="w-11 shrink-0 text-right text-sm tabular-nums text-paper-faint">
              {clock(Math.floor(line.start / 1000))}
            </span>
            <span className="min-w-0 break-words font-lesson text-lg leading-snug">{line.text}</span>
          </li>
        ))}
      </ol>
      {!hasVideo && (
        <p className="mt-4 text-sm text-paper-soft">You can open the movie file now, or later when you practise.</p>
      )}
      <CardActions>
        <Button kind="main" shortcut="Enter" onClick={onAdd} disabled={title.trim() === ""}>
          Add this movie
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </CardActions>
    </Card>
  );
}

function Added({ movie }: { movie: Movie }) {
  const router = useRouter();
  const href = movieHref(movie.id, "level-1", partRound(movie, 0));
  useKeys({ Enter: () => router.push(href) }, 500);
  return (
    <Card padding={6} className="mt-6 max-w-2xl animate-open">
      <p className="text-sm font-semibold text-good">Added</p>
      <h3 className="mt-2 text-balance break-words text-2xl font-semibold tracking-tight">{movie.title}</h3>
      <ButtonLink href={href} kind="main" shortcut="Enter" className="mt-5">
        Open Level 1
      </ButtonLink>
    </Card>
  );
}
