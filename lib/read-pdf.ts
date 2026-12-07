export async function readPdf(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  try {
    const response = await fetch("/api/parse", { method: "POST", body });
    const type = response.headers.get("content-type") ?? "";
    if (type.includes("json")) {
      const data = (await response.json()) as { text?: string; error?: string };
      if (response.ok && data.text?.trim()) return data.text;
      if (!response.ok && response.status !== 404 && data.error) throw new Error(data.error);
    }
  } catch (reason) {
    if (reason instanceof Error && reason.message !== "Failed to fetch" && !reason.message.startsWith("Unexpected")) {
      throw reason;
    }
  }

  const { extractText } = await import("unpdf");
  const extracted = await extractText(new Uint8Array(await file.arrayBuffer()), { mergePages: true });
  const text = Array.isArray(extracted.text) ? extracted.text.join("\n") : extracted.text;
  if (!text?.trim()) throw new Error("No text came out of that PDF. Paste the resume text instead.");
  return text;
}
