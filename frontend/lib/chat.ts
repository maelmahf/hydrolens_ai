import { answerSchema, type Answer } from "./contracts";
/** Display only backend-validated synthesis or explicitly labeled abstention. This is buffered SSE, not token-time generation. */
export async function streamAnswer(
  question: string,
  documentId: string,
  onText: (text: string) => void,
): Promise<Answer> {
  const token = sessionStorage.getItem("hydrolens-api-token");
  const response = await fetch("/api/chat/stream", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-API-Key": token } : {}),
    },
    body: JSON.stringify({
      question,
      top_k: 8,
      ...(documentId ? { document_id: documentId } : {}),
    }),
  });
  if (!response.ok) {
    let message = `Local assistant unavailable (${response.status}).`;
    try {
      const error = await response.json();
      if (typeof error.detail === "string") message = error.detail;
    } catch {}
    throw new Error(message);
  }
  if (!response.body)
    throw new Error("The local assistant returned no response stream.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "",
    text = "",
    metadata: Record<string, unknown> | undefined,
    done = false;
  function event(block: string) {
    const lines = block.split("\n");
    const type = lines
      .find((line) => line.startsWith("event:"))
      ?.slice(6)
      .trim();
    const body = lines
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");
    if (!body) return;
    const data: unknown = JSON.parse(body);
    if (type === "metadata" && data && typeof data === "object")
      metadata = data as Record<string, unknown>;
    if (
      type === "text" &&
      data &&
      typeof data === "object" &&
      "text" in data &&
      typeof data.text === "string"
    ) {
      text += data.text;
      onText(text);
    }
    if (type === "done") done = true;
  }
  while (true) {
    const { value, done: finished } = await reader.read();
    buffer += decoder.decode(value, { stream: !finished });
    let end;
    while ((end = buffer.indexOf("\n\n")) >= 0) {
      event(buffer.slice(0, end));
      buffer = buffer.slice(end + 2);
    }
    if (finished) break;
  }
  if (!done || !metadata)
    throw new Error(
      "The local response stream ended before validation completed.",
    );
  return answerSchema.parse({ ...metadata, answer: text });
}
