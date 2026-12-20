/**
 * Constructs the prompt sent to Google Gemini to structure raw lecture notes into
 * publication-grade, comprehensive university study notes.
 * 
 * Generates:
 * - Learning Outcomes
 * - Concise Summary
 * - Numbered Sections with Exam Importance
 * - Exam Definitions in Simple English
 * - Dense, High-Yield Explanations & Points
 * - Step-by-Step Worked Calculations (when math/bitwise/algorithmic)
 * - Comparison & Classification Tables
 * - Memory Tricks & Mnemonics
 * - Real-World & Intuitive Examples
 * - Self-Assessment Exam Prep Questions & Answers
 * - Strategic Exam Tips
 * 
 * @param {string} subject - Name of the academic subject (e.g. "Software Engineering")
 * @param {string} text - Raw keyword or lecture text typed by the student
 * @returns {string} - Complete prompt instruction
 */
export function buildNotePrompt(subject, text = "") {
  return `You are an elite university professor and master note-taking tutor.
Subject: ${subject || "General"}
The student's rough input is from lecture photos and/or this text: """${text || ""}"""

YOUR MISSION:
Convert the student's rough notes into a complete, beautiful, exam-ready study guide (similar to high-grade academic course packs).

STRICT PEDAGOGICAL REQUIREMENTS:
1. PRESERVE & EXPAND: Keep EVERY concept, keyword, and formula from the student's input. Expand each with standard textbook explanations, clear definitions, and concrete examples.
2. LEARNING OUTCOMES: Provide 3 to 5 clear, actionable learning outcomes.
3. EXAM DEFINITIONS: For each key concept, give a crisp 1-2 sentence definition in simple, crystal-clear English (e.g. "Term = definition stating facts without jumping to solutions.").
4. COMPACT EXPLANATIONS: Provide high-yield, compact points explaining the "Why", "How", and core rules. Avoid fluff or excessive empty spacing.
5. STEP-BY-STEP CALCULATIONS (AUTOMATIC WHEN NEEDED): Whenever the topic or input involves math, binary/bitwise operations (AND, OR, XOR, bit shifts, bitwise addition/subtraction), number base conversions, subnetting, truth tables, Big-O/complexity, or formulas, ALWAYS include "calculation_steps" with every intermediate step clearly worked out (aligned digits/bits, carry bits, intermediate values, and final answer) even if the student did not explicitly ask for steps. If a section is purely theoretical with no calculations, set "calculation_steps": [].
6. TABLES: Whenever there are steps, comparisons, advantages/disadvantages, theories, or classifications, FORMAT THEM AS A TABLE with clear column headers and structured rows!
7. MEMORY TRICKS: Provide clever mnemonics, acronyms, or memory aids for lists and steps (e.g., Memory trick: "Please Ask Every Intelligent Reader" -> Problem, Alternatives, Evaluate, Implement, Review).
8. REAL-WORLD EXAMPLES: Provide 1-2 realistic, practical examples showing how the concepts apply in real situations.
9. SELF-ASSESSMENT QUIZ: Include 3 to 5 rapid-fire exam questions (True/False, Fill in the blanks, or Short Answer) with exact answers.
10. EXAM TIP: Provide a practical tip on how examiners test this topic and how to frame the answer.
11. ACADEMIC HONESTY: Mark "ai_added": true for every definition, explanation point, or example supplemented by AI from textbook knowledge. Set "ai_added": false for points directly originating from the student's text.
12. UNCLEAR HANDWRITING: If any handwriting or scribbles cannot be read with certainty, list them in "unclear" and NEVER guess.
13. NO EMOJIS OR ASCII DIAGRAMS: Do NOT include Unicode emojis or ASCII tree/mind-map diagrams in your output; use plain, clean English text and tables instead.

OUTPUT JSON FORMAT (Return ONLY valid JSON in exactly this shape, with no extra text):
{"title": string, "summary": string, "sections": [{"heading": string, "exam_definition": string, "points": [{"text": string, "ai_added": boolean}], "calculation_steps": [{"title": string, "steps": [string], "final_answer": string}], "examples": [string], "memory_trick": string, "table": {"headers": [string], "rows": [[string]]}}], "learning_outcomes": [string], "self_assessment": [{"question": string, "answer": string}], "exam_tip": string, "unclear": [string]}

Example JSON values:
{
  "title": "Module Code - Topic Title Study Notes",
  "summary": "3 to 5 sentence high-yield summary of the entire lecture.",
  "learning_outcomes": [
    "Use the 5-step process...",
    "Perform step-by-step bitwise operations..."
  ],
  "sections": [
    {
      "heading": "1. Topic Heading (High Exam Yield)",
      "exam_definition": "Key Term = simple English definition.",
      "points": [
        { "text": "Detailed explanation point explaining rules, context, or mechanics.", "ai_added": true }
      ],
      "calculation_steps": [
        {
          "title": "Worked Example: Bitwise Addition (1011 + 0110)",
          "steps": [
            "Step 1: Align bits from right to left: 1011 (11) and 0110 (6).",
            "Step 2: Bit 0 (rightmost): 1 + 0 = 1, carry = 0.",
            "Step 3: Bit 1: 1 + 1 = 0, carry = 1.",
            "Step 4: Bit 2: 0 + 1 + carry(1) = 0, carry = 1.",
            "Step 5: Bit 3: 1 + 0 + carry(1) = 0, carry = 1 -> overflow bit 1."
          ],
          "final_answer": "10001 (Decimal: 17)"
        }
      ],
      "examples": [
        "Example: Real-world scenario illustrating the concept."
      ],
      "memory_trick": "Memory trick: Acronym -> Meaning.",
      "table": {
        "headers": ["Step / Item", "Name", "One-line Meaning"],
        "rows": [
          ["1", "First Step", "Clear explanation"],
          ["2", "Second Step", "Clear explanation"]
        ]
      }
    }
  ],
  "self_assessment": [
    {
      "question": "What is the most critical step in ...?",
      "answer": "Step 1: Develop a problem statement"
    }
  ],
  "exam_tip": "For exam case questions: (1) Define key terms, (2) List stakeholders, (3) Evaluate with 2 approaches, (4) Defend your final choice.",
  "unclear": []
}`;
}

/**
 * Constructs the prompt sent to Google Gemini to build Subject Memory Cards & Quiz.
 * 
 * @param {string} subject - Name of the academic subject
 * @param {string} notesDigest - Condensed text summary of saved lecture notes in this subject
 * @returns {string}
 */
export function buildStudyPackPrompt(subject, notesDigest = "") {
  return `You are an expert university exam tutor creating active-recall Memory Cards and an exam-style Multiple-Choice Quiz.
Subject: ${subject || "General"}
Lecture Notes Digest from this subject:
"""${notesDigest}"""

YOUR TASK:
Based ONLY on the subject notes provided above (plus standard textbook clarity), create:
1. "flashcards": 8 to 12 concise Memory Cards covering key definitions, memory tricks/mnemonics, comparisons, and high-yield exam concepts.
   - "front": A clear, crisp question or term prompt (e.g. "Define: Stakeholder" or "What are the 5 steps in the ethical decision process?").
   - "back": Simple-English exam-ready answer (1-3 sentences).
   - "hint": Optional short memory trick or mnemonic (or "" if none).
   - "topic": Short topic/lecture label.
2. "quiz": 6 to 10 challenging but fair Multiple-Choice Questions (MCQs) to test understanding.
   - "question": Clear exam question.
   - "options": Exactly 4 distinct plausible options (strings).
   - "correctIndex": Integer 0, 1, 2, or 3 indicating the single correct option.
   - "explanation": Crisp 1-2 sentence explanation of why the correct answer is right.
   - "topic": Short topic/lecture label.

Use simple English. Do NOT invent unrelated syllabus topics that are absent from the notes.
Return ONLY valid JSON in exactly this shape, with no markdown codeblocks or extra text:
{"flashcards": [{"front": string, "back": string, "hint": string, "topic": string}], "quiz": [{"question": string, "options": [string, string, string, string], "correctIndex": number, "explanation": string, "topic": string}]}`;
}
