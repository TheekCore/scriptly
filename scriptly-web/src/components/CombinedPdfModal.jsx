import React, { useState, useEffect } from "react";
import { formatDisplayDate } from "../lib/dateHelpers.js";
import { sortNotesForPdf } from "../lib/pdf.js";

export default function CombinedPdfModal({
  isOpen,
  onClose,
  notes = [],
  subjectName = "Subject",
  onExport,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortOrder, setSortOrder] = useState("asc"); // "asc" = Oldest to Newest (Study Order)
  const [summaryOnly, setSummaryOnly] = useState(false);
  const [pageBreakBetweenNotes, setPageBreakBetweenNotes] = useState(false);

  // Initialize with all notes selected when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedIds(notes.map((n) => n.id));
    }
  }, [isOpen, notes]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sortedNotes = sortNotesForPdf(notes, sortOrder);
  const allSelected = selectedIds.length === notes.length && notes.length > 0;

  const toggleNote = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(notes.map((n) => n.id));
    }
  };

  const handleDownload = () => {
    const notesToExport = sortedNotes.filter((n) => selectedIds.includes(n.id));
    if (notesToExport.length === 0) return;

    onExport({
      notes: notesToExport,
      subjectName,
      sortOrder,
      pageBreakBetweenNotes,
      summaryOnly,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-xs transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="combined-pdf-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-100 dark:border-slate-800 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
          <div>
            <h3
              id="combined-pdf-title"
              className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center space-x-2"
            >
              <span>📚</span>
              <span>Export Combined PDF</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              Combine multiple lectures from <strong className="text-gray-700 dark:text-slate-200">{subjectName}</strong> into one PDF with dates.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        {/* Options & Selection List */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1 pr-1">
          {/* Format Mode Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-slate-300 mb-2">
              PDF Detail Level
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSummaryOnly(false)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  !summaryOnly
                    ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 dark:border-indigo-400 ring-1 ring-indigo-500"
                    : "bg-gray-50 dark:bg-slate-800/60 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800"
                }`}
              >
                <div className="text-xs font-bold text-gray-900 dark:text-slate-100">
                  📖 Complete Study Guide
                </div>
                <div className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">
                  All points, tables, mind maps, tricks & quizzes
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSummaryOnly(true)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  summaryOnly
                    ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 dark:border-indigo-400 ring-1 ring-indigo-500"
                    : "bg-gray-50 dark:bg-slate-800/60 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800"
                }`}
              >
                <div className="text-xs font-bold text-gray-900 dark:text-slate-100">
                  ⚡ Quick Summary Pack
                </div>
                <div className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">
                  Summaries, definitions, memory tricks & exam tips
                </div>
              </button>
            </div>
          </div>

          {/* Sort Order & Page Layout Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pdf-sort-order"
                className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-slate-300 mb-1"
              >
                Lecture Order
              </label>
              <select
                id="pdf-sort-order"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="asc">Oldest → Newest (Day 1 first)</option>
                <option value="desc">Newest → Oldest (Latest first)</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="w-full min-h-[40px] px-3 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl flex items-center space-x-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={pageBreakBetweenNotes}
                  onChange={(e) => setPageBreakBetweenNotes(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs text-gray-700 dark:text-slate-300 font-medium">
                  New page per lecture
                </span>
              </label>
            </div>
          </div>

          {/* Select Notes by Date */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-slate-300">
                Select Lectures ({selectedIds.length}/{notes.length})
              </label>
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {allSelected ? "Deselect All" : "Select All"}
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto rounded-xl border border-gray-200 dark:border-slate-700 divide-y divide-gray-100 dark:divide-slate-800 bg-gray-50/50 dark:bg-slate-800/40">
              {sortedNotes.map((note) => {
                const isChecked = selectedIds.includes(note.id);
                return (
                  <label
                    key={note.id}
                    className="flex items-center space-x-3 p-2.5 hover:bg-gray-100/70 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleNote(note.id)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-900 dark:text-slate-100 truncate">
                        {note.title || "Untitled Lecture Note"}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400">
                        📅 {formatDisplayDate(note.lecture_date)} • {(note.content?.sections || []).length} sections
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleDownload}
            className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm flex items-center space-x-2"
          >
            <span>📄</span>
            <span>
              Download PDF ({selectedIds.length} {selectedIds.length === 1 ? "note" : "notes"})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
