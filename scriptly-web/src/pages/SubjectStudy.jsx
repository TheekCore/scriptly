import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { supabase } from "../lib/supabase.js";
import { useAuth } from "../context/AuthContext.jsx";
import { getBackendUrl } from "../lib/apiHelpers.js";
import {
  shuffleItems,
  buildMemoryCardsFromNotes,
  buildQuizFromNotes,
  buildSubjectNotesDigest,
} from "../lib/studyHelpers.js";

const OPTION_LETTERS = ["A", "B", "C", "D"];

export default function SubjectStudy() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();

  const [subject, setSubject] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Active tab: "cards" or "quiz"
  const [activeTab, setActiveTab] = useState("cards");

  // Cached AI-generated study pack per subject
  const [aiPack, setAiPack] = useState(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState("");
  const [sourceMode, setSourceMode] = useState("all"); // "all" | "ai" | "notes"

  // Memory Card deck state
  const [cardOrder, setCardOrder] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [knownIds, setKnownIds] = useState([]);
  const [reviewIds, setReviewIds] = useState([]);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [showGridView, setShowGridView] = useState(false);

  // Quiz state
  const [quizList, setQuizList] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answersRecord, setAnswersRecord] = useState([]); // Array of { question, selected, correct }
  const [quizCompleted, setQuizCompleted] = useState(false);

  const storageKey = `scriptly-study-pack-${id}`;

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const { data: subData, error: subError } = await supabase
        .from("subjects")
        .select("*")
        .eq("id", id)
        .single();

      if (subError) throw subError;
      setSubject(subData);

      const { data: notesData, error: notesError } = await supabase
        .from("notes")
        .select("*")
        .eq("subject_id", id)
        .order("lecture_date", { ascending: true });

      if (notesError) throw notesError;
      setNotes(notesData || []);

      // Load saved AI study pack from localStorage if present
      try {
        const cached = window.localStorage.getItem(storageKey);
        if (cached) {
          setAiPack(JSON.parse(cached));
        }
      } catch {
        // Ignore storage read errors
      }
    } catch (err) {
      console.error("Failed to load subject study data:", err);
      setError(err.message || "Could not load subject study pack.");
    } finally {
      setLoading(false);
    }
  }, [id, storageKey]);

  useEffect(() => {
    if (id) fetchData();
  }, [id, fetchData]);

  // Built-in cards & quiz extracted directly from the subject's saved notes
  const noteCards = useMemo(() => buildMemoryCardsFromNotes(notes), [notes]);
  const noteQuiz = useMemo(() => buildQuizFromNotes(notes), [notes]);

  const aiCards = useMemo(() => {
    if (!aiPack?.flashcards) return [];
    return aiPack.flashcards.map((c, idx) => ({
      id: `ai-card-${idx}`,
      front: c.front,
      back: c.back,
      hint: c.hint || "",
      topic: c.topic || "AI Study Card",
      date: "AI Pack",
      source: "ai",
    }));
  }, [aiPack]);

  const aiQuiz = useMemo(() => {
    if (!aiPack?.quiz) return [];
    return aiPack.quiz.map((q, idx) => ({
      id: `ai-quiz-${idx}`,
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation || "",
      topic: q.topic || "AI Quiz",
      source: "ai",
    }));
  }, [aiPack]);

  // Combine cards based on source filter
  const activeRawCards = useMemo(() => {
    let base = [];
    if (sourceMode === "ai") {
      base = aiCards;
    } else if (sourceMode === "notes") {
      base = noteCards;
    } else {
      base = [...aiCards, ...noteCards];
    }

    if (reviewOnly && reviewIds.length > 0) {
      const filtered = base.filter((c) => reviewIds.includes(c.id));
      return filtered.length > 0 ? filtered : base;
    }
    return base;
  }, [sourceMode, aiCards, noteCards, reviewOnly, reviewIds]);

  // Reset ordered deck when underlying cards change
  useEffect(() => {
    setCardOrder(activeRawCards);
    setCardIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  }, [activeRawCards]);

  // Active quiz source (prefer AI quiz when present in "all" mode, fallback/merge note quiz)
  const activeRawQuiz = useMemo(() => {
    if (sourceMode === "ai") return aiQuiz;
    if (sourceMode === "notes") return noteQuiz;
    return aiQuiz.length > 0 ? [...aiQuiz, ...noteQuiz].slice(0, 15) : noteQuiz;
  }, [sourceMode, aiQuiz, noteQuiz]);

  useEffect(() => {
    setQuizList(activeRawQuiz);
    setQuizIndex(0);
    setSelectedOption(null);
    setAnswersRecord([]);
    setQuizCompleted(false);
  }, [activeRawQuiz]);

  // Generate fresh AI Memory Cards & Quiz via backend Gemini API
  const handleGenerateAiPack = async () => {
    if (notes.length === 0) return;

    try {
      setIsGeneratingAi(true);
      setAiError("");

      const notesDigest = buildSubjectNotesDigest(notes);
      const token = session?.access_token;
      if (!token) {
        throw new Error("Please log in again to generate AI study cards and quiz.");
      }

      const response = await fetch(`${getBackendUrl()}/api/notes/study-pack`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject: subject?.name || "General",
          notesDigest,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (response.status === 429) {
          throw new Error("Daily AI limit reached (30 requests/day). Please try again tomorrow.");
        }
        throw new Error(data.message || "Could not generate AI study pack.");
      }

      const payload = {
        ...data,
        generatedAt: new Date().toISOString(),
      };
      setAiPack(payload);
      setSourceMode("all");

      try {
        window.localStorage.setItem(storageKey, JSON.stringify(payload));
      } catch {
        // Ignore storage write errors
      }
    } catch (err) {
      console.error("AI Study Pack error:", err);
      setAiError(err.message || "Failed to generate AI cards and quiz.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Card navigation handlers
  const currentCard = cardOrder[cardIndex] || null;

  const goToCard = (nextIdx) => {
    if (cardOrder.length === 0) return;
    const bounded = (nextIdx + cardOrder.length) % cardOrder.length;
    setCardIndex(bounded);
    setIsFlipped(false);
    setShowHint(false);
  };

  const handleShuffleCards = () => {
    setCardOrder((prev) => shuffleItems(prev));
    setCardIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  };

  const handleMarkCard = (status) => {
    if (!currentCard) return;
    if (status === "known") {
      setKnownIds((prev) => Array.from(new Set([...prev, currentCard.id])));
      setReviewIds((prev) => prev.filter((item) => item !== currentCard.id));
    } else {
      setReviewIds((prev) => Array.from(new Set([...prev, currentCard.id])));
      setKnownIds((prev) => prev.filter((item) => item !== currentCard.id));
    }
    if (cardIndex < cardOrder.length - 1) {
      goToCard(cardIndex + 1);
    } else {
      setIsFlipped(false);
    }
  };

  // Quiz handlers
  const currentQuizQuestion = quizList[quizIndex] || null;

  const handleSelectQuizOption = (optionIdx) => {
    if (selectedOption !== null || !currentQuizQuestion) return;
    setSelectedOption(optionIdx);

    const isCorrect = optionIdx === currentQuizQuestion.correctIndex;
    setAnswersRecord((prev) => [
      ...prev,
      {
        questionObj: currentQuizQuestion,
        selectedIndex: optionIdx,
        isCorrect,
      },
    ]);
  };

  const handleNextQuizQuestion = () => {
    if (quizIndex + 1 < quizList.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      setQuizCompleted(true);
    }
  };

  const handleRestartQuiz = (questionsToUse = activeRawQuiz, shuffle = false) => {
    const nextList = shuffle ? shuffleItems(questionsToUse) : [...questionsToUse];
    setQuizList(nextList);
    setQuizIndex(0);
    setSelectedOption(null);
    setAnswersRecord([]);
    setQuizCompleted(false);
  };

  const correctCount = answersRecord.filter((r) => r.isCorrect).length;
  const wrongRecords = answersRecord.filter((r) => !r.isCorrect);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex flex-col transition-colors">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Breadcrumb */}
        <div className="mb-4">
          <Link
            to={`/subjects/${id}`}
            className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
          >
            <span>←</span>
            <span>Back to {subject?.name || "Subject"}</span>
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-9 h-9 border-3 border-indigo-200 dark:border-indigo-900 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin mb-3"></div>
            <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">
              Preparing study cards & quiz...
            </p>
          </div>
        ) : error ? (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-2xl p-6 text-center max-w-md mx-auto my-8">
            <span className="text-3xl block mb-2">⚠️</span>
            <h2 className="text-base font-bold text-red-900 dark:text-red-200 mb-1">
              Could Not Open Study Mode
            </h2>
            <p className="text-xs text-red-700 dark:text-red-300 mb-4">{error}</p>
            <button
              onClick={() => navigate(`/subjects/${id}`)}
              className="px-4 py-2 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm font-medium rounded-xl"
            >
              Return to Subject
            </button>
          </div>
        ) : notes.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-3xl p-10 text-center max-w-lg mx-auto my-8">
            <span className="text-4xl block mb-3">🃏</span>
            <h2 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-1">
              Upload a note first!
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mb-6">
              Memory cards and quizzes are created from your lecture notes in <strong>{subject?.name}</strong>.
            </p>
            <Link
              to={`/upload?subjectId=${id}`}
              className="inline-flex items-center min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
            >
              📸 Upload First Note
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Subject Study Header Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 shadow-sm dark:shadow-none">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center space-x-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: subject?.color || "#6366f1" }}
                    />
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-slate-100 tracking-tight">
                      {subject?.name} — Study Deck & Quiz
                    </h1>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                    Built from {notes.length} {notes.length === 1 ? "lecture note" : "lecture notes"}
                    {aiPack ? " • AI Study Pack ready ✨" : ""}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingAi}
                  onClick={handleGenerateAiPack}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 transition-colors shadow-sm flex items-center justify-center space-x-2 self-start sm:self-auto"
                >
                  {isGeneratingAi ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      <span>Generating with AI...</span>
                    </>
                  ) : (
                    <>
                      <span>✨</span>
                      <span>{aiPack ? "Regenerate AI Cards & Quiz" : "Generate AI Cards & Quiz"}</span>
                    </>
                  )}
                </button>
              </div>

              {aiError && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-xs rounded-xl">
                  ⚠️ {aiError}
                </div>
              )}

              {/* Mode Tabs & Source Filter */}
              <div className="mt-5 pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("cards")}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center space-x-1.5 ${
                      activeTab === "cards"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    <span>🃏</span>
                    <span>Memory Cards ({activeRawCards.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("quiz")}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center space-x-1.5 ${
                      activeTab === "quiz"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    <span>📝</span>
                    <span>Practice Quiz ({activeRawQuiz.length})</span>
                  </button>
                </div>

                {aiPack && (
                  <select
                    value={sourceMode}
                    onChange={(e) => setSourceMode(e.target.value)}
                    aria-label="Filter card and quiz source"
                    className="min-h-[40px] px-3 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">Source: All (AI + Saved Notes)</option>
                    <option value="ai">Source: AI Generated Only</option>
                    <option value="notes">Source: Extracted From Notes Only</option>
                  </select>
                )}
              </div>
            </div>

            {/* ============================================================= */}
            {/* TAB 1: MEMORY CARDS (INTERACTIVE FLASHCARDS)                  */}
            {/* ============================================================= */}
            {activeTab === "cards" && (
              <div className="space-y-4">
                {/* Deck Controls Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800/60">
                      ✅ Known: {knownIds.length}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-800/60">
                      🔁 Review: {reviewIds.length}
                    </span>
                    {reviewIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setReviewOnly((prev) => !prev)}
                        className={`px-2.5 py-1 rounded-lg font-semibold border transition ${
                          reviewOnly
                            ? "bg-amber-500 text-white border-amber-500"
                            : "bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800"
                        }`}
                      >
                        {reviewOnly ? "Showing Review Cards" : "Filter Review Cards"}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={handleShuffleCards}
                      disabled={cardOrder.length < 2}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50"
                    >
                      🔀 Shuffle
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowGridView((prev) => !prev)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800"
                    >
                      {showGridView ? "🃏 Card Focus View" : "📋 View All Cards"}
                    </button>
                  </div>
                </div>

                {cardOrder.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-8 text-center">
                    <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
                      No memory cards found in this note yet. Click below to generate rich cards using AI!
                    </p>
                    <button
                      type="button"
                      onClick={handleGenerateAiPack}
                      disabled={isGeneratingAi}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                      ✨ Generate AI Memory Cards
                    </button>
                  </div>
                ) : showGridView ? (
                  /* All Cards Grid Overview */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {cardOrder.map((card, idx) => (
                      <div
                        key={card.id}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 flex flex-col justify-between shadow-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-slate-500 mb-2">
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400 truncate max-w-[70%]">
                              #{idx + 1} • {card.topic}
                            </span>
                            <span>{card.date}</span>
                          </div>
                          <p className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-2">
                            {card.front}
                          </p>
                          <p className="text-xs text-gray-700 dark:text-slate-300 leading-relaxed bg-gray-50 dark:bg-slate-800/70 p-2.5 rounded-xl border border-gray-100 dark:border-slate-700/60">
                            {card.back}
                          </p>
                        </div>
                        {card.hint && (
                          <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300 italic">
                            🧠 {card.hint}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Interactive Single Flip Card Deck */
                  <div className="space-y-4">
                    {/* Progress Bar */}
                    <div className="w-full bg-gray-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-indigo-600 dark:bg-indigo-500 h-2 transition-all duration-300"
                        style={{
                          width: `${((cardIndex + 1) / cardOrder.length) * 100}%`,
                        }}
                      />
                    </div>

                    {/* Flip Card Surface */}
                    <div
                      onClick={() => setIsFlipped((prev) => !prev)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setIsFlipped((prev) => !prev);
                        }
                      }}
                      aria-label="Memory card. Press Enter or click to flip between question and answer."
                      className={`min-h-[260px] sm:min-h-[300px] rounded-3xl border p-6 sm:p-8 flex flex-col justify-between cursor-pointer select-none shadow-sm transition-all duration-200 ${
                        isFlipped
                          ? "bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-700"
                          : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700"
                      }`}
                    >
                      {/* Top Meta Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                            isFlipped
                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                              : "bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                          }`}
                        >
                          {isFlipped ? "ANSWER" : "QUESTION / TERM"}
                        </span>

                        <span className="text-gray-400 dark:text-slate-400 font-medium">
                          Card {cardIndex + 1} of {cardOrder.length} • {currentCard?.date}
                        </span>
                      </div>

                      {/* Card Center Content */}
                      <div className="my-6 text-center max-w-2xl mx-auto">
                        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2">
                          {currentCard?.topic}
                        </p>

                        {isFlipped ? (
                          <div className="space-y-4">
                            <p className="text-base sm:text-lg font-medium text-gray-900 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                              {currentCard?.back}
                            </p>
                            {currentCard?.hint && (
                              <div className="inline-block px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
                                🧠 <strong>Trick:</strong> {currentCard.hint}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <h2 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-slate-100 leading-snug">
                              {currentCard?.front}
                            </h2>

                            {currentCard?.hint && (
                              <div onClick={(e) => e.stopPropagation()}>
                                {showHint ? (
                                  <p className="inline-block px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200">
                                    💡 Hint: {currentCard.hint}
                                  </p>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setShowHint(true)}
                                    className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                                  >
                                    💡 Show Memory Hint
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Bottom Tap Prompt */}
                      <div className="text-center text-[11px] text-gray-400 dark:text-slate-500">
                        {isFlipped ? "Click card to see question again" : "Click card or press Space to reveal answer"}
                      </div>
                    </div>

                    {/* Navigation & Mastery Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => goToCard(cardIndex - 1)}
                          className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800"
                        >
                          ← Previous
                        </button>
                        <button
                          type="button"
                          onClick={() => goToCard(cardIndex + 1)}
                          className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800"
                        >
                          Next →
                        </button>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handleMarkCard("review")}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/50"
                        >
                          🔁 Review Again
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkCard("known")}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                        >
                          ✅ Got It
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 2: PRACTICE QUIZ (INTERACTIVE MCQ EXAM)                   */}
            {/* ============================================================= */}
            {activeTab === "quiz" && (
              <div>
                {quizList.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-8 text-center">
                    <span className="text-4xl block mb-3">📝</span>
                    <h3 className="text-base font-bold text-gray-900 dark:text-slate-100 mb-1">
                      Need more questions for a Multiple-Choice Quiz
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 max-w-md mx-auto mb-5">
                      This subject needs at least 4 different definitions/answers to build automatic MCQs, or you can generate a custom AI Exam Quiz right now!
                    </p>
                    <button
                      type="button"
                      onClick={handleGenerateAiPack}
                      disabled={isGeneratingAi}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {isGeneratingAi ? "Generating Quiz..." : "✨ Generate AI Exam Quiz"}
                    </button>
                  </div>
                ) : quizCompleted ? (
                  /* End of Quiz Score Summary Screen */
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
                    <div className="text-center">
                      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-2xl font-extrabold border-2 border-indigo-200 dark:border-indigo-700 mb-3">
                        {Math.round((correctCount / quizList.length) * 100)}%
                      </div>
                      <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100">
                        Quiz Complete! You scored {correctCount} out of {quizList.length}
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
                        {correctCount === quizList.length
                          ? "Perfect score! You are ready for the exam! 🎉"
                          : correctCount >= quizList.length * 0.7
                          ? "Great job! Review the missed questions below to lock in full marks."
                          : "Good practice! Try reviewing the memory cards and retaking the quiz."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {wrongRecords.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            handleRestartQuiz(
                              wrongRecords.map((r) => r.questionObj),
                              false
                            )
                          }
                          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100"
                        >
                          🔁 Retry {wrongRecords.length} Missed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRestartQuiz(activeRawQuiz, true)}
                        className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
                      >
                        🔀 Retake Shuffled Quiz
                      </button>
                    </div>

                    {/* Question-by-question Breakdown */}
                    <div className="border-t border-gray-100 dark:border-slate-800 pt-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                        Answer Review
                      </h3>
                      {answersRecord.map((rec, idx) => (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl border text-xs ${
                            rec.isCorrect
                              ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50"
                              : "bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-800/50"
                          }`}
                        >
                          <p className="font-bold text-gray-900 dark:text-slate-100 mb-1">
                            {rec.isCorrect ? "✅" : "❌"} Q{idx + 1}. {rec.questionObj.question}
                          </p>
                          <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                            Correct answer: {rec.questionObj.options[rec.questionObj.correctIndex]}
                          </p>
                          {!rec.isCorrect && (
                            <p className="text-red-600 dark:text-red-400">
                              Your answer: {rec.questionObj.options[rec.selectedIndex]}
                            </p>
                          )}
                          {rec.questionObj.explanation && (
                            <p className="text-gray-600 dark:text-slate-400 mt-1 italic">
                              {rec.questionObj.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Active Quiz Question Card */
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-5">
                    {/* Top Quiz Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                        Question {quizIndex + 1} of {quizList.length}
                      </span>
                      <div className="flex items-center space-x-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold">
                          Score: {correctCount}/{answersRecord.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRestartQuiz(activeRawQuiz, true)}
                          className="text-gray-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium"
                        >
                          🔀 Shuffle
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-gray-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-indigo-600 dark:bg-indigo-500 h-1.5 transition-all duration-300"
                        style={{
                          width: `${((quizIndex + 1) / quizList.length) * 100}%`,
                        }}
                      />
                    </div>

                    {/* Topic & Question */}
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-1">
                        {currentQuizQuestion?.topic}
                      </p>
                      <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-slate-100 leading-snug">
                        {currentQuizQuestion?.question}
                      </h2>
                    </div>

                    {/* 4 Selectable Options */}
                    <div className="space-y-2.5">
                      {currentQuizQuestion?.options.map((opt, optIdx) => {
                        const isAnswered = selectedOption !== null;
                        const isSelected = selectedOption === optIdx;
                        const isCorrectOption = optIdx === currentQuizQuestion.correctIndex;

                        let styleClass =
                          "bg-gray-50 dark:bg-slate-800/60 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:bg-indigo-50/50 dark:hover:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-600";

                        if (isAnswered) {
                          if (isCorrectOption) {
                            styleClass =
                              "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-950 dark:text-emerald-200 font-semibold";
                          } else if (isSelected) {
                            styleClass =
                              "bg-red-50 dark:bg-red-950/50 border-red-500 text-red-900 dark:text-red-200";
                          } else {
                            styleClass =
                              "bg-gray-50/50 dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-400 dark:text-slate-500 opacity-70";
                          }
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => handleSelectQuizOption(optIdx)}
                            className={`w-full min-h-[48px] p-3.5 rounded-xl border text-left text-xs sm:text-sm transition-all flex items-start space-x-3 ${styleClass}`}
                          >
                            <span className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                              {OPTION_LETTERS[optIdx]}
                            </span>
                            <span className="flex-1 pt-0.5">{opt}</span>
                            {isAnswered && isCorrectOption && <span>✅</span>}
                            {isAnswered && isSelected && !isCorrectOption && <span>❌</span>}
                          </button>
                        );
                      })}
                    </div>

                    {/* Explanation + Next Button after answering */}
                    {selectedOption !== null && (
                      <div className="space-y-4 pt-2">
                        {currentQuizQuestion?.explanation && (
                          <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-800/60 text-xs text-indigo-950 dark:text-indigo-200">
                            <span className="font-bold">💡 Explanation: </span>
                            {currentQuizQuestion.explanation}
                          </div>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handleNextQuizQuestion}
                            className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm"
                          >
                            {quizIndex + 1 < quizList.length ? "Next Question →" : "Finish & See Score →"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
