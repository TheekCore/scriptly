import React from "react";

export default function NotePreview({
  note,
  subjectName,
  lectureDate,
  onSave,
  onBack,
  isSaving = false,
}) {
  if (!note) return null;

  const {
    title,
    summary,
    learning_outcomes = [],
    sections = [],
    self_assessment = [],
    exam_tip,
    unclear = [],
  } = note;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm dark:shadow-none overflow-hidden transition-colors">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 dark:from-indigo-700 dark:to-indigo-900 p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-xs">
            📚 {subjectName || "Subject"}
          </span>
          <span className="text-xs text-indigo-100">
            📅 {lectureDate || "Today"}
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {title || "Untitled Lecture Note"}
        </h1>
      </div>

      <div className="p-6 space-y-6">
        {/* Study Guide Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Study Guide Mode:</span>
            <span>⭐ High Exam Yield</span>
            <span>•</span>
            <span>🧠 Memory Tricks</span>
            <span>•</span>
            <span>📊 Structured Tables</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
              AI
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              = supplemented textbook detail
            </span>
          </div>
        </div>

        {/* Learning Outcomes */}
        {Array.isArray(learning_outcomes) && learning_outcomes.length > 0 && (
          <div className="bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300 mb-2 flex items-center space-x-1.5">
              <span>🎯</span>
              <span>Learning Outcomes</span>
            </h3>
            <ul className="space-y-1.5">
              {learning_outcomes.map((outcome, idx) => (
                <li
                  key={idx}
                  className="flex items-start space-x-2 text-xs sm:text-sm text-indigo-950 dark:text-indigo-100 font-medium"
                >
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold">{idx + 1}.</span>
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Summary Card */}
        {summary && (
          <div className="bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/60 rounded-xl p-4 text-blue-950 dark:text-blue-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300 mb-1 flex items-center space-x-1.5">
              <span>💡</span>
              <span>Summary</span>
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed text-blue-900 dark:text-blue-200">
              {summary}
            </p>
          </div>
        )}

        {/* Unclear Words Warning Box (if any) */}
        {Array.isArray(unclear) && unclear.length > 0 && (
          <div
            className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-4 text-amber-900 dark:text-amber-200"
            role="alert"
          >
            <div className="flex items-start space-x-2.5">
              <span className="text-lg">⚠️</span>
              <div className="flex-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 mb-1">
                  Unclear Handwriting / Text Flagged by AI
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-200/80 mb-2">
                  The AI could not decipher the following words with certainty and did not guess:
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-xs font-medium text-amber-900 dark:text-amber-100">
                  {unclear.map((item, idx) => (
                    <li key={idx} className="truncate">
                      "{item}"
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Sections and Points */}
        <div className="space-y-6">
          {sections.map((section, sIdx) => (
            <div
              key={sIdx}
              className="border-t border-gray-100 dark:border-slate-800 pt-5 first:border-t-0 first:pt-0 space-y-3.5"
            >
              {/* Section Heading */}
              <h2 className="text-base font-bold text-gray-900 dark:text-slate-100 flex items-center space-x-2">
                <span className="w-1.5 h-4 bg-indigo-600 dark:bg-indigo-400 rounded-full"></span>
                <span>{section.heading}</span>
              </h2>

              {/* Exam Definition Box */}
              {section.exam_definition && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/70 border-l-4 border-indigo-600 dark:border-indigo-400 rounded-r-xl text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed shadow-xs">
                  <span className="font-semibold text-indigo-700 dark:text-indigo-300 mr-1.5">
                    📖 Definition:
                  </span>
                  <span>{section.exam_definition}</span>
                </div>
              )}

              {/* Compact Bullet Points */}
              {Array.isArray(section.points) && section.points.length > 0 && (
                <ul className="space-y-1.5">
                  {section.points.map((point, pIdx) => (
                    <li
                      key={pIdx}
                      className={`text-xs sm:text-sm leading-snug p-2 rounded-lg border transition-colors ${
                        point.ai_added
                          ? "bg-indigo-50/40 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/50 text-gray-900 dark:text-slate-100"
                          : "bg-white dark:bg-slate-900 border-transparent hover:bg-gray-50 dark:hover:bg-slate-800/60 text-gray-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="flex items-start space-x-2">
                        <span className="text-indigo-500 dark:text-indigo-400 font-bold mt-0.5 text-xs">
                          •
                        </span>
                        <span className="flex-1">{point.text}</span>
                        {point.ai_added && (
                          <span
                            className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300 flex-shrink-0"
                            title="Supplemented by AI"
                          >
                            AI
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {/* Step-by-Step Worked Calculations (when present) */}
              {Array.isArray(section.calculation_steps) &&
                section.calculation_steps.length > 0 && (
                  <div className="space-y-2.5">
                    {section.calculation_steps.map((calc, cIdx) => (
                      <div
                        key={cIdx}
                        className="p-3.5 bg-slate-900 dark:bg-slate-950 border border-slate-700 rounded-xl text-slate-100 space-y-2"
                      >
                        <div className="text-xs font-bold text-indigo-300 flex items-center space-x-1.5">
                          <span>🧮</span>
                          <span>{calc.title || "Worked Calculation"}</span>
                        </div>
                        {Array.isArray(calc.steps) && calc.steps.length > 0 && (
                          <ol className="space-y-1 font-mono text-xs text-slate-200 pl-1">
                            {calc.steps.map((step, stIdx) => (
                              <li key={stIdx} className="leading-relaxed">
                                {step}
                              </li>
                            ))}
                          </ol>
                        )}
                        {calc.final_answer && (
                          <div className="pt-1.5 border-t border-slate-800 text-xs font-mono font-bold text-emerald-300">
                            Answer: {calc.final_answer}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

              {/* Structured Table */}
              {section.table &&
                Array.isArray(section.table.headers) &&
                section.table.headers.length > 0 &&
                Array.isArray(section.table.rows) &&
                section.table.rows.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700 shadow-2xs">
                    <table className="w-full text-left text-xs text-gray-700 dark:text-slate-300">
                      <thead className="bg-gray-100 dark:bg-slate-800 text-gray-900 dark:text-slate-100 font-semibold border-b border-gray-200 dark:border-slate-700">
                        <tr>
                          {section.table.headers.map((h, hIdx) => (
                            <th key={hIdx} className="px-3 py-2">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                        {section.table.rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className={rIdx % 2 === 1 ? "bg-gray-50/50 dark:bg-slate-800/40" : ""}
                          >
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3 py-2 leading-relaxed">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

              {/* Memory Trick (🧠) */}
              {section.memory_trick && (
                <div className="p-3 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl text-xs text-amber-950 dark:text-amber-200 flex items-start space-x-2">
                  <span className="text-base flex-shrink-0">🧠</span>
                  <div>
                    <span className="font-bold text-amber-900 dark:text-amber-300 block mb-0.5">
                      Memory Trick:
                    </span>
                    <span className="font-medium italic">
                      {section.memory_trick.replace(/^🧠\s*(Memory trick:)?\s*/i, "")}
                    </span>
                  </div>
                </div>
              )}

              {/* Real-World Examples */}
              {Array.isArray(section.examples) && section.examples.length > 0 && (
                <div className="space-y-1.5">
                  {section.examples.map((ex, exIdx) => (
                    <div
                      key={exIdx}
                      className="p-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 italic flex items-start space-x-2"
                    >
                      <span className="not-italic text-sm">📌</span>
                      <span className="flex-1">{ex}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Self-Assessment Questions & Answers */}
        {Array.isArray(self_assessment) && self_assessment.length > 0 && (
          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
              <span>✍️</span>
              <span>Self-Assessment & Exam Recall Questions</span>
            </h3>
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold border-b border-gray-200 dark:border-slate-700">
                  <tr>
                    <th className="px-3 py-2 w-8">#</th>
                    <th className="px-3 py-2">Exam Question</th>
                    <th className="px-3 py-2">Model Answer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {self_assessment.map((q, idx) => (
                    <tr key={idx} className={idx % 2 === 1 ? "bg-slate-50/40 dark:bg-slate-800/30" : ""}>
                      <td className="px-3 py-2 font-bold text-indigo-600 dark:text-indigo-400">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                        {q.question}
                      </td>
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-300 font-mono text-[11px] bg-slate-50/50 dark:bg-slate-800/50">
                        {q.answer}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Strategic Exam Tip */}
        {exam_tip && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-xs sm:text-sm text-emerald-950 dark:text-emerald-200 flex items-start space-x-2.5">
            <span className="text-lg flex-shrink-0">🎯</span>
            <div>
              <span className="font-bold text-emerald-900 dark:text-emerald-300 block mb-0.5">
                Exam Strategy Tip:
              </span>
              <p className="text-emerald-900 dark:text-emerald-200 leading-relaxed">
                {exam_tip.replace(/^🎯\s*(Exam Strategy Tip:)?\s*/i, "")}
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-6 border-t border-gray-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={isSaving}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            ← Back to Input
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 flex items-center justify-center space-x-2"
          >
            {isSaving ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Saving Note...</span>
              </>
            ) : (
              <>
                <span>💾</span>
                <span>Save Note</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
