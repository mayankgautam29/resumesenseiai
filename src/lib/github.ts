import type { GithubResult } from "./types";

const GITHUB_URL_REGEX =
  /https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+(?:\/[^\s]*)?/gi;

export function extractGithubLinks(text: string): string[] {
  const matches = text.match(GITHUB_URL_REGEX) ?? [];
  return [...new Set(matches.map((link) => link.replace(/[),.;]+$/, "")))];
}

export async function verifyGithubLinks(text: string): Promise<GithubResult[]> {
  const links = extractGithubLinks(text);
  if (!links.length) return [];

  const results = await Promise.all(
    links.map(async (link): Promise<GithubResult> => {
      try {
        const res = await fetch(link, {
          method: "HEAD",
          redirect: "follow",
          signal: AbortSignal.timeout(8000),
        });

        if (res.ok) {
          return { link, status: "Valid", details: "Repository is publicly accessible" };
        }
        if (res.status === 404) {
          return { link, status: "Invalid", details: "Repository not found (404)" };
        }
        return {
          link,
          status: "Invalid",
          details: `HTTP ${res.status} — may be private or restricted`,
        };
      } catch {
        return { link, status: "Unreachable", details: "Could not reach GitHub" };
      }
    })
  );

  return results;
}
