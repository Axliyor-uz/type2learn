"use client";

import { useRouter } from "next/navigation";
import { useLessons } from "@/components/LessonsProvider";
import { NoLesson } from "@/components/practice/NoLesson";
import { dayKey } from "@/lib/day";
import { practiceHref } from "@/lib/lessons";
import { finishLearn } from "@/lib/progress";
import { useSavedDataReady } from "@/store/hydration";
import { useProgress } from "@/store/progress";
import { GrammarLearn } from "./GrammarLearn";
import { WordLearn } from "./WordLearn";

/** Learn, the first page of every unit. Only the day when it was finished is saved. */
export function LearnPage({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const lesson = useLessons().find(({ id }) => id === lessonId);
  const ready = useSavedDataReady();
  if (!ready) return <div aria-busy className="min-h-dvh" />;
  if (!lesson) return <NoLesson />;

  const finish = () => useProgress.setState((progress) => finishLearn(progress, lesson.id, dayKey()));
  const next = () => router.push(practiceHref(lesson, "level-1"));
  return lesson.learn ? (
    <GrammarLearn lesson={lesson} learn={lesson.learn} onDone={finish} onNext={next} />
  ) : (
    <WordLearn
      lesson={lesson}
      onFinish={() => {
        finish();
        next();
      }}
    />
  );
}
