/** @deprecated Use /api/extract server-side instead */
export async function extractResumeText(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/extract", {
    method: "POST",
    body: formData,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error ?? "Failed to extract resume text");
  }

  return data.text as string;
}
