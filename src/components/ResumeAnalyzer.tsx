"use client";

import { useState, useCallback } from "react";
import axios from "axios";
import {
  Loader2,
  UploadCloud,
  FileText,
  Download,
  Sparkles,
  Briefcase,
  AlertCircle,
  Home,
  CheckCircle2,
  Shield,
  Zap,
} from "lucide-react";
import Link from "next/link";
import jsPDF from "jspdf";
import { extractResumeText } from "@/lib/extractText";
import type { AnalysisResult, ResumeFix } from "@/lib/types";
import ScoreDashboard from "./ScoreDashboard";
import FixPanel from "./FixPanel";
import AnalysisCards from "./AnalysisCards";

const LOADING_STEPS = [
  "Extracting resume text...",
  "Running ATS compatibility check...",
  "Analyzing skills & projects...",
  "Generating improvement suggestions...",
  "Building your optimized resume...",
];

export default function ResumeAnalyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [applyingFixes, setApplyingFixes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [fixedResume, setFixedResume] = useState<string | null>(null);
  const [showResume, setShowResume] = useState(true);

  const handleFile = useCallback((f: File | null) => {
    if (!f) return;
    const name = f.name.toLowerCase();
    if (!name.endsWith(".pdf") && !name.endsWith(".docx") && !name.endsWith(".doc")) {
      setError("Please upload a PDF or DOCX file.");
      return;
    }
    setFile(f);
    setError(null);
    setResult(null);
    setFixedResume(null);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files?.[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const analyze = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setFixedResume(null);
    setLoadingStep(0);

    const stepInterval = setInterval(() => {
      setLoadingStep((s) => (s < LOADING_STEPS.length - 1 ? s + 1 : s));
    }, 8000);

    try {
      setLoadingStep(0);
      const text = await extractResumeText(file);
      setResumeText(text);
      setLoadingStep(1);

      const res = await axios.post<AnalysisResult>("/api/analyze", {
        text,
        jobDescription: jobDescription.trim() || undefined,
      });

      setResult(res.data);
      if (res.data.improvedResume) setShowResume(true);
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? String(err.response.data.error)
          : err instanceof Error
            ? err.message
            : "Could not analyze resume. Check your API key and try again.";
      setError(msg);
    } finally {
      clearInterval(stepInterval);
      setLoading(false);
    }
  };

  const handleApplyFixes = async (accepted: ResumeFix[]) => {
    if (!resumeText || !accepted.length) return;

    setApplyingFixes(true);
    setError(null);

    try {
      const res = await axios.post<{ improvedResume: string }>("/api/fix-resume", {
        resumeText,
        fixes: accepted.map((f) => ({
          issue: f.issue,
          suggestion: f.suggestion,
        })),
      });

      setFixedResume(res.data.improvedResume);
      setShowResume(true);
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? String(err.response.data.error)
          : "Failed to apply fixes";
      setError(msg);
    } finally {
      setApplyingFixes(false);
    }
  };

  const downloadPdf = (content: string, filename: string) => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    let y = 50;
    const margin = 50;
    const maxWidth = 495;

    content.split("\n").forEach((line) => {
      if (!line.trim()) {
        y += 12;
        return;
      }

      const isHeading =
        line === line.toUpperCase() && line.length < 40 && !line.includes("@");
      doc.setFont("helvetica", isHeading ? "bold" : "normal");
      doc.setFontSize(isHeading ? 13 : 11);

      const wrapped = doc.splitTextToSize(line, maxWidth);
      if (y + wrapped.length * 16 > 780) {
        doc.addPage();
        y = 50;
      }
      doc.text(wrapped, margin, y);
      y += wrapped.length * (isHeading ? 20 : 16);
    });

    doc.save(filename);
  };

  const displayResume = fixedResume ?? result?.improvedResume ?? null;

  return (
    <div className="min-h-screen w-full text-white relative overflow-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 -z-10 bg-[#06080f]">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[100px] animate-pulse [animation-delay:2s]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-indigo-500/5 rounded-full blur-[80px]" />
      </div>

      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#06080f]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">
              ResumeSensei
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
              <Zap className="h-3 w-3" />
              100% Free
            </span>
            <Link
              href="/"
              className="text-sm text-zinc-400 hover:text-white flex items-center gap-1.5 transition"
            >
              <Home className="h-4 w-4" />
              Home
            </Link>
          </div>
        </div>
      </nav>

      <div className="px-6 py-10 max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-white via-blue-100 to-purple-200 bg-clip-text text-transparent">
              AI Resume Analyzer & Fixer
            </span>
          </h1>
          <p className="mt-3 text-zinc-400 max-w-xl mx-auto">
            Upload your resume — get ATS scores, 20+ insights, interactive fixes,
            and a rewritten resume. Powered by Gemini AI.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          {/* Left column — upload */}
          <div className="xl:col-span-2 space-y-5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-sm p-6 shadow-2xl shadow-black/20">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <UploadCloud className="h-5 w-5 text-blue-400" />
                Upload Resume
              </h2>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={`relative rounded-xl border-2 border-dashed transition-all duration-200 ${
                  dragOver
                    ? "border-blue-400 bg-blue-500/10 scale-[1.01]"
                    : file
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : "border-white/15 hover:border-white/25 hover:bg-white/[0.02]"
                }`}
              >
                <label className="cursor-pointer flex flex-col items-center gap-3 p-10">
                  {file ? (
                    <>
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
                        <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                      </div>
                      <span className="text-white font-medium">{file.name}</span>
                      <span className="text-xs text-zinc-500">
                        {(file.size / 1024).toFixed(0)} KB — click to change
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center">
                        <FileText className="h-7 w-7 text-blue-400" />
                      </div>
                      <span className="text-zinc-300 font-medium">
                        Drop PDF or DOCX here
                      </span>
                      <span className="text-xs text-zinc-500">or click to browse</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <div className="mt-5">
                <label className="text-sm text-zinc-400 flex items-center gap-2 mb-2">
                  <Briefcase className="h-4 w-4" />
                  Job Description <span className="text-zinc-600">(optional)</span>
                </label>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste a job posting for tailored keyword matching..."
                  className="w-full h-24 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder:text-zinc-600 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/30 transition"
                />
              </div>

              <button
                onClick={analyze}
                disabled={!file || loading}
                className="mt-5 w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white font-semibold flex justify-center items-center gap-2 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-500/20"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin h-5 w-5" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    Analyze & Fix Resume
                  </>
                )}
              </button>

              {error && (
                <div className="mt-4 flex items-start gap-2.5 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-300 text-sm">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-5 flex items-center gap-2 text-xs text-zinc-500">
                <Shield className="h-3.5 w-3.5" />
                Your file is processed securely and never stored
              </div>
            </div>

            {/* Resume preview */}
            {displayResume && (
              <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 to-blue-500/5 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold text-emerald-300 flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    {fixedResume ? "Fixed Resume" : "AI-Optimized Resume"}
                  </h3>
                  <button
                    onClick={() => setShowResume(!showResume)}
                    className="text-xs text-zinc-500 hover:text-white transition"
                  >
                    {showResume ? "Collapse" : "Expand"}
                  </button>
                </div>

                {showResume && (
                  <>
                    <pre className="bg-black/40 rounded-xl p-5 text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto font-sans border border-white/5">
                      {displayResume}
                    </pre>
                    <button
                      onClick={() =>
                        downloadPdf(
                          displayResume,
                          fixedResume ? "Fixed_Resume.pdf" : "Optimized_Resume.pdf"
                        )
                      }
                      className="mt-4 w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold flex items-center justify-center gap-2 transition"
                    >
                      <Download className="h-5 w-5" />
                      Download PDF
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right column — results */}
          <div className="xl:col-span-3 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-sm p-6 shadow-2xl shadow-black/20 min-h-[500px] max-h-[calc(100vh-140px)] overflow-y-auto">
            <h2 className="text-lg font-semibold text-white mb-5">Analysis Results</h2>

            {!result && !loading && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center mb-5">
                  <FileText className="h-10 w-10 text-zinc-600" />
                </div>
                <p className="text-zinc-500 max-w-xs">
                  Upload your resume and hit analyze to see scores, insights, and fixes
                </p>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="relative mb-8">
                  <Loader2 className="h-14 w-14 animate-spin text-indigo-400" />
                </div>
                <p className="text-zinc-300 font-medium mb-2">
                  {LOADING_STEPS[loadingStep]}
                </p>
                <div className="flex gap-1.5 mt-4">
                  {LOADING_STEPS.map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-500 ${
                        i <= loadingStep
                          ? "w-8 bg-indigo-500"
                          : "w-3 bg-white/10"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-zinc-600 mt-4">Usually takes 30–60 seconds</p>
              </div>
            )}

            {result && (
              <>
                <ScoreDashboard scores={result.scores} summary={result.summary} />
                <FixPanel
                  fixes={result.fixes}
                  onApplyFixes={handleApplyFixes}
                  applying={applyingFixes}
                />
                <AnalysisCards
                  sections={result.sections}
                  githubResults={result.githubResults}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
