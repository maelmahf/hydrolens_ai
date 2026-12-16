import { z } from "zod";

export const environmentSchema = z.object({
  records: z.array(
    z.object({
      date: z.string(),
      precipitation_mm: z.number().nullable(),
      temperature_c: z.number().nullable(),
    }),
  ),
  provenance: z
    .object({
      title: z.string(),
      url: z.string(),
      license: z.string(),
      data_kind: z.string(),
      latitude: z.number(),
      longitude: z.number(),
      retrieved_at: z.string().optional(),
    })
    .passthrough(),
});
export const documentSchema = z.object({
  id: z.string(),
  title: z.string(),
  filename: z.string(),
  status: z.string(),
  pages: z.number(),
  chunk_count: z.number(),
  doi: z.string().nullable().optional(),
  source_url: z.string().nullable().optional(),
});
export const documentsSchema = z.array(documentSchema);
export const chunkSchema = z.object({
  id: z.string(),
  document_id: z.string(),
  page: z.number(),
  text: z.string(),
});
export const chunksSchema = z.array(chunkSchema);
export const citationSchema = z.object({
  id: z.string(),
  document_id: z.string(),
  title: z.string(),
  page: z.number(),
  excerpt: z.string(),
  doi: z.string().nullable().optional(),
  source_url: z.string().nullable().optional(),
});
export const answerSchema = z.object({
  answer_mode: z.enum(["generated", "fallback_excerpt", "abstained"]).optional(),
  retrieval: z.record(z.string(), z.unknown()).optional(),
  generation_performed: z.boolean().optional(),
  answer: z.string(),
  abstained: z.boolean(),
  citations: z.array(citationSchema),
  model: z.string(),
  latency_ms: z.number(),
  reason: z.string().nullable().optional(),
});
export const simulationSchema = z.object({
  recharge_m3: z.number(),
  annual_balance_m3: z.number(),
  cumulative: z.array(
    z.object({ year: z.number(), storage_change_m3: z.number() }),
  ),
  assumptions: z.array(z.string()),
  data_kind: z.literal("modeled"),
});
export const infrastructureSchema = z
  .object({
    ollama_available: z.boolean(),
    model: z.string(),
    embedding_model: z.string(),
    models: z.array(z.unknown()),
    database: z.union([z.string(), z.record(z.string(), z.unknown())]),
    hardware: z.record(z.string(), z.unknown()),
  })
  .passthrough();
export type Environment = z.infer<typeof environmentSchema>;
export type ResearchDocument = z.infer<typeof documentSchema>;
export type Citation = z.infer<typeof citationSchema>;
export type Answer = z.infer<typeof answerSchema>;
export type Simulation = z.infer<typeof simulationSchema>;
export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const token =
    typeof window === "undefined"
      ? ""
      : sessionStorage.getItem("hydrolens-api-token");
  const response = await fetch(path, {
    ...init,
    headers: { ...(token ? { "X-API-Key": token } : {}), ...init?.headers },
  });
  if (!response.ok) {
    let detail = "";
    try {
      const data = await response.json();
      detail = typeof data.detail === "string" ? data.detail : "";
    } catch {}
    throw new Error(
      detail ||
        `Request failed (${response.status}). Check the backend and retry.`,
    );
  }
  const parsed = schema.safeParse(await response.json());
  if (!parsed.success)
    throw new Error(
      "The service returned an incompatible response. No unvalidated data is displayed.",
    );
  return parsed.data;
}
export function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function safeSourceUrl(
  value: string | undefined | null,
): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {}
}
