import { useRouter } from "next/navigation";
import { dayKey } from "@/lib/day";
import { practiceHref } from "@/lib/lessons";
import { finishLearn } from "@/lib/progress";
import type { Lesson } from "@/lib/types";
import { useProgress } from "@/store/progress";
import { GrammarLearn } from "./GrammarLearn";
import { WordLearn } from "./WordLearn";

/** Learn, the first page of every unit. Only the day when it was finished is saved. */
export function LearnPage({ lesson }: { lesson: Lesson }) {
  const router = useRouter();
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
