"use client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  MessageSquare,
  Send,
  Trash2,
  BookOpen,
  Clock,
  ShieldCheck,
} from "lucide-react";
import {
  answerSchema,
  documentsSchema,
  request,
  safeSourceUrl,
  type Answer,
  type Citation,
} from "../../../lib/contracts";
import { useResearch, authHeaders } from "../../../components/providers";
import { Button } from "../../../components/ui/button";
import { PageHeading } from "../../../components/research-shell";
import { streamAnswer } from "../../../lib/chat";
import { PassageViewer } from "../../../components/passage-viewer";
type Turn = { question: string; response: Answer };
export default function Assistant() {
  const { t } = useResearch();
  const [question, setQuestion] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [scope, setScope] = useState("");
  const [history, setHistory] = useState<Turn[]>([]);
  const [ready, setReady] = useState(false);
  const [citation, setCitation] = useState<Citation | null>(null);
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("hydrolens-conversation");
      if (stored) {
        const parsed = JSON.parse(stored) as unknown;
        if (Array.isArray(parsed)) {
          setHistory(
            parsed.flatMap((item) => {
              if (
                !item ||
                typeof item !== "object" ||
                typeof item.question !== "string"
              )
                return [];
              const response = answerSchema.safeParse(item.response);
              return response.success
                ? [{ question: item.question, response: response.data }]
                : [];
            }),
          );
        }
      }
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      sessionStorage.setItem(
        "hydrolens-conversation",
        JSON.stringify(history.slice(-15)),
      );
  }, [history, ready]);
  const docs = useQuery({
    queryKey: ["documents"],
    queryFn: () =>
      request("/api/documents", documentsSchema, { headers: authHeaders() }),
  });
  const ask = useMutation({
    mutationFn: (value: string) => {
      setStreamingText("");
      return streamAnswer(value, scope, setStreamingText);
    },
    onSuccess: (response, value) => {
      setHistory((old) => [...old, { question: value, response }]);
      setQuestion("");
      setStreamingText("");
    },
  });
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (question.trim()) ask.mutate(question.trim());
  }
  return (
    <>
      <PageHeading
        eyebrow={t("assistant")}
        title={t("assistantTitle")}
        description={t("assistantDescription")}
        action={
          <Button
            variant="outline"
            onClick={() => setHistory([])}
            disabled={!history.length || ask.isPending}
          >
            {t("newConversation")}
          </Button>
        }
      />
      <div className="hl-notice">
        <ShieldCheck size={21} />
        <p>{t("historyNote")}</p>
      </div>
      <section
        className="hl-chat-history"
        aria-label="Conversation history"
        aria-live="polite"
      >
        {!history.length && (
          <div className="hl-chat-empty">
            <span>
              <MessageSquare size={28} />
            </span>
            <h2>{t("question")}</h2>
            <p>{t("assistantDescription")}</p>
          </div>
        )}
        {history.map((turn, index) => (
          <article className="hl-turn" key={index}>
            <div className="hl-user-question">
              <div className="flex items-center justify-between gap-3">
                <span className="hl-eyebrow">YOU</span>
                <Button
                  variant="outline"
                  aria-label={`${t("clearMessage")}: ${turn.question}`}
                  onClick={() => {
                    setHistory((old) => old.filter((_, i) => i !== index));
                    setCitation(null);
                  }}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  {t("clearMessage")}
                </Button>
              </div>
              <p>{turn.question}</p>
            </div>
            <div className="hl-answer">
              <div className="hl-answer-label">
                <ShieldCheck size={17} />
                <strong>
                  {turn.response.abstained
                    ? t("abstained")
                    : turn.response.answer_mode === "generated"
                      ? t("generatedAnswer")
                      : t("fallbackExcerpt")}
                </strong>
              </div>
              <p className="hl-answer-text">{turn.response.answer}</p>
              <div className="hl-model-line">
                {turn.response.reason === "empty_library" ||
                turn.response.generation_performed === false ? (
                  <span>{t("noInference")}</span>
                ) : (
                  <>
                    <span>
                      {t("model")}: {turn.response.model}
                    </span>
                    <span>
                      <Clock size={13} />
                      {t("latency")}:{" "}
                      {(turn.response.latency_ms / 1000).toFixed(2)} s
                    </span>
                  </>
                )}
              </div>
              <h3 className="hl-source-heading">{t("sources")}</h3>
              {turn.response.citations.length ? (
                <div className="hl-citations">
                  {turn.response.citations.map((source, i) => (
                    <article className="hl-citation" key={`${source.id}-${i}`}>
                      <div>
                        <BookOpen size={16} />
                        <h4>
                          [{i + 1}] {source.title}
                        </h4>
                        <span className="hl-tag">
                          {t("page")} {source.page}
                        </span>
                      </div>
                      <blockquote>{source.excerpt}</blockquote>
                      {source.doi && <small>DOI: {source.doi}</small>}
                      <div className="hl-citation-actions">
                        <Button
                          variant="outline"
                          onClick={() => setCitation(source)}
                        >
                          {t("viewSource")}
                        </Button>
                        {safeSourceUrl(source.source_url) && (
                          <a
                            href={safeSourceUrl(source.source_url)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {t("source")} ↗
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="hl-muted">{t("noSources")}</p>
              )}
            </div>
          </article>
        ))}
      </section>
      {ask.isPending && (
        <div className="hl-answer hl-panel-padding" role="status">
          <p>{t("thinking")}</p>
          {streamingText && <p className="hl-answer-text">{streamingText}</p>}
        </div>
      )}
      <form className="hl-chat-form hl-panel" onSubmit={submit}>
        <div className="hl-chat-controls">
          <label>
            {t("scope")}
            <select value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="">{t("allDocuments")}</option>
              {docs.data?.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title}
                </option>
              ))}
            </select>
          </label>
          <span className="hl-tag">Ollama · local</span>
        </div>
        <label className="hl-question-label">
          {t("question")}
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={2000}
            rows={3}
            required
            placeholder="What does the uploaded study report about recharge?"
          />
        </label>
        <div className="hl-chat-submit">
          <span className="hl-muted">{question.length}/2000</span>
          <Button type="submit" disabled={!question.trim() || ask.isPending}>
            <Send size={15} />
            {ask.isPending ? t("thinking") : t("ask")}
          </Button>
        </div>
        {ask.isError && (
          <p className="hl-error" role="alert">
            {ask.error.message}
          </p>
        )}
      </form>
      {citation && (
        <PassageViewer
          documentId={citation.document_id}
          title={citation.title}
          page={citation.page}
          chunkId={citation.id}
          onClose={() => setCitation(null)}
        />
      )}
    </>
  );
}
