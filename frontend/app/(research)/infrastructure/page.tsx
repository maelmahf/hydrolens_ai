"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Server, RefreshCw, KeyRound } from "lucide-react";
import { infrastructureSchema, request } from "../../../lib/contracts";
import { useResearch } from "../../../components/providers";
import { Button } from "../../../components/ui/button";
import {
  PageHeading,
  Stat,
  Loading,
  ErrorState,
} from "../../../components/research-shell";
export default function Infrastructure() {
  const { t } = useResearch();
  const client = useQueryClient();
  const [token, setToken] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(
    () => setToken(sessionStorage.getItem("hydrolens-api-token") ?? ""),
    [],
  );
  const status = useQuery({
    queryKey: ["infrastructure"],
    queryFn: () => request("/api/infrastructure", infrastructureSchema),
  });
  return (
    <>
      <PageHeading
        eyebrow={t("infrastructure")}
        title={t("infraTitle")}
        description={t("infraDescription")}
        action={
          <Button
            variant="outline"
            onClick={() => status.refetch()}
            disabled={status.isFetching}
          >
            <RefreshCw size={16} />
            {t("refresh")}
          </Button>
        }
      />
      <section className="hl-panel">
        <form
          className="hl-token-form"
          onSubmit={(event) => {
            event.preventDefault();
            sessionStorage.setItem("hydrolens-api-token", token);
            client.invalidateQueries();
            setSaved(true);
          }}
        >
          <KeyRound size={18} />
          <label>
            {t("localToken")}
            <input
              type="password"
              value={token}
              onChange={(event) => {
                setToken(event.target.value);
                setSaved(false);
              }}
              autoComplete="off"
            />
          </label>
          <Button type="submit" variant="outline">
            {t("saveToken")}
          </Button>
          <p className="hl-muted">
            {t("tokenHint")}
            {saved && " ✓"}
          </p>
        </form>
      </section>
      {status.isPending ? (
        <Loading />
      ) : status.isError ? (
        <ErrorState error={status.error} retry={() => status.refetch()} />
      ) : (
        <>
          <div className="hl-stats hl-stats-three">
            <Stat
              label={t("ollama")}
              value={status.data.ollama_available ? t("online") : t("offline")}
              note="Live service probe"
            />
            <Stat
              label={t("model")}
              value={status.data.model}
              note="Configured inference model"
            />
            <Stat
              label={t("embedding")}
              value={status.data.embedding_model}
              note="Configured local embeddings"
            />
          </div>
          <div className="hl-content-grid">
            <section className="hl-panel">
              <div className="hl-panel-title">
                <h2>
                  <Server size={17} />
                  {t("hardware")}
                </h2>
              </div>
              <dl className="hl-definition-list">
                {Object.entries(status.data.hardware).map(([key, value]) => (
                  <div key={key}>
                    <dt>{key.replaceAll("_", " ")}</dt>
                    <dd>
                      {typeof value === "number" && key.includes("bytes")
                        ? `${(value / 1024 ** 3).toFixed(2)} GiB`
                        : String(value)}
                    </dd>
                  </div>
                ))}
                <div>
                  <dt>{t("database")}</dt>
                  <dd>
                    {typeof status.data.database === "string"
                      ? status.data.database
                      : JSON.stringify(status.data.database)}
                  </dd>
                </div>
              </dl>
            </section>
            <section className="hl-panel">
              <div className="hl-panel-title">
                <h2>{t("models")}</h2>
                <span className="hl-tag">{status.data.models.length}</span>
              </div>
              {status.data.models.length ? (
                <div className="hl-models">
                  {status.data.models.map((model, index) => {
                    const item =
                      model && typeof model === "object"
                        ? (model as Record<string, unknown>)
                        : { name: String(model) };
                    return (
                      <article key={index}>
                        <h3>{String(item.name ?? item.model ?? "Unnamed")}</h3>
                        {typeof item.size === "number" && (
                          <p>
                            {(item.size / 1024 ** 3).toFixed(2)} GiB on disk
                          </p>
                        )}
                        {Boolean(item.details) && (
                          <pre>{JSON.stringify(item.details, null, 2)}</pre>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="hl-state">{t("noModels")}</p>
              )}
            </section>
          </div>
          <div className="hl-notice">
            <Server size={22} />
            <p>{t("infraHelp")}</p>
          </div>
        </>
      )}
    </>
  );
}
