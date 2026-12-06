import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

export default function Navbar({
  searchQuery,
  onSearchChange,
  isNoteSearch,
  onToggleNoteSearch,
}) {
  const { user, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut();
      navigate("/login");
    } catch (err) {
      console.error("Failed to log out:", err);
    }
  };

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 sticky top-0 z-30 shadow-xs transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Brand / Logo */}
        <Link
          to="/"
          className="flex items-center space-x-2 text-indigo-600 dark:text-indigo-400 font-bold text-xl hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-lg p-1 flex-shrink-0"
          aria-label="Scriptly Home"
        >
          <span className="text-2xl">📝</span>
          <span className="tracking-tight text-gray-900 dark:text-slate-100 hidden xs:inline-block">
            Script<span className="text-indigo-600 dark:text-indigo-400">ly</span>
          </span>
        </Link>

        {/* Search Box in Top Bar */}
        {onSearchChange !== undefined && (
          <div className="flex-1 max-w-lg mx-1 sm:mx-2 flex items-center gap-1.5">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 dark:text-slate-500">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <circle cx="11" cy="11" r="8" strokeWidth="2"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65" strokeWidth="2"></line>
                </svg>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={
                  isNoteSearch
                    ? "Search all notes by keyword..."
                    : "Filter subjects..."
                }
                className="w-full min-h-[44px] pl-9 pr-8 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-800 transition"
                aria-label={isNoteSearch ? "Search all notes" : "Filter subjects"}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* "Search notes" Toggle Pill */}
            {onToggleNoteSearch !== undefined && (
              <button
                type="button"
                onClick={onToggleNoteSearch}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold border transition-all flex items-center space-x-1.5 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  isNoteSearch
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-xs"
                    : "bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700"
                }`}
                title="Toggle note search"
                aria-pressed={isNoteSearch}
              >
                <span>{isNoteSearch ? "📝" : "🔍"}</span>
                <span className="hidden sm:inline">
                  {isNoteSearch ? "Notes" : "Search notes"}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Right Controls: Theme Toggle, User Email & Logout */}
        <div className="flex items-center space-x-1.5 sm:space-x-2.5 flex-shrink-0">
          {/* Dark Mode Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-gray-700 dark:text-amber-300 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 border border-transparent dark:border-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={isDark}
          >
            {isDark ? (
              /* Sun icon for switching to Light Mode */
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              /* Moon icon for switching to Dark Mode */
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>

          {user && (
            <>
              <span
                className="text-xs text-gray-500 dark:text-slate-400 hidden md:inline-block max-w-[150px] truncate"
                title={user.email}
              >
                {user.email}
              </span>
              <button
                onClick={handleLogout}
                className="min-h-[44px] min-w-[44px] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 active:bg-gray-300 dark:active:bg-slate-600 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 dark:focus:ring-offset-slate-900"
                aria-label="Log out of Scriptly"
              >
                Log out
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
