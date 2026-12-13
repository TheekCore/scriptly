import { formatDisplayDate } from "./dateHelpers.js";

/**
 * Non-mutating Fisher-Yates shuffle for flashcards and quiz questions.
 *
 * @param {Array<T>} items
 * @returns {Array<T>}
 */
export function shuffleItems(items = []) {
  if (!Array.isArray(items)) return [];
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Extracts instant active-recall Memory Cards directly from saved lecture notes
 * inside a subject (definitions, self-assessment Q&A, memory tricks, exam tips, and summaries).
 *
 * @param {Array<object>} notes
 * @returns {Array<{ id: string, front: string, back: string, hint: string, topic: string, date: string, source: string }>}
 */
export function buildMemoryCardsFromNotes(notes = []) {
  if (!Array.isArray(notes) || notes.length === 0) return [];

  const cards = [];
  const seenFronts = new Set();

  const addCard = (card) => {
    const key = card.front.trim().toLowerCase();
    if (!key || !card.back.trim() || seenFronts.has(key)) return;
    seenFronts.add(key);
    cards.push(card);
  };

  notes.forEach((note, nIdx) => {
    const content = note?.content || {};
    const dateLabel = formatDisplayDate(note?.lecture_date);
    const noteTitle = note?.title || `Lecture ${nIdx + 1}`;
    const sections = Array.isArray(content.sections) ? content.sections : [];

    // 1. Extract exam definitions & memory tricks from each section
    sections.forEach((sec, sIdx) => {
      const heading = sec?.heading || noteTitle;
      const trick = (sec?.memory_trick || "").replace(/^🧠\s*(Memory trick:)?\s*/i, "").trim();

      if (sec?.exam_definition && typeof sec.exam_definition === "string") {
        const defText = sec.exam_definition.trim();
        const eqIdx = defText.indexOf("=");
        const front =
          eqIdx > 2 && eqIdx < 50
            ? `Define: ${defText.slice(0, eqIdx).trim()}`
            : `Explain: ${heading}`;
        const back = eqIdx > 2 && eqIdx < 50 ? defText.slice(eqIdx + 1).trim() : defText;

        addCard({
          id: `${note.id || nIdx}-def-${sIdx}`,
          front,
          back,
          hint: trick,
          topic: heading,
          date: dateLabel,
          source: "note",
        });
      } else if (trick) {
        const firstPoint = sec?.points?.[0]?.text || "";
        addCard({
          id: `${note.id || nIdx}-trick-${sIdx}`,
          front: `Memory Trick for: ${heading}`,
          back: trick + (firstPoint ? `\n\nKey concept: ${firstPoint}` : ""),
          hint: noteTitle,
          topic: heading,
          date: dateLabel,
          source: "note",
        });
      }
    });

    // 2. Extract self-assessment Q&A
    const qaList = Array.isArray(content.self_assessment) ? content.self_assessment : [];
    qaList.forEach((qa, qIdx) => {
      if (qa?.question && qa?.answer) {
        addCard({
          id: `${note.id || nIdx}-qa-${qIdx}`,
          front: qa.question.trim(),
          back: qa.answer.trim(),
          hint: "",
          topic: noteTitle,
          date: dateLabel,
          source: "note",
        });
      }
    });

    // 3. Extract exam tip if available
    if (content.exam_tip && typeof content.exam_tip === "string") {
      addCard({
        id: `${note.id || nIdx}-tip`,
        front: `Exam Strategy Tip: ${noteTitle}`,
        back: content.exam_tip.replace(/^🎯\s*(Exam Strategy Tip:)?\s*/i, "").trim(),
        hint: "How to earn full exam marks",
        topic: noteTitle,
        date: dateLabel,
        source: "note",
      });
    }

    // 4. Fallback for older/compact notes without definitions or self_assessment
    const addedForThisNote = cards.some((c) => c.id.startsWith(`${note.id || nIdx}-`));
    if (!addedForThisNote && content.summary) {
      addCard({
        id: `${note.id || nIdx}-sum`,
        front: `Summarize key takeaways from: ${noteTitle}`,
        back: content.summary.trim(),
        hint: sections[0]?.heading || "",
        topic: noteTitle,
        date: dateLabel,
        source: "note",
      });
    }
  });

  return cards;
}

/**
 * Builds multiple-choice quiz questions from saved subject notes by pairing each Q&A
 * with 3 distractors drawn from other notes/sections in the subject.
 * Returns empty array if fewer than 4 distinct answers exist (prompts AI Quiz generation).
 *
 * @param {Array<object>} notes
 * @returns {Array<{ id: string, question: string, options: string[], correctIndex: number, explanation: string, topic: string, source: string }>}
 */
export function buildQuizFromNotes(notes = []) {
  const cards = buildMemoryCardsFromNotes(notes);
  if (cards.length < 4) return [];

  // Pool of clean concise answers for distractors
  const answerPool = Array.from(
    new Set(
      cards
        .map((c) => c.back.split("\n")[0].trim())
        .filter((a) => a.length > 0 && a.length <= 200)
    )
  );

  if (answerPool.length < 4) return [];

  const questions = [];

  cards.forEach((card, idx) => {
    const correctAnswer = card.back.split("\n")[0].trim();
    if (!correctAnswer || correctAnswer.length > 200) return;

    const distractors = answerPool
      .filter((a) => a !== correctAnswer)
      .slice(0, 12);

    if (distractors.length < 3) return;

    // Deterministic rotation of distractors + shuffle options
    const pickedDistractors = [
      distractors[idx % distractors.length],
      distractors[(idx + 1) % distractors.length],
      distractors[(idx + 2) % distractors.length],
    ];

    const uniqueDistractors = Array.from(new Set(pickedDistractors));
    if (uniqueDistractors.length < 3) return;

    const options = shuffleItems([correctAnswer, ...uniqueDistractors.slice(0, 3)]);
    const correctIndex = options.indexOf(correctAnswer);

    questions.push({
      id: `note-q-${card.id}`,
      question: card.front,
      options,
      correctIndex,
      explanation: `From "${card.topic}" (${card.date}): ${correctAnswer}`,
      topic: card.topic,
      source: "note",
    });
  });

  return questions.slice(0, 12);
}

/**
 * Condenses all saved notes inside a subject into a clean text digest for Gemini
 * (capped at maxChars to stay fast and under backend limits).
 *
 * @param {Array<object>} notes
 * @param {number} maxChars
 * @returns {string}
 */
export function buildSubjectNotesDigest(notes = [], maxChars = 18000) {
  if (!Array.isArray(notes) || notes.length === 0) return "";

  const blocks = notes.map((note) => {
    const content = note?.content || {};
    const lines = [
      `=== LECTURE: ${note?.title || "Untitled"} (${formatDisplayDate(note?.lecture_date)}) ===`,
    ];

    if (content.summary) {
      lines.push(`Summary: ${content.summary}`);
    }

    if (Array.isArray(content.sections)) {
      for (const sec of content.sections) {
        if (sec?.heading) lines.push(`Section: ${sec.heading}`);
        if (sec?.exam_definition) lines.push(`Definition: ${sec.exam_definition}`);
        if (sec?.memory_trick) lines.push(`Trick: ${sec.memory_trick}`);
        if (Array.isArray(sec?.points)) {
          for (const pt of sec.points.slice(0, 6)) {
            if (pt?.text) lines.push(`- ${pt.text}`);
          }
        }
      }
    }

    return lines.join("\n");
  });

  const combined = blocks.join("\n\n");
  return combined.length > maxChars ? combined.slice(0, maxChars) : combined;
}
