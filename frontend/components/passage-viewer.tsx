"use client";
import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { chunksSchema, request } from "../lib/contracts";
import { useResearch, authHeaders } from "./providers";
import { Button } from "./ui/button";
import { Loading, ErrorState } from "./research-shell";
export function PassageViewer({
  documentId,
  title,
  page,
  chunkId,
  onClose,
}: {
  documentId: string;
  title: string;
  page?: number;
  chunkId?: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = useRef<HTMLElement>(null);
  const { t } = useResearch();
  const query = useQuery({
    queryKey: ["chunks", documentId],
    queryFn: () =>
      request(
        `/api/documents/${encodeURIComponent(documentId)}/chunks`,
        chunksSchema,
        { headers: authHeaders() },
      ),
  });
  useEffect(() => {
    const current = dialog.current;
    current?.showModal();
    return () => current?.close();
  }, []);
  useEffect(() => {
    if (chunkId && query.data) {
      selected.current?.scrollIntoView({ block: "center" });
      selected.current?.focus({ preventScroll: true });
    }
  }, [chunkId, query.data]);
  return (
    <dialog
      className="hl-dialog"
      ref={dialog}
      onCancel={onClose}
      aria-labelledby="passage-title"
    >
      <div className="hl-dialog-head">
        <div>
          <p className="hl-eyebrow">{t("passages")}</p>
          <h2 id="passage-title">{title}</h2>
        </div>
        <Button variant="outline" onClick={onClose}>
          {t("close")}
        </Button>
      </div>
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : (
        <div className="hl-passages">
          {query.data
            .filter((chunk) => page === undefined || chunk.page === page)
            .map((chunk) => (
              <article
                className="hl-passage"
                key={chunk.id}
                ref={chunk.id === chunkId ? selected : undefined}
                tabIndex={chunk.id === chunkId ? 0 : undefined}
                aria-current={chunk.id === chunkId ? "true" : undefined}
              >
                <h3>
                  {t("page")} {chunk.page}
                </h3>
                <p>{chunk.text}</p>
                <small>Chunk {chunk.id}</small>
              </article>
            ))}
          {!query.data.length && <p>{t("noSources")}</p>}
        </div>
      )}
    </dialog>
  );
}
