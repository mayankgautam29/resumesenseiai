import { NextRequest, NextResponse } from "next/server";
import { applyFixes } from "@/lib/gemini";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { resumeText, fixes } = body as {
      resumeText?: string;
      fixes?: { issue: string; suggestion: string }[];
    };

    if (!resumeText?.trim()) {
      return NextResponse.json({ error: "Resume text is required" }, { status: 400 });
    }

    if (!fixes?.length) {
      return NextResponse.json(
        { error: "Select at least one fix to apply" },
        { status: 400 }
      );
    }

    const improvedResume = await applyFixes(resumeText, fixes);

    return NextResponse.json({ improvedResume });
  } catch (err) {
    console.error("Fix resume error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to apply fixes";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
