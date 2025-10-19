import { createOpenAI } from "@ai-sdk/openai";

// Check if Gemini API key is available, fallback to OpenRouter if not
const useGemini = !!process.env.GEMINI_API_KEY;
const useOpenRouter = !!process.env.OPENROUTER_API_KEY;

console.log("🔑 Gemini API Key available:", useGemini);
console.log("🔑 OpenRouter API Key available:", useOpenRouter);

if (!useGemini && !useOpenRouter) {
  throw new Error(
    'Missing environment variable: "GEMINI_API_KEY" or "OPENROUTER_API_KEY"'
  );
}

// Use Gemini via OpenRouter's unified API (better compatibility with Mastra)
// or direct OpenRouter API if Gemini key not available
const provider = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY || process.env.GEMINI_API_KEY,
});

// Use Google's Gemini 2.0 Flash model for fast, intelligent responses
// Alternative models:
// - "google/gemini-2.0-flash-thinking-exp:free" - Advanced reasoning
// - "google/gemini-pro-1.5" - More capable but slower
// - "openai/gpt-4o-mini" - Fallback option
export const geminiModel = provider(
  useGemini && useOpenRouter
    ? "google/gemini-2.0-flash-exp:free"
    : "openai/gpt-4o-mini"
);

console.log(
  "✅ Model configured:",
  useGemini && useOpenRouter
    ? "google/gemini-2.0-flash-exp:free"
    : "openai/gpt-4o-mini"
);

