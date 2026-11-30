import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDisplayDate } from "./dateHelpers.js";

/**
 * Generates a clean, safe filename for the downloaded PDF.
 * Strips special characters, converts spaces to underscores, and caps at 40 chars.
 * 
 * @param {string} title
 * @returns {string} e.g. "Software_Architecture_Patterns.pdf"
 */
export function generatePdfFilename(title) {
  const cleanTitle = (title || "Lecture_Note")
    .replace(/[^a-zA-Z0-9_\- ]/g, "")
    .replace(/\s+/g, "_")
    .substring(0, 40);

  return `${cleanTitle || "Lecture_Note"}.pdf`;
}

/**
 * Generates and downloads an attractive, dense, paper-saving academic study guide.
 * Features:
 * - ASCII Mind Map / Big Picture Diagram
 * - Learning Outcomes
 * - 1-Line Simple English Exam Definitions
 * - Structured Tables (Comparison, Steps, Criteria)
 * - Memory Tricks & Mnemonics (🧠)
 * - Real-World & Normal Examples
 * - Self-Assessment Exam Prep Table with Answers
 * - Strategic Exam Tips (🎯)
 * - Explicit (AI) annotations on textbook-supplemented points
 * - Compact spacing with no wasted paper gaps
 * 
 * @param {{
 *   note: object,
 *   subjectName?: string,
 *   subjectColor?: string
 * }} params
 */
export function exportNoteToPdf({ note, subjectName = "General", subjectColor = "#4f46e5" }) {
  if (!note) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  // Running header watermark on each page
  const drawHeaderWatermark = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(140, 140, 140);
    doc.text("Scriptly • Study Guide", margin, 9);
    doc.text(
      `${subjectName} • ${formatDisplayDate(note.lecture_date)}`,
      pageWidth - margin,
      9,
      { align: "right" }
    );
  };

  // Helper to add a new page when needed
  const checkPageBreak = (neededSpace = 12) => {
    if (y + neededSpace > pageHeight - 12) {
      doc.addPage();
      y = margin;
      drawHeaderWatermark();
      return true;
    }
    return false;
  };

  drawHeaderWatermark();

  // 1. Top Subject & Lecture Date Bar
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(79, 70, 229); // Indigo
  doc.text(subjectName.toUpperCase(), margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 100);
  doc.text(`Lecture Date: ${formatDisplayDate(note.lecture_date)}`, pageWidth - margin, y, {
    align: "right",
  });
  y += 4.5;

  // Accent divider line
  doc.setDrawColor(220, 225, 235);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  // 2. Note Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(20, 25, 40);
  const titleLines = doc.splitTextToSize(note.title || "Untitled Lecture Note", contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6 + 2;

  // 3. How to Use Legend / Exam Guide Banner (Compact)
  checkPageBreak(12);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y - 1.5, contentWidth, 7, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "Guide: ⭐ = Very likely exam point  •  🧠 = Memory trick  •  📌 = Real-world example  •  (AI) = Supplemented by AI",
    margin + 3,
    y + 3
  );
  y += 9.5;

  const content = note.content || {};

  // 4. Big Picture Mind Map (ASCII diagram)
  const mindMap = content.mind_map;
  if (mindMap && typeof mindMap === "string" && mindMap.trim()) {
    checkPageBreak(30);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text("0. Big Picture (Mind Map)", margin, y);
    y += 3.5;

    doc.setFont("courier", "normal");
    doc.setFontSize(7);
    doc.setTextColor(51, 65, 85);

    const mapLines = doc.splitTextToSize(mindMap.trim(), contentWidth - 6);
    const boxHeight = mapLines.length * 3.2 + 4;

    checkPageBreak(boxHeight + 2);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y - 1, contentWidth, boxHeight, 1.5, 1.5, "FD");

    doc.text(mapLines, margin + 3, y + 2.5);
    y += boxHeight + 3.5;
  }

  // 5. Learning Outcomes
  const outcomes = content.learning_outcomes;
  if (Array.isArray(outcomes) && outcomes.length > 0) {
    checkPageBreak(18);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(79, 70, 229);
    doc.text("Learning Outcomes:", margin, y);
    y += 3.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);

    for (let idx = 0; idx < outcomes.length; idx++) {
      checkPageBreak(6);
      const outcomeText = `${idx + 1}. ${outcomes[idx]}`;
      const oLines = doc.splitTextToSize(outcomeText, contentWidth - 4);
      doc.text(oLines, margin + 2, y);
      y += oLines.length * 3.6 + 0.8;
    }
    y += 2.5;
  }

  // 6. Summary Box
  const summary = content.summary;
  if (summary) {
    checkPageBreak(18);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(79, 70, 229);
    doc.text("SUMMARY", margin, y);
    y += 3.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);

    const summaryLines = doc.splitTextToSize(summary, contentWidth - 6);
    const boxHeight = summaryLines.length * 4 + 4;

    checkPageBreak(boxHeight + 2);
    doc.setFillColor(245, 247, 255);
    doc.setDrawColor(220, 225, 245);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y - 1, contentWidth, boxHeight, 1.5, 1.5, "FD");

    doc.text(summaryLines, margin + 3, y + 2.5);
    y += boxHeight + 4;
  }

  // 7. Sections (The Core Study Guide)
  const sections = content.sections || [];
  for (const section of sections) {
    checkPageBreak(20);

    // Section Heading
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);

    // Left indigo decorative accent bar
    doc.setFillColor(79, 70, 229);
    doc.rect(margin, y - 3.2, 1.8, 4.2, "F");

    doc.text(section.heading || "Section", margin + 3.5, y);
    y += 4.5;

    // Exam Definition in simple English
    if (section.exam_definition) {
      checkPageBreak(14);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);

      const defLines = doc.splitTextToSize(section.exam_definition, contentWidth - 8);
      const defHeight = defLines.length * 3.8 + 3.5;

      checkPageBreak(defHeight + 2);
      // Box with solid left indigo border
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.25);
      doc.roundedRect(margin, y - 1, contentWidth, defHeight, 1, 1, "FD");

      doc.setFillColor(79, 70, 229);
      doc.rect(margin, y - 1, 1.2, defHeight, "F");

      doc.text(defLines, margin + 4, y + 2.2);
      y += defHeight + 2.5;
    }

    // Points (Compact, Paper-Saving Spacing)
    const points = section.points || [];
    for (const point of points) {
      checkPageBreak(8);

      const isAi = Boolean(point.ai_added);
      const pointText = isAi ? `${point.text} (AI)` : point.text;

      // Small bullet dot
      doc.setFillColor(isAi ? 79 : 100, isAi ? 70 : 116, isAi ? 229 : 139);
      doc.circle(margin + 2.5, y - 0.9, 0.6, "F");

      // Text styling
      doc.setFont("helvetica", isAi ? "italic" : "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(isAi ? 30 : 45, isAi ? 35 : 55, isAi ? 50 : 72);

      const lines = doc.splitTextToSize(pointText, contentWidth - 7);
      doc.text(lines, margin + 5.5, y);
      // Tight paper-saving line height: 3.8mm per line + 1mm between points
      y += lines.length * 3.8 + 1.2;
    }

    // Structured Table (if present)
    if (
      section.table &&
      Array.isArray(section.table.headers) &&
      section.table.headers.length > 0 &&
      Array.isArray(section.table.rows) &&
      section.table.rows.length > 0
    ) {
      checkPageBreak(22);
      autoTable(doc, {
        startY: y + 1,
        head: [section.table.headers],
        body: section.table.rows,
        margin: { left: margin, right: margin },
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

      y = (doc.lastAutoTable?.finalY || y) + 3;
    }

    // Memory Trick (🧠)
    if (section.memory_trick) {
      checkPageBreak(12);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);

      const trickText = section.memory_trick.startsWith("🧠")
        ? section.memory_trick
        : `🧠 Memory trick: ${section.memory_trick}`;
      const trickLines = doc.splitTextToSize(trickText, contentWidth - 6);
      const trickHeight = trickLines.length * 3.6 + 3.2;

      checkPageBreak(trickHeight + 2);
      doc.setFillColor(254, 243, 199); // Soft amber
      doc.setDrawColor(251, 191, 36);
      doc.setLineWidth(0.2);
      doc.roundedRect(margin, y - 1, contentWidth, trickHeight, 1.2, 1.2, "FD");

      doc.text(trickLines, margin + 3, y + 2);
      y += trickHeight + 2.5;
    }

    // Real-World / Worked Examples
    if (Array.isArray(section.examples) && section.examples.length > 0) {
      for (const ex of section.examples) {
        checkPageBreak(12);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8);
        doc.setTextColor(55, 65, 81);

        const exText = ex.startsWith("📌") || ex.startsWith("Example") ? ex : `📌 Example: ${ex}`;
        const exLines = doc.splitTextToSize(exText, contentWidth - 6);
        const exHeight = exLines.length * 3.6 + 3;

        checkPageBreak(exHeight + 2);
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.2);
        doc.roundedRect(margin, y - 1, contentWidth, exHeight, 1, 1, "FD");

        doc.text(exLines, margin + 3, y + 2);
        y += exHeight + 2;
      }
    }

    y += 2.5;
  }

  // 8. Self-Assessment Questions & Answers Table
  const selfAssessment = content.self_assessment;
  if (Array.isArray(selfAssessment) && selfAssessment.length > 0) {
    checkPageBreak(25);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text("Self-Assessment & Quick Exam Recall (With Answers)", margin, y);
    y += 2.5;

    const quizRows = selfAssessment.map((q, idx) => [
      String(idx + 1),
      q.question || "",
      q.answer || "",
    ]);

    autoTable(doc, {
      startY: y,
      head: [["#", "Exam Question", "Model Answer"]],
      body: quizRows,
      margin: { left: margin, right: margin },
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

    y = (doc.lastAutoTable?.finalY || y) + 4;
  }

  // 9. Strategic Exam Tip (🎯)
  const examTip = content.exam_tip;
  if (examTip) {
    checkPageBreak(16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(6, 78, 59); // Deep emerald

    const tipText = examTip.startsWith("🎯") ? examTip : `🎯 Exam Strategy Tip: ${examTip}`;
    const tipLines = doc.splitTextToSize(tipText, contentWidth - 6);
    const tipHeight = tipLines.length * 3.6 + 3.5;

    checkPageBreak(tipHeight + 2);
    doc.setFillColor(236, 253, 245); // Emerald 50
    doc.setDrawColor(167, 243, 208); // Emerald 200
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, y - 1, contentWidth, tipHeight, 1.5, 1.5, "FD");

    doc.text(tipLines, margin + 3, y + 2.2);
    y += tipHeight + 3.5;
  }

  // 10. Unclear Handwriting / Scribbles (if flagged by AI)
  const unclear = content.unclear || [];
  if (Array.isArray(unclear) && unclear.length > 0) {
    checkPageBreak(18);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9); // Amber
    doc.text("UNCLEAR HANDWRITING (FLAGGED BY AI)", margin, y);
    y += 3.5;

    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(120, 53, 15);

    const unclearText = `The AI could not decipher the following phrases with certainty: ${unclear
      .map((w) => `"${w}"`)
      .join(", ")}`;
    const unclearLines = doc.splitTextToSize(unclearText, contentWidth - 6);
    const boxHeight = unclearLines.length * 3.6 + 4;

    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(251, 191, 36);
    doc.roundedRect(margin, y - 1, contentWidth, boxHeight, 1.5, 1.5, "FD");

    doc.text(unclearLines, margin + 3, y + 2.5);
    y += boxHeight + 4;
  }

  // 11. Page numbering on all pages
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(140, 140, 140);
    doc.text(
      `Page ${i} of ${totalPages} • Module TICT3153 • Scriptly Study Notes`,
      pageWidth / 2,
      pageHeight - 6,
      { align: "center" }
    );
  }

  // Save the PDF
  const filename = generatePdfFilename(note.title);
  doc.save(filename);
}
