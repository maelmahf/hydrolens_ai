"use client";
import { useEffect, useState } from "react";
import { authHeaders } from "../components/providers";

type Observation = {
  id: string;
  site: string;
  basin: string;
  sampled_on: string;
  ph: number;
  nitrate_mg_l: number;
  temperature_c: number;
  data_kind: "synthetic";
  provenance: string;
};
type Result = {
  observations: Observation[];
  summary: {
    count: number;
    mean_ph: number | null;
    mean_nitrate_mg_l: number | null;
    mean_temperature_c: number | null;
    limitation: string;
  };
};
const colors = ["#138b83", "#c1803a"];

export default function Dashboard() {
  const [basin, setBasin] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setResult(null);
    const query = new URLSearchParams();
    if (basin) query.set("basin", basin);
    if (start) query.set("start", start);
    if (end) query.set("end", end);
    if (start && end && start > end) {
      setLoading(false);
      setError("Start date must be on or before end date.");
      return () => controller.abort();
    }
    fetch(`/api/observations?${query}`, {
      signal: controller.signal,
      headers: authHeaders(),
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error("Observation service unavailable. Please retry.");
        return response.json() as Promise<Result>;
      })
      .then((data) => {
        setResult(data);
        setLoading(false);
      })
      .catch((cause: Error) => {
        if (cause.name !== "AbortError") {
          setError(cause.message);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [basin, start, end, retry]);
  const display = (n: number | null | undefined, digits = 2) =>
    n == null ? "—" : n.toFixed(digits);
  function download() {
    if (!result) return;
    const header =
      "id,site,basin,sampled_on,ph,nitrate_mg_l,temperature_c,data_kind,provenance";
    const csv = [
      header,
      ...result.observations.map((o) =>
        [
          o.id,
          o.site,
          o.basin,
          o.sampled_on,
          o.ph,
          o.nitrate_mg_l,
          o.temperature_c,
          o.data_kind,
          o.provenance,
        ]
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "hydrolens-synthetic-observations.csv";
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className="sidebar" aria-label="Project information">
        <div className="brand">
          <span className="mark" aria-hidden="true">
            ≋
          </span>
          <span>
            HydroLens<span className="ai"> AI</span>
          </span>
        </div>
        <p className="eyebrow">ENVIRONMENTAL INTELLIGENCE</p>
        <nav aria-label="Dashboard sections">
          <a href="/observatory">
            <span aria-hidden="true">↗</span> Research workspace
          </a>
          <a className="active" href="#main">
            <span aria-hidden="true">▦</span> Observatory
          </a>
          <a href="#observations">
            <span aria-hidden="true">≡</span> Observations
          </a>
          <a href="#method">
            <span aria-hidden="true">◈</span> Data & methodology
          </a>
        </nav>
        <div className="side-note">
          <span className="status-dot" /> LOCAL DEMONSTRATION
          <p>A transparent starting point for water research.</p>
          <small>Version 0.1 · Synthetic fixtures</small>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span>
            Workspace <span className="slash">/</span> Water observatory
          </span>
          <span className="badge">DEMO ENVIRONMENT</span>
        </header>
        <main id="main">
          <div className="heading">
            <div>
              <p className="eyebrow">HYDROLENS / OBSERVATORY</p>
              <h1>Water, in perspective.</h1>
              <p className="subtitle">
                Explore water observations with traceable context.
              </p>
            </div>
            <button
              onClick={download}
              disabled={!result || loading || !result.observations.length}
            >
              ↓ Export CSV
            </button>
          </div>
          <div className="notice">
            <span aria-hidden="true">◈</span>
            <div>
              <strong>Synthetic data. Real transparency.</strong> This workspace
              contains 8 demonstration records, not field measurements. No real
              station locations or water-safety conclusions are provided.
            </div>
          </div>
          <section className="filters" aria-label="Observation filters">
            <label>
              Basin
              <select value={basin} onChange={(e) => setBasin(e.target.value)}>
                <option value="">All demo basins</option>
                <option>Demo basin North</option>
                <option>Demo basin South</option>
              </select>
            </label>
            <label>
              From
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              Through
              <input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
            <button
              className="plain"
              onClick={() => {
                setBasin("");
                setStart("");
                setEnd("");
              }}
            >
              Reset filters
            </button>
          </section>
          {loading && <p role="status">Loading observations…</p>}
          {error && (
            <div role="alert" className="error">
              {error}{" "}
              <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
            </div>
          )}
          {result && (
            <>
              <section className="metrics" aria-label="Filtered summary">
                {[
                  [
                    "Observations",
                    String(result.summary.count),
                    "records in current selection",
                  ],
                  [
                    "Mean pH",
                    display(result.summary.mean_ph),
                    "pH · arithmetic mean",
                  ],
                  [
                    "Mean nitrate",
                    display(result.summary.mean_nitrate_mg_l),
                    "mg/L · as supplied in fixture",
                  ],
                  [
                    "Mean temperature",
                    display(result.summary.mean_temperature_c, 1),
                    "°C · water temperature",
                  ],
                ].map(([title, value, note]) => (
                  <article className="metric" key={title}>
                    <h2>{title}</h2>
                    <div className="metric-value">{value}</div>
                    <p>{note}</p>
                    <span className="mini-label">SYNTHETIC</span>
                  </article>
                ))}
              </section>
              {result.observations.length ? (
                <section
                  className="panel chart-panel"
                  aria-labelledby="trend-title"
                >
                  <div className="panel-heading">
                    <div>
                      <p className="eyebrow">TEMPORAL PATTERN</p>
                      <h2 id="trend-title">Nitrate across demo reaches</h2>
                    </div>
                    <span className="chart-unit">mg/L</span>
                  </div>
                  <svg
                    viewBox="0 0 780 220"
                    role="img"
                    aria-labelledby="chart-title chart-description"
                  >
                    <title id="chart-title">
                      Synthetic nitrate concentrations over time
                    </title>
                    <desc id="chart-description">
                      Nitrate in milligrams per litre. Full values are available
                      in the observations table below. Lines join synthetic
                      samples and do not imply measured trends.
                    </desc>
                    {[0, 5, 10].map((t) => (
                      <g key={t}>
                        <line
                          x1="45"
                          x2="750"
                          y1={175 - t * 14}
                          y2={175 - t * 14}
                          stroke="#e4eae9"
                        />
                        <text x="12" y={180 - t * 14}>
                          {t}
                        </text>
                      </g>
                    ))}
                    {["Demo reach A", "Demo reach B"].map((site, index) => {
                      const rows = result.observations.filter(
                        (o) => o.site === site,
                      );
                      const x = (o: Observation) =>
                        75 + (Number(o.sampled_on.slice(-2)) - 1) * 29;
                      return (
                        <g key={site}>
                          <polyline
                            fill="none"
                            stroke={colors[index]}
                            strokeWidth="3"
                            points={rows
                              .map(
                                (o) => `${x(o)},${175 - o.nitrate_mg_l * 14}`,
                              )
                              .join(" ")}
                          />
                          {rows.map((o) => (
                            <circle
                              key={o.id}
                              cx={x(o)}
                              cy={175 - o.nitrate_mg_l * 14}
                              r="4.5"
                              fill={colors[index]}
                            >
                              <title>
                                {site}: {o.nitrate_mg_l} mg/L on {o.sampled_on}
                              </title>
                            </circle>
                          ))}
                        </g>
                      );
                    })}
                    {[1, 8, 15, 22].map((d) => (
                      <text
                        key={d}
                        x={75 + (d - 1) * 29}
                        y="210"
                        textAnchor="middle"
                      >
                        Nov {d}
                      </text>
                    ))}
                  </svg>
                  <div className="legend">
                    <span>
                      <i style={{ background: colors[0] }} />
                      Demo reach A
                    </span>
                    <span>
                      <i style={{ background: colors[1] }} />
                      Demo reach B
                    </span>
                    <small>
                      2026 · Synthetic samples, connected for orientation
                    </small>
                  </div>
                </section>
              ) : (
                <div className="panel empty" role="status">
                  <h2>No observations match these filters</h2>
                  <p>Try another date range or reset the selection.</p>
                </div>
              )}
              <section id="observations" className="panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">SOURCE RECORDS</p>
                    <h2>Observations</h2>
                  </div>
                  <span className="muted">{result.summary.count} records</span>
                </div>
                <div
                  className="table-scroll"
                  tabIndex={0}
                  role="region"
                  aria-label="Scrollable observations"
                >
                  <table>
                    <caption className="sr-only">
                      Synthetic water observations. All records come from
                      deterministic demonstration fixture version 1.
                    </caption>
                    <thead>
                      <tr>
                        {[
                          "Site / basin",
                          "Sample date",
                          "pH",
                          "Nitrate (mg/L)",
                          "Water (°C)",
                          "Data kind",
                        ].map((t) => (
                          <th key={t} scope="col">
                            {t}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.observations.map((o) => (
                        <tr key={o.id}>
                          <th scope="row">
                            {o.site}
                            <span className="subcell">{o.basin}</span>
                          </th>
                          <td>{o.sampled_on}</td>
                          <td>{o.ph.toFixed(1)}</td>
                          <td>{o.nitrate_mg_l.toFixed(1)}</td>
                          <td>{o.temperature_c.toFixed(1)}</td>
                          <td>
                            <span className="pill">Synthetic</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
          <section className="method" id="method">
            <h2>Know what the data can tell you.</h2>
            <p>
              Source: HydroLens deterministic demonstration fixture v1, authored
              for software validation. Dates and values are invented; no
              publication or field campaign is implied. Aggregates are
              arithmetic means of the filtered records. Mean pH is descriptive
              and does not represent mixed-water acidity.
            </p>
            <p>
              No geographic coordinates, regulatory classifications, AI answers
              or scientific forecasts are implemented in this initial slice.
            </p>
          </section>
          <footer>
            HydroLens AI <span>Evidence before inference.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
