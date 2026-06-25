/** Client-side resume text extraction — works on Vercel (no serverless pdf-parse). */

async function getPdfJs() {
  if (typeof window === "undefined") {
    throw new Error("PDF extraction must run in the browser.");
  }

  const pdfjs = await import("pdfjs-dist");
  // CDN worker avoids importScripts / fake-worker errors in Next.js
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  return pdfjs;
}

async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjs = await getPdfJs();
  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
    );
  }

  await doc.destroy();

  const text = pages.join("\n").trim();
  if (!text || text.length < 50) {
    throw new Error(
      "Could not extract enough text from PDF. Use a text-based PDF (not a scanned image)."
    );
  }
  return text;
}

async function extractTextFromDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth");
  const buffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  const text = result.value.trim();

  if (!text || text.length < 50) {
    throw new Error("Could not extract enough text from DOCX file.");
  }
  return text;
}

export async function extractResumeText(file: File): Promise<string> {
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf")) {
    return extractTextFromPdf(file);
  }

  if (name.endsWith(".docx")) {
    return extractTextFromDocx(file);
  }

  if (name.endsWith(".doc")) {
    throw new Error(
      "Legacy .doc files are not supported. Please save as .docx or PDF."
    );
  }

  throw new Error("Unsupported file type. Please upload PDF or DOCX.");
}
