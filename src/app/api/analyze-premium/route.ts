import { NextRequest, NextResponse } from "next/server";
import { analyzeResume } from "@/lib/gemini";
import { verifyGithubLinks } from "@/lib/github";

export const maxDuration = 90;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, jobDescription } = body as {
      text?: string;
      jobDescription?: string;
    };

    if (!text?.trim() || text.trim().length < 50) {
      return NextResponse.json(
        { error: "Resume text is too short. Upload a valid PDF or DOCX." },
        { status: 400 }
      );
    }

    const [analysis, githubResults] = await Promise.all([
      analyzeResume(text.trim(), "premium", jobDescription),
      verifyGithubLinks(text),
    ]);

    return NextResponse.json({
      ...analysis,
      githubResults,
      analysis: analysis.sections
        .map((s) => `${s.title}\n${s.content}`)
        .join("\n\n") + (analysis.improvedResume ? `\n\nNEW_RESUME_OUTPUT\n${analysis.improvedResume}` : ""),
    });
  } catch (err) {
    console.error("Premium analyze error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to analyze resume";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
