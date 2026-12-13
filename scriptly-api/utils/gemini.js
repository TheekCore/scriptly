import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { buildNotePrompt, buildStudyPackPrompt } from "../prompts.js";
import { validateNoteJsonShape, validateStudyPackJsonShape } from "./validator.js";
import { withRetry } from "./retry.js";

dotenv.config();

/**
 * Shared Gemini JSON runner with model failover (for 503 high-demand spikes)
 * and automatic retry backoff.
 * 
 * @param {{ contents: Array, validate: (data: any) => boolean, temperature?: number }} params
 * @returns {Promise<object>}
 */
async function callGeminiJson({ contents, validate, temperature = 0.2 }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const configuredModel = process.env.GEMINI_MODEL;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }
  if (!configuredModel) {
    throw new Error("GEMINI_MODEL environment variable is not set");
  }

  const ai = new GoogleGenAI({ apiKey });

  const candidateModels = Array.from(
    new Set([configuredModel, "gemini-3.5-flash-lite", "gemini-3.5-flash"])
  );

  let lastError;

  for (const modelName of candidateModels) {
    try {
      return await withRetry(async () => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            responseMimeType: "application/json",
            temperature,
          },
        });

        const rawText = response.text;
        if (!rawText) {
          throw new Error("Empty response received from Gemini model");
        }

        let parsed;
        try {
          parsed = JSON.parse(rawText);
        } catch (parseErr) {
          throw new Error(`Failed to parse AI response as JSON: ${parseErr.message}`);
        }

        if (!validate(parsed)) {
          throw new Error("Gemini returned JSON with missing or invalid fields");
        }

        return parsed;
      }, [1500, 3000]);
    } catch (err) {
      lastError = err;
      console.warn(
        `[Gemini Pipeline] Model ${modelName} failed (${err.status || err.message}). Attempting next candidate...`
      );
    }
  }

  throw lastError;
}

/**
 * Calls Google Gemini using the official @google/genai SDK to structure lecture notes.
 */
export async function structureNoteWithGemini({ files = [], subject, text }) {
  const imageParts = (files || []).map((file) => ({
    inlineData: {
      mimeType: file.mimetype,
      data: file.buffer.toString("base64"),
    },
  }));

  const promptText = buildNotePrompt(subject, text);
  const contents = [...imageParts, { text: promptText }];

  return callGeminiJson({
    contents,
    validate: validateNoteJsonShape,
    temperature: 0.2,
  });
}

/**
 * Calls Google Gemini to generate subject-wide Memory Cards and an MCQ Quiz
 * from a digest of saved lecture notes.
 */
export async function generateStudyPackWithGemini({ subject, notesDigest }) {
  const promptText = buildStudyPackPrompt(subject, notesDigest);
  return callGeminiJson({
    contents: [{ text: promptText }],
    validate: validateStudyPackJsonShape,
    temperature: 0.3,
  });
}
