const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8 MB per file
const MAX_FILES = 5;
const MAX_TEXT_LENGTH = 5000;

/**
 * Validates uploaded files and input text.
 * 
 * @param {Array} files - Files received from multer (req.files)
 * @param {string} text - Raw student text input
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateNoteInput(files = [], text = "") {
  const safeFiles = Array.isArray(files) ? files : [];
  const safeText = typeof text === "string" ? text.trim() : "";

  // 1. Must have at least one image or some text
  if (safeFiles.length === 0 && safeText.length === 0) {
    return {
      valid: false,
      error: "Please provide at least one photo or some notes text.",
    };
  }

  // 2. Max 5 files
  if (safeFiles.length > MAX_FILES) {
    return {
      valid: false,
      error: `Too many files. You can upload a maximum of ${MAX_FILES} images.`,
    };
  }

  // 3. File types and sizes
  for (const file of safeFiles) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return {
        valid: false,
        error: `Invalid file type (${file.mimetype}). Allowed types: JPG, PNG, WEBP.`,
      };
    }

    if (file.size > MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `File "${file.originalname || "image"}" exceeds the 8 MB size limit.`,
      };
    }
  }

  // 4. Text length
  if (safeText.length > MAX_TEXT_LENGTH) {
    return {
      valid: false,
      error: `Text is too long (${safeText.length} characters). Maximum allowed is ${MAX_TEXT_LENGTH} characters.`,
    };
  }

  return { valid: true };
}

/**
 * Validates that an object conforms to the expected structured note JSON shape.
 * 
 * @param {any} data - Parsed JSON object from Gemini
 * @returns {boolean} - True if valid, false otherwise
 */
export function validateNoteJsonShape(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }

  // Check title & summary
  if (typeof data.title !== "string" || !data.title.trim()) return false;
  if (typeof data.summary !== "string" || !data.summary.trim()) return false;

  // Check unclear array
  if (!Array.isArray(data.unclear)) return false;

  // Check sections array
  if (!Array.isArray(data.sections) || data.sections.length === 0) return false;

  for (const section of data.sections) {
    if (!section || typeof section !== "object") return false;
    if (typeof section.heading !== "string") return false;
    if (!Array.isArray(section.points)) return false;

    for (const point of section.points) {
      if (!point || typeof point !== "object") return false;
      if (typeof point.text !== "string") return false;
      if (typeof point.ai_added !== "boolean") return false;
    }
  }

  return true;
}

const MAX_STUDY_DIGEST_LENGTH = 25000;

/**
 * Validates input payload for generating a subject Study Pack (Memory Cards & Quiz).
 * 
 * @param {string} notesDigest
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateStudyPackInput(notesDigest = "") {
  const safeDigest = typeof notesDigest === "string" ? notesDigest.trim() : "";

  if (!safeDigest) {
    return {
      valid: false,
      error: "This subject needs at least one saved lecture note before generating cards and quizzes.",
    };
  }

  if (safeDigest.length > MAX_STUDY_DIGEST_LENGTH) {
    return {
      valid: false,
      error: `Study digest is too large (${safeDigest.length} chars). Maximum is ${MAX_STUDY_DIGEST_LENGTH} chars.`,
    };
  }

  return { valid: true };
}

/**
 * Validates that Gemini returned a well-formed Memory Cards + Quiz JSON payload.
 * 
 * @param {any} data
 * @returns {boolean}
 */
export function validateStudyPackJsonShape(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }

  if (!Array.isArray(data.flashcards) || data.flashcards.length === 0) {
    return false;
  }
  for (const card of data.flashcards) {
    if (!card || typeof card !== "object") return false;
    if (typeof card.front !== "string" || !card.front.trim()) return false;
    if (typeof card.back !== "string" || !card.back.trim()) return false;
  }

  if (!Array.isArray(data.quiz) || data.quiz.length === 0) {
    return false;
  }
  for (const q of data.quiz) {
    if (!q || typeof q !== "object") return false;
    if (typeof q.question !== "string" || !q.question.trim()) return false;
    if (!Array.isArray(q.options) || q.options.length !== 4) return false;
    if (q.options.some((opt) => typeof opt !== "string" || !opt.trim())) return false;
    if (
      typeof q.correctIndex !== "number" ||
      !Number.isInteger(q.correctIndex) ||
      q.correctIndex < 0 ||
      q.correctIndex > 3
    ) {
      return false;
    }
  }

  return true;
}
