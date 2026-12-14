"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { BookOpen, FileUp, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import {
  documentSchema,
  documentsSchema,
  request,
  safeSourceUrl,
} from "../../../lib/contracts";
import { useResearch, authHeaders } from "../../../components/providers";
import { Button } from "../../../components/ui/button";
import {
  PageHeading,
  Loading,
  ErrorState,
} from "../../../components/research-shell";
import { PassageViewer } from "../../../components/passage-viewer";
export default function Library() {
  const { t } = useResearch();
  const client = useQueryClient();
  const form = useRef<HTMLFormElement>(null);
  const [selected, setSelected] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [localError, setLocalError] = useState("");
  const docs = useQuery({
    queryKey: ["documents"],
    queryFn: () =>
      request("/api/documents", documentsSchema, { headers: authHeaders() }),
    refetchInterval: (query) =>
      query.state.data?.some((d) =>
        ["queued", "processing", "indexing"].includes(d.status),
      )
        ? 2000
        : false,
  });
  const upload = useMutation({
    mutationFn: (data: FormData) =>
      request("/api/documents", documentSchema, {
        method: "POST",
        body: data,
        headers: authHeaders(),
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["documents"] });
      form.current?.reset();
    },
  });
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError("");
    const data = new FormData(event.currentTarget);
    const file = data.get("file");
    if (!(file instanceof File) || !file.size) {
      setLocalError("Select a nonempty PDF or TXT file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setLocalError("File exceeds the 8 MiB upload limit.");
      return;
    }
    if (!/\.(pdf|txt)$/i.test(file.name)) {
      setLocalError("Only PDF and TXT documents are supported.");
      return;
    }
    data.delete("permission");
    for (const key of ["doi", "source_url"])
      if (!String(data.get(key) ?? "").trim()) data.delete(key);
    upload.mutate(data);
  }
  return (
    <>
      <PageHeading
        eyebrow={t("library")}
        title={t("libraryTitle")}
        description={t("libraryDescription")}
      />
      <div className="hl-library-layout">
        <section className="hl-panel">
          <div className="hl-panel-title">
            <h2>
              <FileUp size={18} />
              {t("upload")}
            </h2>
            <span className="hl-tag">PDF / TXT · ≤8 MiB</span>
          </div>
          <form className="hl-form" onSubmit={submit} ref={form}>
            <label>
              {t("file")}
              <input
                name="file"
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                required
              />
            </label>
            <label>
              {t("title")}
              <input name="title" maxLength={300} required />
            </label>
            <div className="hl-form-grid">
              <label>
                {t("doi")}
                <input name="doi" maxLength={200} placeholder="10.…" />
              </label>
              <label>
                {t("sourceUrl")}
                <input
                  name="source_url"
                  type="url"
                  maxLength={2000}
                  placeholder="https://…"
                />
              </label>
            </div>
            <label>
              {t("license")}
              <input
                name="license"
                maxLength={300}
                placeholder="CC BY 4.0 / own research notes"
                required
              />
            </label>
            <label className="hl-checkbox">
              <input name="permission" type="checkbox" required />
              {t("permission")}
            </label>
            <Button type="submit" disabled={upload.isPending}>
              <FileUp size={16} />
              {upload.isPending ? t("uploading") : t("upload")}
            </Button>
            {(localError || upload.isError) && (
              <p className="hl-error" role="alert">
                {localError || upload.error?.message}
              </p>
            )}
            {upload.isSuccess && (
              <p className="hl-success" role="status">
                {upload.data.title}: {upload.data.status} ·{" "}
                {upload.data.chunk_count} {t("chunks")}
              </p>
            )}
          </form>
        </section>
        <aside className="hl-note-card">
          <BookOpen size={28} />
          <h2>Evidence stays attached.</h2>
          <p>
            Each indexed passage retains its document and original page. Open a
            passage before trusting a generated claim.
          </p>
          <ul>
            <li>No automatic paper downloading.</li>
            <li>No cloud AI API needed.</li>
            <li>Document text has no tool authority.</li>
          </ul>
          <Link href="/assistant" className="hl-inline-link">
            {t("assistant")} <ArrowUpRight size={15} />
          </Link>
        </aside>
      </div>
      <section className="hl-panel">
        <div className="hl-panel-title">
          <h2>{t("library")}</h2>
          <span className="hl-tag">{docs.data?.length ?? 0}</span>
        </div>
        {docs.isPending ? (
          <Loading />
        ) : docs.isError ? (
          <ErrorState error={docs.error} retry={() => docs.refetch()} />
        ) : !docs.data.length ? (
          <p className="hl-state">{t("emptyLibrary")}</p>
        ) : (
          <div className="hl-doc-list">
            {docs.data.map((doc) => (
              <article key={doc.id} className="hl-document">
                <div className="hl-doc-icon">
                  <BookOpen size={22} />
                </div>
                <div className="hl-doc-info">
                  <h3>{doc.title}</h3>
                  <p>
                    {doc.filename} · {doc.pages} {t("pages")} ·{" "}
                    {doc.chunk_count} {t("chunks")}
                  </p>
                  {doc.doi && <small>DOI: {doc.doi}</small>}
                  {safeSourceUrl(doc.source_url) && (
                    <a
                      href={safeSourceUrl(doc.source_url)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("source")} ↗
                    </a>
                  )}
                </div>
                <div className="hl-document-actions">
                  <span className="hl-tag">{doc.status}</span>
                  <Button
                    variant="outline"
                    onClick={() =>
                      setSelected({ id: doc.id, title: doc.title })
                    }
                    disabled={!doc.chunk_count}
                  >
                    {t("viewPassages")}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {selected && (
        <PassageViewer
          documentId={selected.id}
          title={selected.title}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
