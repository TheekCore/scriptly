import { describe, it, expect } from "vitest";
import {
  sanitizePdfText,
  generatePdfFilename,
  generateCombinedPdfFilename,
  sortNotesForPdf,
  buildNotePdfDocument,
  buildCombinedNotesPdfDocument,
  exportNoteToPdf,
  exportCombinedNotesToPdf,
} from "./pdf.js";

describe("PDF Text Sanitizer (sanitizePdfText)", () => {
  it("replaces common study emojis and Unicode arrows with clean PDF-safe text", () => {
    expect(sanitizePdfText("⭐ Important → Check 🧠 Trick")).toBe(
      "[Exam] Important -> Check [Memory Trick] Trick"
    );
    expect(sanitizePdfText("📌 Example: A ≤ B × C")).toBe(
      "[Example] Example: A <= B x C"
    );
  });

  it("strips unsupported pictograph emojis without leaving garbled bytes", () => {
    expect(sanitizePdfText("Hello 🚀🎉 World")).toBe("Hello World");
    expect(sanitizePdfText(null)).toBe("");
  });
});

describe("PDF Export Helper (generatePdfFilename)", () => {
  it("converts spaces to underscores and appends .pdf", () => {
    expect(generatePdfFilename("Computer Networks Lecture 1")).toBe(
      "Computer_Networks_Lecture_1.pdf"
    );
  });

  it("removes unsafe characters for file systems", () => {
    expect(generatePdfFilename("OS: Process / Threads & Sync?")).toBe(
      "OS_Process_Threads_Sync.pdf"
    );
  });

  it("caps long titles at 40 characters before extension", () => {
    const veryLongTitle = "A".repeat(80);
    const filename = generatePdfFilename(veryLongTitle);
    expect(filename).toBe(`${"A".repeat(40)}.pdf`);
  });

  it("falls back to Lecture_Note.pdf if title is empty or undefined", () => {
    expect(generatePdfFilename("")).toBe("Lecture_Note.pdf");
    expect(generatePdfFilename(null)).toBe("Lecture_Note.pdf");
    expect(generatePdfFilename(undefined)).toBe("Lecture_Note.pdf");
  });
});

describe("Combined PDF Filename Helper (generateCombinedPdfFilename)", () => {
  it("formats subject name cleanly for full combined notes", () => {
    expect(generateCombinedPdfFilename("Software Engineering")).toBe(
      "Software_Engineering_Combined_Notes.pdf"
    );
  });

  it("uses Summary_Pack suffix when summaryOnly is true", () => {
    expect(generateCombinedPdfFilename("Computer Networks", true)).toBe(
      "Computer_Networks_Summary_Pack.pdf"
    );
  });

  it("falls back to Subject when empty", () => {
    expect(generateCombinedPdfFilename("")).toBe("Subject_Combined_Notes.pdf");
  });
});

describe("Combined PDF Sorting (sortNotesForPdf)", () => {
  const sampleNotes = [
    { id: "n3", lecture_date: "2026-11-15", created_at: "2026-11-15T10:00:00Z" },
    { id: "n1", lecture_date: "2026-11-01", created_at: "2026-11-01T09:00:00Z" },
    { id: "n2", lecture_date: "2026-11-08", created_at: "2026-11-08T14:00:00Z" },
  ];

  it("sorts notes oldest to newest (chronological study order) by default", () => {
    const sorted = sortNotesForPdf(sampleNotes, "asc");
    expect(sorted.map((n) => n.id)).toEqual(["n1", "n2", "n3"]);
  });

  it("sorts notes newest to oldest when desc is requested", () => {
    const sorted = sortNotesForPdf(sampleNotes, "desc");
    expect(sorted.map((n) => n.id)).toEqual(["n3", "n2", "n1"]);
  });

  it("does not mutate the original array and handles non-array input safely", () => {
    const copyBefore = [...sampleNotes];
    sortNotesForPdf(sampleNotes, "asc");
    expect(sampleNotes).toEqual(copyBefore);
    expect(sortNotesForPdf(null)).toEqual([]);
  });
});

describe("Multi-Page PDF Pagination & Execution Safety", () => {
  const makeLongNote = (id, title, date) => ({
    id,
    title,
    lecture_date: date,
    content: {
      summary: "This lecture explores advanced system architectures and scalability patterns.",
      sections: Array.from({ length: 6 }, (_, sIdx) => ({
        heading: `Section ${sIdx + 1}: Core Concepts`,
        exam_definition: "System = an interconnected set of components working together.",
        points: Array.from({ length: 12 }, (_, pIdx) => ({
          text: `Key concept ${pIdx + 1} explaining how components scale reliably under heavy concurrent university load.`,
          ai_added: pIdx % 2 === 1,
        })),
        memory_trick: "ACID -> Atomicity, Consistency, Isolation, Durability",
        examples: ["Example: Online university registration system handling exam enrollments."],
      })),
    },
  });

  it("generates multiple pages for a long single lecture note", () => {
    const longNote = makeLongNote("n1", "Distributed Systems Lecture", "2026-11-20");
    const doc = buildNotePdfDocument({ note: longNote, subjectName: "Computer Science" });
    expect(doc).not.toBeNull();
    expect(doc.internal.getNumberOfPages()).toBeGreaterThan(1);
  });

  it("generates multiple pages for combined notes across multiple dates", () => {
    const notes = [
      makeLongNote("n1", "Lecture 1: Fundamentals", "2026-11-01"),
      makeLongNote("n2", "Lecture 2: Protocols", "2026-11-08"),
    ];
    const doc = buildCombinedNotesPdfDocument({
      notes,
      subjectName: "Networks",
      pageBreakBetweenNotes: false,
    });
    expect(doc).not.toBeNull();
    expect(doc.internal.getNumberOfPages()).toBeGreaterThan(2);
  });

  it("respects pageBreakBetweenNotes option", () => {
    const shortNote = (id, date) => ({
      id,
      title: `Short Note ${id}`,
      lecture_date: date,
      content: {
        summary: "Quick summary.",
        sections: [{ heading: "Topic", points: [{ text: "Single bullet point.", ai_added: false }] }],
      },
    });
    const doc = buildCombinedNotesPdfDocument({
      notes: [shortNote("1", "2026-11-01"), shortNote("2", "2026-11-02"), shortNote("3", "2026-11-03")],
      subjectName: "Ethics",
      pageBreakBetweenNotes: true,
    });
    expect(doc.internal.getNumberOfPages()).toBeGreaterThanOrEqual(3);
  });

  it("handles null or empty inputs safely without throwing", () => {
    expect(() => exportNoteToPdf({ note: null })).not.toThrow();
    expect(() => exportCombinedNotesToPdf({ notes: [] })).not.toThrow();
    expect(() => exportCombinedNotesToPdf({ notes: null })).not.toThrow();
  });
});
