export interface AnalysisSection {
  title: string;
  content: string;
}

export interface ResumeScores {
  ats: number;
  overall: number;
  readability: number;
  impact: number;
}

export interface GithubResult {
  link: string;
  status: "Valid" | "Invalid" | "Unreachable";
  details?: string;
}

export interface ResumeFix {
  id: string;
  category: "grammar" | "achievement" | "structure" | "keyword" | "content";
  issue: string;
  suggestion: string;
}

export interface AnalysisResult {
  sections: AnalysisSection[];
  scores: ResumeScores;
  githubResults: GithubResult[];
  fixes: ResumeFix[];
  summary: string;
  improvedResume?: string;
}

export type AnalyzeMode = "free" | "premium";
