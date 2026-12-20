import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDisplayDate } from "./dateHelpers.js";

const PDF_MARGIN = 14;
const PDF_TOP_START = 15;
const PDF_BOTTOM_SAFE = 14;

/**
 * Sanitizes text for jsPDF's built-in Helvetica & Courier fonts (WinAnsi / Latin-1).
 * Replaces common study emojis, arrows, and dashes with clean ASCII equivalents and
 * strips unsupported Unicode emojis/symbols so PDF exports never show garbled characters.
 * 
 * @param {string} input
 * @returns {string}
 */
export function sanitizePdfText(input = "") {
  if (input === null || input === undefined) return "";
  let text = String(input);

  // Replace common study emojis with clean readable text tags
  const replacements = [
    [/⭐/g, "[Exam] "],
    [/🧠/g, "[Memory Trick] "],
    [/📌/g, "[Example] "],
    [/🎯/g, "[Exam Tip] "],
    [/⚠️?/g, "[Warning] "],
    [/✅/g, "[Yes] "],
    [/❌/g, "[No] "],
    [/🧮/g, "[Calc] "],
    [/[📅💡🗺️✍️📚📝🔍📸📄🗑️✨]/g, ""],
    [/→/g, "->"],
    [/←/g, "<-"],
    [/↔/g, "<->"],
    [/⇒/g, "=>"],
    [/[–—]/g, "-"],
    [/[“”]/g, '"'],
    [/[‘’]/g, "'"],
    [/≤/g, "<="],
    [/≥/g, ">="],
    [/≠/g, "!="],
    [/×/g, "x"],
    [/÷/g, "/"],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  // Strip any remaining surrogate-pair emojis, pictographs, variation selectors, ZWJ
  text = text.replace(
    /[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0E\uFE0F\u200D]/gu,
    ""
  );

  // Strip any remaining non-WinAnsi characters (> 0xFF except bullet • \u2022)
  text = text.replace(/[^\x09\x0A\x0D\x20-\xFF\u2022]/g, "");

  // Clean up duplicate spaces introduced by stripped emojis (while preserving newlines)
  return text
    .split("\n")
    .map((line) => line.replace(/ {2,}/g, " ").trimEnd())
    .join("\n")
    .trim();
}

/**
 * Generates a clean, safe filename for a single note PDF.
 * Strips special characters, converts spaces to underscores, and caps at 40 chars.
 * 
 * @param {string} title
 * @returns {string} e.g. "Software_Architecture_Patterns.pdf"
 */
export function generatePdfFilename(title) {
  const cleanTitle = sanitizePdfText(title || "Lecture_Note")
    .replace(/[^a-zA-Z0-9_\- ]/g, "")
    .replace(/\s+/g, "_")
    .substring(0, 40);

  return `${cleanTitle || "Lecture_Note"}.pdf`;
}

/**
 * Generates a clean filename for a combined subject PDF.
 * 
 * @param {string} subjectName
 * @param {boolean} summaryOnly
 * @returns {string} e.g. "Software_Engineering_Combined_Notes.pdf"
 */
export function generateCombinedPdfFilename(subjectName, summaryOnly = false) {
  const cleanSubject =
    sanitizePdfText(subjectName || "Subject")
      .replace(/[^a-zA-Z0-9_\- ]/g, "")
      .replace(/\s+/g, "_")
      .substring(0, 30) || "Subject";

  const suffix = summaryOnly ? "Summary_Pack" : "Combined_Notes";
  return `${cleanSubject}_${suffix}.pdf`;
}

/**
 * Sorts notes for combined PDF generation by lecture_date (and created_at tiebreaker).
 * 
 * @param {Array<object>} notes
 * @param {"asc" | "desc"} sortOrder
 * @returns {Array<object>}
 */
export function sortNotesForPdf(notes = [], sortOrder = "asc") {
  if (!Array.isArray(notes)) return [];
  const factor = sortOrder === "desc" ? -1 : 1;

  return [...notes].sort((a, b) => {
    const dateA = String(a?.lecture_date || "");
    const dateB = String(b?.lecture_date || "");
    if (dateA !== dateB) {
      return dateA.localeCompare(dateB) * factor;
    }
    const createdA = String(a?.created_at || "");
    const createdB = String(b?.created_at || "");
    return createdA.localeCompare(createdB) * factor;
  });
}

/**
 * Creates a mutable PDF cursor & pagination context so helper functions and
 * page breaks always share the exact same vertical `y` position across the document.
 */
function createPdfContext(doc) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PDF_MARGIN * 2;
  const maxY = pageHeight - PDF_BOTTOM_SAFE;

  const ctx = {
    doc,
    pageWidth,
    pageHeight,
    margin: PDF_MARGIN,
    contentWidth,
    maxY,
    y: PDF_TOP_START,

    addNewPage() {
      doc.addPage();
      ctx.y = PDF_TOP_START;
    },

    checkPageBreak(neededSpace = 12) {
      if (ctx.y + neededSpace > maxY) {
        ctx.addNewPage();
        return true;
      }
      return false;
    },
  };

  return ctx;
}

/**
 * Stamps running headers and centered page numbers across EVERY page of the PDF
 * (including any pages automatically created by jsPDF-AutoTable).
 */
function applyHeadersAndFooters(doc, headerLeft, headerRight, footerLabel) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const totalPages = doc.internal.getNumberOfPages();

  const safeLeft = sanitizePdfText(headerLeft);
  const safeRight = sanitizePdfText(headerRight);
  const safeFooter = sanitizePdfText(footerLabel);

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(140, 140, 140);

    // Running Header
    doc.text(safeLeft, PDF_MARGIN, 8.5);
    doc.text(safeRight, pageWidth - PDF_MARGIN, 8.5, { align: "right" });

    // Running Footer
    doc.text(
      `Page ${i} of ${totalPages} • ${safeFooter}`,
      pageWidth / 2,
      pageHeight - 6,
      { align: "center" }
    );
  }
}

/**
 * Shared compact study-guide body renderer operating directly on the shared `ctx`.
 */
function renderNoteBody(ctx, note, { summaryOnly = false } = {}) {
  const { doc, margin, contentWidth } = ctx;
  const content = note.content || {};

  // Learning Outcomes
  const outcomes = content.learning_outcomes;
  if (!summaryOnly && Array.isArray(outcomes) && outcomes.length > 0) {
    ctx.checkPageBreak(14);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(79, 70, 229);
    doc.text("Learning Outcomes:", margin, ctx.y);
    ctx.y += 3.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);

    for (let idx = 0; idx < outcomes.length; idx++) {
      const outcomeText = sanitizePdfText(`${idx + 1}. ${outcomes[idx]}`);
      const oLines = doc.splitTextToSize(outcomeText, contentWidth - 4);
      const needed = oLines.length * 3.6 + 1;
      ctx.checkPageBreak(needed);
      doc.text(oLines, margin + 2, ctx.y);
      ctx.y += needed;
    }
    ctx.y += 2.5;
  }

  // Summary Box
  const summary = sanitizePdfText(content.summary);
  if (summary) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    const summaryLines = doc.splitTextToSize(summary, contentWidth - 6);
    const boxHeight = summaryLines.length * 4 + 4;

    ctx.checkPageBreak(boxHeight + 7);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(79, 70, 229);
    doc.text("SUMMARY", margin, ctx.y);
    ctx.y += 3.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);

    doc.setFillColor(245, 247, 255);
    doc.setDrawColor(220, 225, 245);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, ctx.y - 1, contentWidth, boxHeight, 1.5, 1.5, "FD");

    doc.text(summaryLines, margin + 3, ctx.y + 2.5);
    ctx.y += boxHeight + 4;
  }

  // Sections (Points, Exam Definitions, Worked Calculations, Tables, Memory Tricks, Examples)
  const sections = content.sections || [];
  for (const section of sections) {
    ctx.checkPageBreak(18);

    // Section Heading
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);

    doc.setFillColor(79, 70, 229);
    doc.rect(margin, ctx.y - 3.2, 1.8, 4.2, "F");

    const headingText = sanitizePdfText(section.heading || "Section");
    const headingLines = doc.splitTextToSize(headingText, contentWidth - 5);
    doc.text(headingLines, margin + 3.5, ctx.y);
    ctx.y += headingLines.length * 4.4 + 0.5;

    // Exam Definition in simple English
    if (section.exam_definition) {
      const defText = sanitizePdfText(section.exam_definition);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      const defLines = doc.splitTextToSize(defText, contentWidth - 8);
      const defHeight = defLines.length * 3.8 + 3.5;

      ctx.checkPageBreak(defHeight + 3);

      doc.setTextColor(30, 41, 59);
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.25);
      doc.roundedRect(margin, ctx.y - 1, contentWidth, defHeight, 1, 1, "FD");

      doc.setFillColor(79, 70, 229);
      doc.rect(margin, ctx.y - 1, 1.2, defHeight, "F");

      doc.text(defLines, margin + 4, ctx.y + 2.2);
      ctx.y += defHeight + 2.5;
    }

    // Points (compact paper-saving spacing, line-by-line page break safety)
    const points = section.points || [];
    if (!summaryOnly || !section.exam_definition) {
      const pointsToRender = summaryOnly ? points.slice(0, 3) : points;
      for (const point of pointsToRender) {
        const isAi = Boolean(point.ai_added);
        const rawPoint = sanitizePdfText(point.text || "");
        const pointText = isAi ? `${rawPoint} (AI)` : rawPoint;

        doc.setFont("helvetica", isAi ? "italic" : "normal");
        doc.setFontSize(8.5);
        const lines = doc.splitTextToSize(pointText, contentWidth - 7);
        const needed = lines.length * 3.8 + 1.4;

        ctx.checkPageBreak(needed);

        doc.setFillColor(isAi ? 79 : 100, isAi ? 70 : 116, isAi ? 229 : 139);
        doc.circle(margin + 2.5, ctx.y - 0.9, 0.6, "F");

        doc.setTextColor(isAi ? 30 : 45, isAi ? 35 : 55, isAi ? 50 : 72);
        doc.text(lines, margin + 5.5, ctx.y);
        ctx.y += needed;
      }
    }

    // Step-by-Step Worked Calculations (rendered cleanly in monospace Courier)
    if (!summaryOnly && Array.isArray(section.calculation_steps) && section.calculation_steps.length > 0) {
      for (const calc of section.calculation_steps) {
        const calcTitle = sanitizePdfText(calc?.title || "Worked Calculation");
        const stepLines = [];
        if (Array.isArray(calc?.steps)) {
          for (const s of calc.steps) {
            const wrapped = doc.splitTextToSize(sanitizePdfText(s), contentWidth - 8);
            stepLines.push(...wrapped);
          }
        }
        const finalAns = calc?.final_answer
          ? sanitizePdfText(`Answer: ${calc.final_answer}`)
          : "";

        const boxHeight =
          6 +
          stepLines.length * 3.6 +
          (finalAns ? 5.5 : 1.5);

        if (boxHeight < ctx.maxY - PDF_TOP_START) {
          ctx.checkPageBreak(boxHeight + 3);
        } else {
          ctx.checkPageBreak(20);
        }

        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.3);
        doc.roundedRect(margin, ctx.y - 1, contentWidth, boxHeight, 1.2, 1.2, "FD");

        // Calculation Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(55, 48, 163);
        doc.text(calcTitle, margin + 3, ctx.y + 2.8);
        let innerY = ctx.y + 6.5;

        // Steps
        doc.setFont("courier", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);
        if (stepLines.length > 0) {
          doc.text(stepLines, margin + 3, innerY);
          innerY += stepLines.length * 3.6;
        }

        // Final Answer
        if (finalAns) {
          doc.setFont("courier", "bold");
          doc.setFontSize(8);
          doc.setTextColor(6, 95, 70);
          doc.text(finalAns, margin + 3, innerY + 1.5);
        }

        ctx.y += boxHeight + 3;
      }
    }

    // Structured Table
    if (
      !summaryOnly &&
      section.table &&
      Array.isArray(section.table.headers) &&
      section.table.headers.length > 0 &&
      Array.isArray(section.table.rows) &&
      section.table.rows.length > 0
    ) {
      ctx.checkPageBreak(22);
      const safeHeaders = section.table.headers.map((h) => sanitizePdfText(h));
      const safeRows = section.table.rows.map((row) =>
        Array.isArray(row) ? row.map((cell) => sanitizePdfText(cell)) : []
      );

      autoTable(doc, {
        startY: ctx.y + 1,
        head: [safeHeaders],
        body: safeRows,
        margin: {
          top: PDF_TOP_START,
          bottom: PDF_BOTTOM_SAFE,
          left: margin,
          right: margin,
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 1.5,
          textColor: [30, 41, 59],
          lineColor: [226, 232, 240],
          lineWidth: 0.2,
          overflow: "linebreak",
        },
        headStyles: {
          fillColor: [241, 245, 249],
          textColor: [15, 23, 42],
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [255, 255, 255],
        },
      });

      ctx.y = (doc.lastAutoTable?.finalY || ctx.y) + 3.5;
    }

    // Memory Trick
    if (section.memory_trick) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);

      const cleanedTrick = sanitizePdfText(section.memory_trick);
      const trickText = /^\[?Memory trick/i.test(cleanedTrick)
        ? cleanedTrick
        : `Memory trick: ${cleanedTrick}`;
      const trickLines = doc.splitTextToSize(trickText, contentWidth - 6);
      const trickHeight = trickLines.length * 3.6 + 3.2;

      ctx.checkPageBreak(trickHeight + 2.5);

      doc.setTextColor(30, 41, 59);
      doc.setFillColor(254, 243, 199);
      doc.setDrawColor(251, 191, 36);
      doc.setLineWidth(0.2);
      doc.roundedRect(margin, ctx.y - 1, contentWidth, trickHeight, 1.2, 1.2, "FD");

      doc.text(trickLines, margin + 3, ctx.y + 2);
      ctx.y += trickHeight + 2.5;
    }

    // Real-World / Worked Examples
    if (!summaryOnly && Array.isArray(section.examples) && section.examples.length > 0) {
      for (const ex of section.examples) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8);

        const cleanedEx = sanitizePdfText(ex);
        const exText = /^\[?Example/i.test(cleanedEx) ? cleanedEx : `Example: ${cleanedEx}`;
        const exLines = doc.splitTextToSize(exText, contentWidth - 6);
        const exHeight = exLines.length * 3.6 + 3;

        ctx.checkPageBreak(exHeight + 2.5);

        doc.setTextColor(55, 65, 81);
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.2);
        doc.roundedRect(margin, ctx.y - 1, contentWidth, exHeight, 1, 1, "FD");

        doc.text(exLines, margin + 3, ctx.y + 2);
        ctx.y += exHeight + 2;
      }
    }

    ctx.y += 2;
  }

  // Self-Assessment Questions & Answers Table
  const selfAssessment = content.self_assessment;
  if (!summaryOnly && Array.isArray(selfAssessment) && selfAssessment.length > 0) {
    ctx.checkPageBreak(24);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text("Self-Assessment & Quick Exam Recall (With Answers)", margin, ctx.y);
    ctx.y += 2.5;

    const quizRows = selfAssessment.map((q, idx) => [
      String(idx + 1),
      sanitizePdfText(q.question || ""),
      sanitizePdfText(q.answer || ""),
    ]);

    autoTable(doc, {
      startY: ctx.y,
      head: [["#", "Exam Question", "Model Answer"]],
      body: quizRows,
      margin: {
        top: PDF_TOP_START,
        bottom: PDF_BOTTOM_SAFE,
        left: margin,
        right: margin,
      },
      columnStyles: {
        0: { cellWidth: 8 },
        1: { cellWidth: 90 },
        2: { cellWidth: "auto" },
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 1.5,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: "bold",
      },
    });

    ctx.y = (doc.lastAutoTable?.finalY || ctx.y) + 4;
  }

  // Strategic Exam Tip
  const examTip = sanitizePdfText(content.exam_tip);
  if (examTip) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    const tipText = /^\[?Exam/i.test(examTip) ? examTip : `Exam Strategy Tip: ${examTip}`;
    const tipLines = doc.splitTextToSize(tipText, contentWidth - 6);
    const tipHeight = tipLines.length * 3.6 + 3.5;

    ctx.checkPageBreak(tipHeight + 3);

    doc.setTextColor(6, 78, 59);
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(167, 243, 208);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, ctx.y - 1, contentWidth, tipHeight, 1.5, 1.5, "FD");

    doc.text(tipLines, margin + 3, ctx.y + 2.2);
    ctx.y += tipHeight + 3.5;
  }

  // Unclear Handwriting / Scribbles
  const unclear = content.unclear || [];
  if (!summaryOnly && Array.isArray(unclear) && unclear.length > 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);

    const unclearText = sanitizePdfText(
      `The AI could not decipher the following phrases with certainty: ${unclear
        .map((w) => `"${w}"`)
        .join(", ")}`
    );
    const unclearLines = doc.splitTextToSize(unclearText, contentWidth - 6);
    const boxHeight = unclearLines.length * 3.6 + 4;

    ctx.checkPageBreak(boxHeight + 7);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text("UNCLEAR HANDWRITING (FLAGGED BY AI)", margin, ctx.y);
    ctx.y += 3.5;

    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(120, 53, 15);
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(251, 191, 36);
    doc.roundedRect(margin, ctx.y - 1, contentWidth, boxHeight, 1.5, 1.5, "FD");

    doc.text(unclearLines, margin + 3, ctx.y + 2.5);
    ctx.y += boxHeight + 4;
  }
}

/**
 * Builds the jsPDF document for a single lecture note (returned for testing or saving).
 * 
 * @param {{
 *   note: object,
 *   subjectName?: string,
 *   subjectColor?: string
 * }} params
 * @returns {jsPDF | null}
 */
export function buildNotePdfDocument({ note, subjectName = "General" }) {
  if (!note) return null;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const ctx = createPdfContext(doc);
  const { margin, pageWidth, contentWidth } = ctx;
  const safeSubject = sanitizePdfText(subjectName);
  const safeTitle = sanitizePdfText(note.title || "Untitled Lecture Note");

  // 1. Top Subject & Lecture Date Bar
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(79, 70, 229);
  doc.text(safeSubject.toUpperCase(), margin, ctx.y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 100);
  doc.text(`Lecture Date: ${formatDisplayDate(note.lecture_date)}`, pageWidth - margin, ctx.y, {
    align: "right",
  });
  ctx.y += 4.5;

  doc.setDrawColor(220, 225, 235);
  doc.setLineWidth(0.4);
  doc.line(margin, ctx.y, pageWidth - margin, ctx.y);
  ctx.y += 5;

  // 2. Note Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(20, 25, 40);
  const titleLines = doc.splitTextToSize(safeTitle, contentWidth);
  doc.text(titleLines, margin, ctx.y);
  ctx.y += titleLines.length * 6 + 2;

  // 3. Compact Guide Banner
  ctx.checkPageBreak(12);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, ctx.y - 1.5, contentWidth, 7, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "Guide: (AI) = Supplemented textbook detail  •  Tables, Calculations, Memory Tricks & Examples included",
    margin + 3,
    ctx.y + 3
  );
  ctx.y += 9.5;

  // 4. Render Full Note Content
  renderNoteBody(ctx, note, { summaryOnly: false });

  // 5. Stamp Running Headers & Page Numbers across all pages
  applyHeadersAndFooters(
    doc,
    "Scriptly • Study Guide",
    `${safeSubject} • ${formatDisplayDate(note.lecture_date)}`,
    "Module TICT3153 • Scriptly Study Notes"
  );

  return doc;
}

/**
 * Generates and downloads a single lecture note as an attractive, multi-page PDF.
 */
export function exportNoteToPdf({ note, subjectName = "General", subjectColor = "#4f46e5" }) {
  const doc = buildNotePdfDocument({ note, subjectName, subjectColor });
  if (!doc) return;
  doc.save(generatePdfFilename(note.title));
}

/**
 * Builds the jsPDF document combining multiple notes from a subject into one PDF.
 * 
 * @param {{
 *   notes: Array<object>,
 *   subjectName?: string,
 *   sortOrder?: "asc" | "desc",
 *   pageBreakBetweenNotes?: boolean,
 *   summaryOnly?: boolean
 * }} params
 * @returns {jsPDF | null}
 */
export function buildCombinedNotesPdfDocument({
  notes = [],
  subjectName = "Subject",
  sortOrder = "asc",
  pageBreakBetweenNotes = false,
  summaryOnly = false,
}) {
  if (!Array.isArray(notes) || notes.length === 0) return null;

  const sortedNotes = sortNotesForPdf(notes, sortOrder);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const ctx = createPdfContext(doc);
  const { margin, pageWidth, contentWidth } = ctx;
  const safeSubject = sanitizePdfText(subjectName);
  const modeLabel = summaryOnly ? "Quick Revision Summary Pack" : "Complete Combined Study Notes";

  // Compute Date Range
  const validDates = sortedNotes
    .map((n) => n.lecture_date)
    .filter(Boolean)
    .sort();
  const dateRangeText =
    validDates.length > 1 && validDates[0] !== validDates[validDates.length - 1]
      ? `${formatDisplayDate(validDates[0])} - ${formatDisplayDate(validDates[validDates.length - 1])}`
      : validDates.length >= 1
      ? formatDisplayDate(validDates[0])
      : "All Dates";

  // 1. Top Combined Header Bar
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(79, 70, 229);
  doc.text(`${safeSubject.toUpperCase()} • ${modeLabel.toUpperCase()}`, margin, ctx.y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 100);
  doc.text(`Dates: ${dateRangeText}`, pageWidth - margin, ctx.y, {
    align: "right",
  });
  ctx.y += 4.5;

  doc.setDrawColor(220, 225, 235);
  doc.setLineWidth(0.4);
  doc.line(margin, ctx.y, pageWidth - margin, ctx.y);
  ctx.y += 5;

  // 2. Document Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(20, 25, 40);
  const packTitle = summaryOnly
    ? `${safeSubject} - Quick Revision Summary`
    : `${safeSubject} - Combined Study Guide`;
  const titleLines = doc.splitTextToSize(packTitle, contentWidth);
  doc.text(titleLines, margin, ctx.y);
  ctx.y += titleLines.length * 6 + 2;

  // 3. Compact Guide Banner
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, ctx.y - 1.5, contentWidth, 7, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Includes ${sortedNotes.length} lecture ${sortedNotes.length === 1 ? "note" : "notes"}  •  (AI) = Supplemented textbook detail`,
    margin + 3,
    ctx.y + 3
  );
  ctx.y += 9.5;

  // 4. Lecture Index / Dates Overview Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Lecture Index (By Date)", margin, ctx.y);
  ctx.y += 2.5;

  const indexRows = sortedNotes.map((n, idx) => {
    const cleanSummary = sanitizePdfText(n.content?.summary || "");
    return [
      String(idx + 1),
      formatDisplayDate(n.lecture_date),
      sanitizePdfText(n.title || "Untitled Lecture Note"),
      summaryOnly
        ? cleanSummary.substring(0, 90) + (cleanSummary.length > 90 ? "..." : "")
        : `${(n.content?.sections || []).length} sections`,
    ];
  });

  autoTable(doc, {
    startY: ctx.y,
    head: [["#", "Lecture Date", "Topic / Title", summaryOnly ? "Quick Overview" : "Size"]],
    body: indexRows,
    margin: {
      top: PDF_TOP_START,
      bottom: PDF_BOTTOM_SAFE,
      left: margin,
      right: margin,
    },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 28, fontStyle: "bold" },
      2: { cellWidth: summaryOnly ? 68 : "auto" },
      3: { cellWidth: summaryOnly ? "auto" : 22 },
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 1.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [238, 242, 255],
      textColor: [55, 48, 163],
      fontStyle: "bold",
    },
  });

  ctx.y = (doc.lastAutoTable?.finalY || ctx.y) + 6;

  // 5. Render Every Lecture Note Sequentially with Clear Date Banners
  for (let i = 0; i < sortedNotes.length; i++) {
    const note = sortedNotes[i];

    if (i > 0) {
      if (pageBreakBetweenNotes) {
        ctx.addNewPage();
      } else {
        ctx.checkPageBreak(36);
        ctx.y += 3;
      }
    } else {
      ctx.checkPageBreak(36);
    }

    const noteTitle = sanitizePdfText(note.title || "Untitled Lecture Note");
    const dateBadge = `Lecture Date: ${formatDisplayDate(note.lecture_date)}`;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    const nTitleLines = doc.splitTextToSize(noteTitle, contentWidth - 8);
    const headerBoxHeight = 6 + nTitleLines.length * 4.8 + 2.5;

    ctx.checkPageBreak(headerBoxHeight + 12);

    // Indigo tinted lecture header card
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, ctx.y - 1.5, contentWidth, headerBoxHeight, 1.5, 1.5, "FD");

    // Solid indigo left border accent
    doc.setFillColor(79, 70, 229);
    doc.rect(margin, ctx.y - 1.5, 2, headerBoxHeight, "F");

    // Top meta row inside box: Lecture # & Prominent Date
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(67, 56, 202);
    doc.text(`LECTURE ${i + 1} OF ${sortedNotes.length}`, margin + 4.5, ctx.y + 2.5);
    doc.text(dateBadge, pageWidth - margin - 3, ctx.y + 2.5, { align: "right" });

    // Note Title inside box
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(nTitleLines, margin + 4.5, ctx.y + 7.5);

    ctx.y += headerBoxHeight + 3.5;

    // Render this note's content using shared context
    renderNoteBody(ctx, note, { summaryOnly });

    // Subtle divider after note in continuous layout
    if (i < sortedNotes.length - 1 && !pageBreakBetweenNotes) {
      ctx.checkPageBreak(8);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.line(margin, ctx.y, pageWidth - margin, ctx.y);
      ctx.y += 4;
    }
  }

  // 6. Stamp Running Headers & Page Numbers across EVERY page of the combined document
  applyHeadersAndFooters(
    doc,
    "Scriptly • Combined Study Pack",
    `${safeSubject} (${sortedNotes.length} ${sortedNotes.length === 1 ? "Lecture" : "Lectures"})`,
    `${safeSubject} • Scriptly Combined Study Pack`
  );

  return doc;
}

/**
 * Generates and downloads a combined PDF containing multiple notes from a subject.
 */
export function exportCombinedNotesToPdf({
  notes = [],
  subjectName = "Subject",
  sortOrder = "asc",
  pageBreakBetweenNotes = false,
  summaryOnly = false,
}) {
  const doc = buildCombinedNotesPdfDocument({
    notes,
    subjectName,
    sortOrder,
    pageBreakBetweenNotes,
    summaryOnly,
  });
  if (!doc) return;
  doc.save(generateCombinedPdfFilename(subjectName, summaryOnly));
}
