import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { validateNoteInput, validateStudyPackInput } from "../utils/validator.js";
import { structureNoteWithGemini, generateStudyPackWithGemini } from "../utils/gemini.js";

const router = Router();
const DAILY_AI_LIMIT = 30;

/**
 * Checks whether the authenticated user is within their 30 requests/day AI limit.
 */
async function isWithinDailyQuota(userSupabase) {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const { count, error } = await userSupabase
    .from("ai_calls")
    .select("*", { count: "exact", head: true })
    .gte("created_at", startOfToday.toISOString());

  if (error) {
    console.error("Failed to query ai_calls quota:", error.message);
    return true;
  }

  return !(typeof count === "number" && count >= DAILY_AI_LIMIT);
}

/**
 * Logs one AI call in Supabase ai_calls for rate-limit accounting.
 */
async function logAiCall(userSupabase, userId) {
  try {
    await userSupabase.from("ai_calls").insert([{ user_id: userId }]);
  } catch (logErr) {
    console.warn("Could not record ai_calls log entry:", logErr.message);
  }
}

/**
 * POST /api/notes/structure
 * Generates structured lecture notes from uploaded images and/or text using Google Gemini.
 */
router.post(
  "/notes/structure",
  requireAuth,
  (req, res, next) => {
    upload.array("files", 5)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            error: "BAD_INPUT",
            message: "One or more files exceed the 8 MB size limit.",
          });
        }
        if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT") {
          return res.status(400).json({
            error: "BAD_INPUT",
            message: "Too many files uploaded. Maximum is 5 images.",
          });
        }
        return res.status(400).json({
          error: "BAD_INPUT",
          message: err.message,
        });
      } else if (err) {
        return res.status(400).json({
          error: "BAD_INPUT",
          message: err.message,
        });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      const allowed = await isWithinDailyQuota(req.userSupabase);
      if (!allowed) {
        return res.status(429).json({
          error: "DAILY_LIMIT",
          message: "Daily AI limit reached. Try again tomorrow.",
        });
      }

      const files = req.files || [];
      const text = req.body?.text || "";
      const subject = req.body?.subject || "General";

      const validation = validateNoteInput(files, text);
      if (!validation.valid) {
        return res.status(400).json({
          error: "BAD_INPUT",
          message: validation.error,
        });
      }

      let structuredJson;
      try {
        structuredJson = await structureNoteWithGemini({
          files,
          subject,
          text,
        });
      } catch (aiErr) {
        console.error("Gemini AI generation failed after retries:", aiErr.message);
        return res.status(502).json({
          error: "AI_FAILED",
          message: "The AI service was unable to structure your note. Please try again.",
        });
      }

      await logAiCall(req.userSupabase, req.user.id);
      return res.status(200).json(structuredJson);
    } catch (unexpectedErr) {
      console.error("Unexpected server error:", unexpectedErr.message);
      return res.status(500).json({
        error: "INTERNAL_ERROR",
        message: "An unexpected server error occurred.",
      });
    }
  }
);

/**
 * POST /api/notes/study-pack
 * Generates interactive Memory Cards (flashcards) and an MCQ Quiz for an entire subject.
 */
router.post("/notes/study-pack", requireAuth, async (req, res) => {
  try {
    const allowed = await isWithinDailyQuota(req.userSupabase);
    if (!allowed) {
      return res.status(429).json({
        error: "DAILY_LIMIT",
        message: "Daily AI limit reached. Try again tomorrow.",
      });
    }

    const subject = req.body?.subject || "General";
    const notesDigest = req.body?.notesDigest || "";

    const validation = validateStudyPackInput(notesDigest);
    if (!validation.valid) {
      return res.status(400).json({
        error: "BAD_INPUT",
        message: validation.error,
      });
    }

    let studyPack;
    try {
      studyPack = await generateStudyPackWithGemini({
        subject,
        notesDigest,
      });
    } catch (aiErr) {
      console.error("Gemini Study Pack generation failed:", aiErr.message);
      return res.status(502).json({
        error: "AI_FAILED",
        message: "The AI service could not generate memory cards and quiz right now. Please try again.",
      });
    }

    await logAiCall(req.userSupabase, req.user.id);
    return res.status(200).json(studyPack);
  } catch (unexpectedErr) {
    console.error("Unexpected server error in /notes/study-pack:", unexpectedErr.message);
    return res.status(500).json({
      error: "INTERNAL_ERROR",
      message: "An unexpected server error occurred.",
    });
  }
});

export default router;
