import { describe, it, expect } from "vitest";
import {
  shuffleItems,
  buildMemoryCardsFromNotes,
  buildQuizFromNotes,
  buildSubjectNotesDigest,
} from "./studyHelpers.js";

describe("Study Helpers (Memory Cards & Quiz)", () => {
  const sampleNotes = [
    {
      id: "note-1",
      title: "OSI Model & TCP/IP",
      lecture_date: "2026-11-10",
      content: {
        summary: "Overview of layered networking models.",
        sections: [
          {
            heading: "Network Layer",
            exam_definition: "Routing = selecting paths across a network for packet delivery.",
            memory_trick: "Please Do Not Throw Sausage Pizza Away",
            points: [{ text: "Uses IP addresses to forward packets.", ai_added: false }],
          },
          {
            heading: "Transport Layer",
            exam_definition: "TCP = connection-oriented reliable transport protocol.",
            points: [{ text: "Provides three-way handshake.", ai_added: true }],
          },
        ],
        self_assessment: [
          {
            question: "Which protocol is connectionless and fast?",
            answer: "UDP (User Datagram Protocol)",
          },
          {
            question: "What layer handles MAC addresses?",
            answer: "Data Link Layer (Layer 2)",
          },
        ],
        exam_tip: "Always state both layer number and protocol examples.",
      },
    },
    {
      id: "note-2",
      title: "Legacy Short Note",
      lecture_date: "2026-11-12",
      content: {
        summary: "DNS translates human domain names into IP addresses.",
        sections: [{ heading: "DNS Lookup", points: [{ text: "Port 53 is used.", ai_added: false }] }],
      },
    },
  ];

  it("extracts memory cards from definitions, self_assessment, exam tips, and legacy summaries", () => {
    const cards = buildMemoryCardsFromNotes(sampleNotes);
    expect(cards.length).toBeGreaterThanOrEqual(5);

    const routingCard = cards.find((c) => c.front.includes("Define: Routing"));
    expect(routingCard).toBeDefined();
    expect(routingCard.back).toContain("selecting paths across a network");
    expect(routingCard.hint).toBe("Please Do Not Throw Sausage Pizza Away");
    expect(routingCard.date).toBe("Nov 10, 2026");

    const summaryFallback = cards.find((c) => c.front.includes("Legacy Short Note"));
    expect(summaryFallback).toBeDefined();
    expect(summaryFallback.back).toContain("DNS translates");
  });

  it("builds valid 4-option multiple-choice quiz questions when at least 4 distinct answers exist", () => {
    const quiz = buildQuizFromNotes(sampleNotes);
    expect(quiz.length).toBeGreaterThan(0);

    for (const q of quiz) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
      expect(new Set(q.options).size).toBe(4);
    }
  });

  it("returns empty arrays safely when given empty or null notes", () => {
    expect(buildMemoryCardsFromNotes([])).toEqual([]);
    expect(buildMemoryCardsFromNotes(null)).toEqual([]);
    expect(buildQuizFromNotes([])).toEqual([]);
    expect(buildSubjectNotesDigest([])).toBe("");
  });

  it("builds a clean digest capped at maxChars", () => {
    const digest = buildSubjectNotesDigest(sampleNotes, 120);
    expect(digest.length).toBeLessThanOrEqual(120);
    expect(digest).toContain("OSI Model");
  });

  it("shuffles items without mutating the original array", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const copy = [...input];
    const shuffled = shuffleItems(input);
    expect(input).toEqual(copy);
    expect(shuffled).toHaveLength(6);
    expect(shuffled.sort((a, b) => a - b)).toEqual(copy);
  });
});
