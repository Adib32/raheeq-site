import type { QuizQuestion } from "../../types";

/** Extra quiz questions, with explanations, added on top of each event's first one. */
export const extraQuiz: Record<string, QuizQuestion[]> = {
  badr: [
    {
      q: "كم كان عدد المسلمين يوم بدر تقريباً؟",
      options: ["نحو ٣١٣", "نحو ١٠٠٠", "نحو ٣٠٠٠"],
      answer: 0,
      explain: "يذكر الكتاب أنهم ٣١٣ إلى ٣١٧ رجلاً، معهم فرسان اثنان وسبعون بعيراً، يتعاقب الرجال على البعير الواحد.",
    },
    {
      q: "لماذا لم تصل القافلة إلى المسلمين؟",
      options: ["لأن أبا سفيان غيّر طريقها إلى الساحل", "لأن قريش ألغتها", "لأن المسلمين تأخروا في الخروج"],
      answer: 0,
      explain: "عرف أبو سفيان بخروج المسلمين، فمال بالقافلة نحو ساحل البحر ونجا، وأرسل يستنفر قريشاً.",
    },
  ],
};

/** Explanations for each event's first quiz question, keyed by slug. */
export const firstExplain: Record<string, string> = {
  badr: "أشار الحُباب بن المنذر بالنزول عند أقرب ماء من العدو، وإغلاق ما وراءه من الآبار، فأخذ النبي ﷺ برأيه.",
};
