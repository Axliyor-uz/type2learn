"use client";

import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useDeferredValue, useMemo } from "react";
import { create } from "zustand";
import { Highlighted } from "@/components/Highlighted";
import { useLessons } from "@/components/LessonsProvider";
import rules from "@/data/grammar-rules.json";
import { usePhone } from "@/hooks/useTouch";
import { cx } from "@/lib/cx";
import { practiceHref } from "@/lib/lessons";
import { isLearned } from "@/lib/progress";
import { findRules, groupRules, ruleCards, type RuleCard } from "@/lib/rules";
import { markForm } from "@/lib/writing";
import { useProgress } from "@/store/progress";

/** Only in memory: after a look at a rule, Back shows the same place again. */
const useView = create<{ search: string; pressed: readonly string[] }>(() => ({ search: "", pressed: [] }));

/** The 200 rules in their groups. On a phone the groups are closed at first, because all rules are very long there. */
export function RuleList() {
  const lessons = useLessons();
  const phone = usePhone();
  const { search, pressed } = useView();
  const cards = useMemo(() => ruleCards(rules, lessons), [lessons]);
  const wanted = useDeferredValue(search);
  const groups = useMemo(() => groupRules(findRules(cards, wanted)), [cards, wanted]);
  const searching = wanted.trim() !== "";

  const press = (title: string) =>
    useView.setState({ pressed: pressed.includes(title) ? pressed.filter((each) => each !== title) : [...pressed, title] });
  return (
    <div className="mt-8 animate-open">
      <div className="max-w-md">
        <TextInput
          label="Find a rule"
          type="search"
          startIcon="search"
          value={search}
          onChange={(value) => useView.setState({ search: value })}
          hasClear
          hasSpellCheck={false}
          autoComplete="off"
        />
      </div>
      <div className="mt-8 space-y-8 phone:space-y-0">
        {groups.map(({ title, first, last, cards: found }) => {
          const open = searching || pressed.includes(title) === phone;
          return (
            <section key={title}>
              <h2 className="text-xl font-semibold phone:border-b phone:border-line">
                <button
                  type="button"
                  aria-expanded={open}
                  disabled={searching}
                  onClick={() => press(title)}
                  className="flex w-full items-center gap-2 rounded-lg py-3 text-left"
                >
                  <span className="min-w-0">
                    {title} <span className="whitespace-nowrap text-base font-normal text-paper-soft">{`${first} to ${last}`}</span>
                  </span>
                  {!searching && (
                    <Icon icon="chevronDown" size="sm" className={cx("ml-auto shrink-0 text-paper-soft transition-transform", open && "rotate-180")} />
                  )}
                </button>
              </h2>
              {open && (
                <ul className="grid gap-3 pb-4 pt-1 md:grid-cols-2 xl:grid-cols-3">
                  {found.map((card) => (
                    <li key={card.number}>
                      <OneRule card={card} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
        {groups.length === 0 && <p className="text-paper-soft">No rule found.</p>}
      </div>
    </div>
  );
}

/** It opens Learn of its unit. */
function OneRule({ card: { number, name, about, unit, lesson, example } }: { card: RuleCard }) {
  const learned = useProgress((progress) => isLearned(progress, unit));
  return (
    <ClickableCard
      label={`${number}. ${name}${learned ? ", done" : ""}`}
      href={practiceHref(lesson ?? { id: unit, imported: false }, "learn")}
      height="100%"
      padding={4}
    >
      <h3 className="flex items-baseline gap-2.5 font-semibold leading-snug">
        <span className="text-sm font-normal tabular-nums text-paper-faint">{number}</span>
        <span className="min-w-0 flex-1 break-words">{name}</span>
        {learned && <Icon icon="check" size="sm" className="shrink-0 self-center text-good" />}
      </h3>
      <p className="mt-1 text-pretty text-sm text-paper-soft">{about}</p>
      {example && (
        <>
          <p className="mt-3 text-pretty font-lesson text-lg leading-snug">
            <Highlighted pieces={markForm(example.sentence, example.formInSentence)} />
          </p>
          <p lang="uz" className="mt-1 text-pretty text-sm text-paper-soft">
            {example.sentenceUzbek}
          </p>
        </>
      )}
    </ClickableCard>
  );
}
