"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Download, MapPin, CloudRain } from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  environmentSchema,
  request,
  downloadText,
  safeSourceUrl,
} from "../../../lib/contracts";
import { useResearch } from "../../../components/providers";
import { Button } from "../../../components/ui/button";
import {
  PageHeading,
  Loading,
  ErrorState,
  Stat,
} from "../../../components/research-shell";
import { CsvImporter } from "../../../components/csv-importer";
import { StudyMap } from "../../../components/study-map";
export default function Observatory() {
  const { t } = useResearch();
  const client = useQueryClient();
  const [datasetId, setDatasetId] = useState("");
  const [importedTitle, setImportedTitle] = useState("");
  const [importedId, setImportedId] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const data = useQuery({
    queryKey: ["environment", datasetId],
    queryFn: () =>
      request(
        `/api/environment${datasetId ? `?dataset_id=${encodeURIComponent(datasetId)}` : ""}`,
        environmentSchema,
      ),
  });
  const rows = useMemo(
    () =>
      data.data?.records.filter(
        (r) => (!start || r.date >= start) && (!end || r.date <= end),
      ) ?? [],
    [data.data, start, end],
  );
  const rain = rows
    .map((r) => r.precipitation_mm)
    .filter((n): n is number => n !== null);
  const temp = rows
    .map((r) => r.temperature_c)
    .filter((n): n is number => n !== null);
  const invalid = !!(start && end && start > end);
  function exportCsv() {
    downloadText(
      "hydrolens-environment.csv",
      [
        "date,precipitation_mm,temperature_c,data_kind,source",
        ...rows.map(
          (r) =>
            `${r.date},${r.precipitation_mm ?? ""},${r.temperature_c ?? ""},${data.data?.provenance.data_kind},"${(data.data?.provenance.url ?? "").replaceAll('"', '""')}"`,
        ),
      ].join("\n"),
      "text/csv",
    );
  }
  function geojson() {
    if (!data.data) return;
    const p = data.data.provenance;
    downloadText(
      "hydrolens-climate-query-point.geojson",
      JSON.stringify(
        {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              geometry: {
                type: "Point",
                coordinates: [p.longitude, p.latitude],
              },
              properties: {
                title: p.title,
                kind: "climate_query_point_not_monitoring_station",
                data_kind: p.data_kind,
                source: p.url,
              },
            },
          ],
        },
        null,
        2,
      ),
      "application/geo+json",
    );
  }
  return (
    <>
      <PageHeading
        eyebrow={t("observatory")}
        title={t("environmentTitle")}
        description={t("environmentDescription")}
        action={
          <Button onClick={exportCsv} disabled={!rows.length || invalid}>
            <Download size={16} />
            {t("exportCsv")}
          </Button>
        }
      />
      <CsvImporter
        onImported={(id, payload) => {
          client.setQueryData(["environment", id], payload);
          setDatasetId(id);
          setImportedId(id);
          setImportedTitle(payload.provenance.title);
          setStart("");
          setEnd("");
        }}
      />
      {importedTitle && (
        <label className="hl-dataset-select">
          Dataset
          <select
            value={datasetId}
            onChange={(e) => {
              setDatasetId(e.target.value);
              setStart("");
              setEnd("");
            }}
          >
            <option value="">NASA POWER verified cache</option>
            <option value={importedId}>{importedTitle}</option>
          </select>
        </label>
      )}
      {data.isPending ? (
        <Loading />
      ) : data.isError ? (
        <ErrorState error={data.error} retry={() => data.refetch()} />
      ) : (
        <>
          <div className="hl-notice">
            <CloudRain size={20} />
            <div>
              <strong>{data.data.provenance.title}</strong>
              <p>
                {data.data.provenance.data_kind} · {t("mapHelp")}
              </p>
            </div>
            <span className="hl-tag">{data.data.provenance.data_kind}</span>
          </div>
          <section className="hl-filter-bar" aria-label="Climate filters">
            <label>
              {t("from")}
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              {t("through")}
              <input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
            <Button
              variant="ghost"
              onClick={() => {
                setStart("");
                setEnd("");
              }}
            >
              {t("reset")}
            </Button>
          </section>
          {invalid ? (
            <div className="hl-error" role="alert">
              Start date must be on or before end date.
            </div>
          ) : (
            <>
              <div className="hl-stats">
                <Stat
                  label={t("records")}
                  value={String(rows.length)}
                  note={data.data.provenance.data_kind}
                />
                <Stat
                  label={t("totalRain")}
                  value={
                    rain.length
                      ? rain.reduce((a, b) => a + b, 0).toFixed(1)
                      : "—"
                  }
                  unit="mm"
                  note={`${rain.length}/${rows.length} ${t("available")}`}
                />
                <Stat
                  label={t("meanTemp")}
                  value={
                    temp.length
                      ? (temp.reduce((a, b) => a + b, 0) / temp.length).toFixed(
                          1,
                        )
                      : "—"
                  }
                  unit="°C"
                  note={`${temp.length}/${rows.length} ${t("available")}`}
                />
                <Stat
                  label={t("coverage")}
                  value={rows.length ? `${rows[0].date.slice(0, 7)}` : "—"}
                  note={
                    rows.length
                      ? `${rows[0].date} → ${rows.at(-1)?.date}`
                      : t("noData")
                  }
                />
              </div>
              <div className="hl-content-grid">
                <section className="hl-panel">
                  <div className="hl-panel-title">
                    <div>
                      <p className="hl-eyebrow">AL-HAOUZ–MEJJATE</p>
                      <h2>
                        <MapPin size={17} />
                        {t("mapTitle")}
                      </h2>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={geojson}
                      aria-label={t("geojson")}
                    >
                      <Download size={16} />
                      <span>GeoJSON</span>
                    </Button>
                  </div>
                  <StudyMap
                    latitude={data.data.provenance.latitude}
                    longitude={data.data.provenance.longitude}
                  />
                </section>
                <section className="hl-panel">
                  <div className="hl-panel-title">
                    <div>
                      <p className="hl-eyebrow">
                        {data.data.provenance.data_kind}
                      </p>
                      <h2>
                        {t("precipitation")} / {t("temperature")}
                      </h2>
                    </div>
                  </div>
                  {rows.length ? (
                    <div className="hl-chart" dir="ltr">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart
                          data={rows}
                          margin={{ top: 15, right: 15, bottom: 15, left: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="var(--hl-line)"
                          />
                          <XAxis
                            dataKey="date"
                            tickFormatter={(date) => date.slice(5)}
                            minTickGap={25}
                          />
                          <YAxis yAxisId="rain" unit=" mm" width={60} />
                          <YAxis
                            yAxisId="temperature"
                            orientation="right"
                            unit=" °C"
                            width={55}
                          />
                          <Tooltip />
                          <Legend />
                          <Bar
                    isAnimationActive={false}
                            yAxisId="rain"
                            name={`${t("precipitation")} (mm)`}
                            dataKey="precipitation_mm"
                            fill="#1a9498"
                            radius={[3, 3, 0, 0]}
                          />
                          <Line
                    isAnimationActive={false}
                            yAxisId="temperature"
                            name={`${t("temperature")} (°C)`}
                            dataKey="temperature_c"
                            stroke="#c18439"
                            dot={false}
                            strokeWidth={2}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="hl-state">{t("noData")}</p>
                  )}
                  <p className="hl-caption">
                    {data.data.provenance.data_kind} · Not groundwater depth or
                    storage anomalies.
                  </p>
                </section>
              </div>
              <section className="hl-panel">
                <div className="hl-panel-title">
                  <h2>{t("dataTable")}</h2>
                  <span className="hl-tag">
                    {rows.length} {t("records")}
                  </span>
                </div>
                <div
                  className="hl-table-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label={t("dataTable")}
                >
                  <table>
                    <thead>
                      <tr>
                        <th>{t("date")}</th>
                        <th>{t("precipitation")} (mm)</th>
                        <th>{t("temperature")} (°C)</th>
                        <th>{t("quality")}</th>
                        <th>Data kind</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.date}>
                          <th scope="row">{r.date}</th>
                          <td>{r.precipitation_mm?.toFixed(2) ?? "—"}</td>
                          <td>{r.temperature_c?.toFixed(2) ?? "—"}</td>
                          <td>
                            {r.precipitation_mm === null ||
                            r.temperature_c === null
                              ? t("missing")
                              : t("available")}
                          </td>
                          <td>{data.data.provenance.data_kind}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
          <section className="hl-provenance">
            <h2>{t("source")}</h2>
            <p>
              <a
                href={safeSourceUrl(data.data.provenance.url)}
                target="_blank"
                rel="noreferrer"
              >
                {data.data.provenance.title} ↗
              </a>
            </p>
            <p>{data.data.provenance.license}</p>
            {data.data.provenance.retrieved_at && (
              <p>Retrieved: {data.data.provenance.retrieved_at}</p>
            )}
            <p>{t("mapHelp")}</p>
          </section>
        </>
      )}
    </>
  );
}
