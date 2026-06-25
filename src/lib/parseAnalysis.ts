import type { AnalysisSection } from "./types";

const CANONICAL_HEADINGS = [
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
];

/** Fallback parser when AI returns markdown instead of structured JSON sections */
export function splitMarkdownIntoSections(text: string): AnalysisSection[] {
  const clean = text.replace(/\r/g, "").trim();

  const fuzzyPatterns = CANONICAL_HEADINGS.map((h) => ({
    canon: h,
    regex: new RegExp(
      h
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/&/g, "(&|and)")
        .replace(/Summary/, "(Summary|Overview)")
        .replace(/Project Analysis/, "Project Analysis( & Impact Score)?"),
      "i"
    ),
  }));

  const lines = clean.split("\n");
  const found: { index: number; canon: string }[] = [];

  lines.forEach((line, i) => {
    const cleanedLine = line.trim().replace(/^#+\s*/, "").replace(/[*:]/g, "");
    fuzzyPatterns.forEach((fp) => {
      if (fp.regex.test(cleanedLine)) {
        found.push({ index: i, canon: fp.canon });
      }
    });
  });

  if (!found.length) {
    return [{ title: "Full Analysis", content: clean }];
  }

  found.sort((a, b) => a.index - b.index);
  const cards: AnalysisSection[] = [];

  for (let i = 0; i < found.length; i++) {
    const start = found[i].index;
    const end = i + 1 < found.length ? found[i + 1].index : lines.length;
    const title = found[i].canon;
    let content = lines.slice(start + 1, end).join("\n").trim();

    if (content && !cards.find((c) => c.title === title)) {
      cards.push({ title, content });
    }
  }

  return cards;
}

export const SECTION_ICONS: Record<string, string> = {
  "User Identity Summary": "👤",
  "Key Academic Details": "🎓",
  "Complete Skills Breakdown": "🛠️",
  "Skill Authenticity Verification": "🔍",
  "Project Analysis & Impact Score": "📊",
  "AI Achievement Rewriter": "✍️",
  "Resume Gap & Weakness Detection": "⚠️",
  "Job Description Matching": "🎯",
  "Recruiter Eye-Tracking Simulation": "👁️",
  "ATS Compatibility Check": "🤖",
  "Overall Resume Scoring": "⭐",
  "Tone & Personality Detection": "💬",
  "Resume Improvements": "📈",
  "Domain-Specific Suggestions": "🏢",
  "Template Structure Suggestions": "📐",
  "Grammar Fixes": "📝",
  "Skill Additions": "➕",
  "Course Suggestions": "📚",
  "Project Ideas to Add": "💡",
  Summary: "📋",
};
