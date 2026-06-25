import { GoogleGenerativeAI } from "@google/generative-ai";
import type { AnalysisResult, AnalyzeMode } from "./types";

/** Ordered by reliability on free tier — lite first (often less congested) */
const MODELS = [
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.0-flash-001",
  "gemini-2.5-pro",
] as const;

const RETRIES_PER_MODEL = 3;
const RETRY_DELAYS_MS = [2000, 4000, 8000];

const SECTION_TITLES = [
  "User Identity Summary",
  "Key Academic Details",
  "Complete Skills Breakdown",
  "Skill Authenticity Verification",
  "Project Analysis & Impact Score",
  "AI Achievement Rewriter",
  "Resume Gap & Weakness Detection",
  "Job Description Matching",
  "Recruiter Eye-Tracking Simulation",
  "ATS Compatibility Check",
  "Overall Resume Scoring",
  "Tone & Personality Detection",
  "Resume Improvements",
  "Domain-Specific Suggestions",
  "Template Structure Suggestions",
  "Grammar Fixes",
  "Skill Additions",
  "Course Suggestions",
  "Project Ideas to Add",
  "Summary",
] as const;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to .env — get a free key at https://aistudio.google.com/apikey"
    );
  }
  return new GoogleGenerativeAI(apiKey);
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function isTransient(err: unknown): boolean {
  const msg = errorMessage(err);
  return (
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("high demand") ||
    msg.includes("Service Unavailable") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("overloaded") ||
    msg.includes("try again later")
  );
}

function isModelGone(err: unknown): boolean {
  const msg = errorMessage(err);
  return msg.includes("404") || msg.includes("not found");
}

function isFatal(err: unknown): boolean {
  const msg = errorMessage(err);
  return (
    msg.includes("API_KEY_INVALID") ||
    msg.includes("API key not valid") ||
    msg.includes("PERMISSION_DENIED")
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function friendlyError(err: unknown): string {
  const msg = errorMessage(err);
  if (msg.includes("429") || msg.includes("quota")) {
    return "Gemini API rate limit reached. Wait 1–2 minutes and try again.";
  }
  if (
    msg.includes("503") ||
    msg.includes("high demand") ||
    msg.includes("Service Unavailable") ||
    msg.includes("try again later")
  ) {
    return "Gemini servers are busy right now. Please wait a minute and try again.";
  }
  if (msg.includes("404") || msg.includes("not found")) {
    return "Gemini model unavailable. Please try again later.";
  }
  if (msg.includes("API_KEY_INVALID") || msg.includes("API key not valid")) {
    return "Invalid GEMINI_API_KEY. Check your key in Vercel env vars or .env.";
  }
  if (msg.includes("truncated") || msg.includes("empty response")) {
    return "AI response was incomplete. Please try again with a shorter resume.";
  }
  return msg;
}

function buildAnalysisPrompt(
  resumeText: string,
  jobDescription?: string
): string {
  const jdBlock = jobDescription?.trim()
    ? `\n\nTarget Job Description:\n${jobDescription.trim().slice(0, 4000)}`
    : "";

  return `You are an expert resume coach and ATS specialist.

Return ONLY valid JSON (no markdown fences). Keep each section concise: 3-5 bullet points, max 80 words per section.

{
  "sections": [
    { "title": "<exact canonical title>", "content": "<markdown bullets>" }
  ],
  "scores": { "ats": <0-100>, "overall": <0-100>, "readability": <0-100>, "impact": <0-100> },
  "fixes": [
    { "id": "fix-1", "category": "<grammar|achievement|structure|keyword|content>", "issue": "...", "suggestion": "..." }
  ],
  "summary": "<2 sentences>"
}

Include ALL section titles exactly once: ${SECTION_TITLES.join(", ")}
Provide exactly 8 fixes. Be specific and actionable. Do NOT include improvedResume in this response.

RESUME:
${resumeText.slice(0, 12000)}${jdBlock}`;
}

function buildResumePrompt(resumeText: string, jobDescription?: string): string {
  const jdBlock = jobDescription?.trim()
    ? `\n\nOptimize for this job:\n${jobDescription.trim().slice(0, 3000)}`
    : "";

  return `Rewrite this resume to be ATS-optimized. Use strong action verbs and quantified achievements.
Return ONLY the resume text (plain text, clear sections: Name, Contact, Summary, Skills, Experience, Projects, Education).
Do not invent facts. Keep all real experience accurate.

ORIGINAL RESUME:
${resumeText.slice(0, 12000)}${jdBlock}`;
}

function extractJsonString(raw: string): string {
  let cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned) {
    throw new Error("AI returned an empty response");
  }

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }

  return cleaned;
}

function parseJsonResponse(raw: string): AnalysisResult {
  const cleaned = extractJsonString(raw);

  let parsed: AnalysisResult;
  try {
    parsed = JSON.parse(cleaned) as AnalysisResult;
  } catch {
    throw new Error(
      "AI response was truncated or invalid JSON. Please try again with a shorter resume."
    );
  }

  if (!parsed.sections?.length) {
    throw new Error("Invalid AI response: missing sections");
  }

  return {
    sections: parsed.sections,
    scores: parsed.scores ?? { ats: 0, overall: 0, readability: 0, impact: 0 },
    fixes: parsed.fixes ?? [],
    summary: parsed.summary ?? "",
    improvedResume: parsed.improvedResume,
    githubResults: [],
  };
}

type GenerateResult = { text: string; finishReason?: string };

async function callModel(
  modelName: string,
  prompt: string,
  options: { json?: boolean; maxTokens?: number }
): Promise<GenerateResult> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: options.maxTokens ?? 8192,
      ...(options.json ? { responseMimeType: "application/json" } : {}),
    },
  });

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const finishReason = result.response.candidates?.[0]?.finishReason ?? undefined;

  if (!text?.trim()) {
    throw new Error("AI returned an empty response");
  }

  if (finishReason === "MAX_TOKENS" && options.json) {
    throw new Error("AI response was truncated (token limit)");
  }

  return { text, finishReason };
}

async function generateWithFallback(
  prompt: string,
  options: { json?: boolean; maxTokens?: number }
): Promise<GenerateResult> {
  let lastError: Error | null = null;

  for (const modelName of MODELS) {
    for (let attempt = 0; attempt < RETRIES_PER_MODEL; attempt++) {
      try {
        const result = await callModel(modelName, prompt, options);
        if (attempt > 0) {
          console.log(`Gemini succeeded on ${modelName} after ${attempt + 1} attempts`);
        }
        return result;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        const msg = lastError.message;

        console.warn(
          `Gemini ${modelName} attempt ${attempt + 1}/${RETRIES_PER_MODEL} failed:`,
          msg.slice(0, 120)
        );

        if (isFatal(err)) {
          throw new Error(friendlyError(err));
        }

        if (isTransient(err) && attempt < RETRIES_PER_MODEL - 1) {
          await sleep(RETRY_DELAYS_MS[attempt] ?? 4000);
          continue;
        }

        if (isTransient(err) || isModelGone(err)) {
          break;
        }

        break;
      }
    }
  }

  throw new Error(friendlyError(lastError));
}

async function generateImprovedResume(
  resumeText: string,
  jobDescription?: string
): Promise<string> {
  const { text } = await generateWithFallback(
    buildResumePrompt(resumeText, jobDescription),
    { maxTokens: 4096 }
  );
  return text.trim();
}

export async function analyzeResume(
  resumeText: string,
  mode: AnalyzeMode = "free",
  jobDescription?: string
): Promise<AnalysisResult> {
  const { text } = await generateWithFallback(
    buildAnalysisPrompt(resumeText, jobDescription),
    { json: true, maxTokens: 8192 }
  );

  const analysis = parseJsonResponse(text);

  if (mode === "premium") {
    try {
      analysis.improvedResume = await generateImprovedResume(
        resumeText,
        jobDescription
      );
    } catch (err) {
      console.warn("Improved resume generation failed:", err);
    }
  }

  return analysis;
}

export async function applyFixes(
  resumeText: string,
  acceptedFixes: { issue: string; suggestion: string }[]
): Promise<string> {
  const fixList = acceptedFixes
    .map((f, i) => `${i + 1}. Issue: ${f.issue}\n   Apply: ${f.suggestion}`)
    .join("\n");

  const prompt = `Apply ONLY these fixes to the resume. Do not invent facts.
Return ONLY the improved resume text.

FIXES:
${fixList}

RESUME:
${resumeText.slice(0, 12000)}`;

  const { text } = await generateWithFallback(prompt, { maxTokens: 4096 });
  return text.trim();
}
