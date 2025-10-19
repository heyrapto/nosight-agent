import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";

console.log("🔑 Google Gemini API Key present:", !!process.env.GOOGLE_GENERATIVE_AI_API_KEY);

const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

let model: ReturnType<ReturnType<typeof createGoogleGenerativeAI>> | ReturnType<ReturnType<typeof createOpenAI>>;

if (geminiKey) {
  // Configure Gemini provider
  const google = createGoogleGenerativeAI({ apiKey: geminiKey });
  // Gemini 1.5 Flash for fast, streaming analysis
  model = google("models/gemini-1.5-flash");
} else {
  // Fallback to Ollama-compatible endpoint (Nosana shared endpoint or local)
  const baseURL = process.env.OLLAMA_API_URL || "http://localhost:11434/v1";
  const fallbackModelName = process.env.MODEL_NAME_AT_ENDPOINT || "llama3.2:3b";
  const ollama = createOpenAI({ baseURL, apiKey: process.env.OLLAMA_API_KEY || "ollama" });
  model = ollama(fallbackModelName);
  console.warn("⚠️ Using Ollama fallback model:", fallbackModelName, "at", baseURL);
}

export const openaiModel = model;
