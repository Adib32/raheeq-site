import type { Book } from "../../types";
import { meta, eras } from "./book";
import { events as baseEvents } from "./events";
import { parts } from "./parts";
import { extraQuiz, firstExplain } from "./enrich";
import { moreFirstExplain, moreQuiz } from "./quizMore";

const events = baseEvents.map((e) => ({
  ...e,
  quiz: [
    { ...e.quiz[0], explain: firstExplain[e.slug] ?? (e.quiz[0].explain || moreFirstExplain[e.slug] || "") },
    ...e.quiz.slice(1),
    ...(extraQuiz[e.slug] ?? []),
    // appended last, so the saved answers (keyed by question index) of earlier questions stay put
    ...(moreQuiz[e.slug] ?? []),
  ],
}));

export const raheeq: Book = { meta, eras, events, parts };
export { placeById, places, project } from "./places";
export { glossary } from "./glossary";
