import React from "react";
import { useNavigate } from "react-router-dom";
import { formatDisplayDate } from "../lib/dateHelpers.js";

export default function NoteCard({
  note,
  subjectColor = "#6366f1",
  subjectName,
}) {
  const navigate = useNavigate();

  const handleCardClick = () => {
    navigate(`/notes/${note.id}`);
  };

  const photoCount = Array.isArray(note.image_paths) ? note.image_paths.length : 0;
  const sections = note.content?.sections || [];
  const pointsCount = sections.reduce(
    (acc, sec) => acc + (sec.points?.length || 0),
    0
  );

  // Derive subject name and color from joined subjects table or prop
  const resolvedSubjectName = subjectName || note.subjects?.name || "";
  const resolvedSubjectColor = note.subjects?.color || subjectColor;

  return (
    <div
      onClick={handleCardClick}
      className="group relative bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm hover:shadow-md dark:shadow-none transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleCardClick();
        }
      }}
      aria-label={`Lecture note: ${note.title || "Untitled"}`}
    >
      {/* Top Color Accent Line */}
      <div
        className="h-1.5 w-full"
        style={{ backgroundColor: resolvedSubjectColor }}
      />

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Header row: Subject badge (if in global search) & Date & Photo Badge */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-gray-500 dark:text-slate-400 mb-2.5">
            {resolvedSubjectName ? (
              <span
                className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold text-gray-800 dark:text-slate-200 bg-gray-100 dark:bg-slate-800"
                title={`Subject: ${resolvedSubjectName}`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: resolvedSubjectColor }}
                />
                <span className="truncate max-w-[120px]">{resolvedSubjectName}</span>
              </span>
            ) : (
              <span className="font-medium text-gray-600 dark:text-slate-400">
                📅 {formatDisplayDate(note.lecture_date)}
              </span>
            )}

            <div className="flex items-center space-x-2 ml-auto">
              {resolvedSubjectName && (
                <span className="text-[11px] text-gray-400 dark:text-slate-500">
                  {formatDisplayDate(note.lecture_date)}
                </span>
              )}
              {photoCount > 0 && (
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300">
                  <span>📷</span>
                  <span>{photoCount}</span>
                </span>
              )}
            </div>
          </div>

          {/* Note Title */}
          <h2 className="text-base font-bold text-gray-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1 mb-2">
            {note.title || "Untitled Lecture Note"}
          </h2>

          {/* Short Summary */}
          <p className="text-xs text-gray-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
            {note.content?.summary || "No summary available."}
          </p>
        </div>

        {/* Footer info: sections and points */}
        <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gray-500 dark:text-slate-400">
          <span>
            {sections.length} {sections.length === 1 ? "section" : "sections"} • {pointsCount} points
          </span>
          <span className="text-indigo-600 dark:text-indigo-400 font-semibold group-hover:translate-x-0.5 transition-transform">
            View Note →
          </span>
        </div>
      </div>
    </div>
  );
}
