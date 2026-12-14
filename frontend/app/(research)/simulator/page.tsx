"use client";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { FlaskConical, Save } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  simulationSchema,
  request,
  type Simulation,
} from "../../../lib/contracts";
import { authHeaders, useResearch } from "../../../components/providers";
import { Button } from "../../../components/ui/button";
import { PageHeading, Stat } from "../../../components/research-shell";
type Inputs = {
  precipitation_mm: number;
  recharge_coefficient: number;
  area_km2: number;
  pumping_m3: number;
  inflow_m3: number;
  other_discharge_m3: number;
  outflow_m3: number;
  years: number;
};
const initial: Inputs = {
  precipitation_mm: 300,
  recharge_coefficient: 0.1,
  area_km2: 1,
  pumping_m3: 50000,
  inflow_m3: 0,
  other_discharge_m3: 0,
  outflow_m3: 0,
  years: 5,
};
export default function Simulator() {
  const { t } = useResearch();
  const [inputs, setInputs] = useState(initial);
  const [comparison, setComparison] = useState<Simulation | null>(null);
  const calculate = useMutation({
    mutationFn: async (value: Inputs) => {
      const run = (factor: number) =>
        request("/api/simulate", simulationSchema, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            ...value,
            recharge_coefficient: Math.min(
              1,
              value.recharge_coefficient * factor,
            ),
          }),
        });
      const result = await run(1);
      const sensitivity = await Promise.all([run(0.8), run(1.2)]);
      return { result, sensitivity };
    },
  });
  const result = calculate.data?.result;
  const fields = [
    ["precipitation_mm", "rainInput", 0, 10000, 1],
    ["recharge_coefficient", "coefficient", 0, 1, 0.01],
    ["area_km2", "area", 0.001, 100000, 0.001],
    ["pumping_m3", "pumping", 0, 1e12, 1000],
    ["inflow_m3", "inflow", 0, 1e12, 1000],
    ["other_discharge_m3", "discharge", 0, 1e12, 1000],
    ["outflow_m3", "outflow", 0, 1e12, 1000],
    ["years", "years", 1, 100, 1],
  ] as const;
  const format = (value: number) =>
    new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(value);
  return (
    <>
      <PageHeading
        eyebrow={t("simulator")}
        title={t("simulatorTitle")}
        description={t("simulatorDescription")}
      />
      <div className="hl-notice">
        <FlaskConical size={21} />
        <strong>{t("equation")}</strong>
        <span className="hl-tag">Educational · modeled</span>
      </div>
      <div className="hl-simulation-layout">
        <section className="hl-panel">
          <form
            className="hl-form"
            onSubmit={(event) => {
              event.preventDefault();
              calculate.mutate(inputs);
            }}
          >
            <div className="hl-form-grid">
              {fields.map(([name, label, min, max, step]) => (
                <label key={name}>
                  {t(label)}
                  <input
                    type="number"
                    name={name}
                    value={inputs[name]}
                    min={min}
                    max={max}
                    step={step}
                    required
                    onChange={(event) =>
                      setInputs((previous) => ({
                        ...previous,
                        [name]:
                          event.target.value === ""
                            ? NaN
                            : Number(event.target.value),
                      }))
                    }
                  />
                </label>
              ))}
            </div>
            <Button type="submit" disabled={calculate.isPending}>
              {calculate.isPending ? t("calculating") : t("calculate")}
            </Button>
            {calculate.isError && (
              <p className="hl-error" role="alert">
                {calculate.error.message}
              </p>
            )}
          </form>
        </section>
        <aside className="hl-note-card">
          <h2>{t("assumptions")}</h2>
          <p>
            Recharge (m³/year) = precipitation (mm/year) × coefficient × area
            (km²) × 1,000.
          </p>
          <p>
            No groundwater level is inferred. No calibration, aquifer geometry,
            storage coefficient or surface–groundwater coupling is represented.
          </p>
          <p>
            All rates remain constant during the simulation. The initial
            reference for cumulative change is zero.
          </p>
        </aside>
      </div>
      {result && (
        <>
          <div className="hl-stats hl-stats-three">
            <Stat
              label={t("recharge")}
              value={format(result.recharge_m3)}
              unit="m³/year"
            />
            <Stat
              label={t("balance")}
              value={format(result.annual_balance_m3)}
              unit="m³/year"
            />
            <Stat
              label={t("cumulative")}
              value={format(result.cumulative.at(-1)?.storage_change_m3 ?? 0)}
              unit="m³"
            />
          </div>
          <section className="hl-panel">
            <div className="hl-panel-title">
              <h2>{t("cumulative")}</h2>
              <Button variant="outline" onClick={() => setComparison(result)}>
                <Save size={15} />
                {t("saveComparison")}
              </Button>
            </div>
            <div className="hl-chart" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={result.cumulative.map((row) => ({
                    ...row,
                    comparison: comparison?.cumulative.find(
                      (c) => c.year === row.year,
                    )?.storage_change_m3,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" />
                  <YAxis width={85} tickFormatter={(n) => format(n)} />
                  <Tooltip
                    formatter={(value) => `${format(Number(value))} m³`}
                  />
                  <Legend />
                  <Line
                    isAnimationActive={false}
                    dataKey="storage_change_m3"
                    name={t("cumulative")}
                    stroke="#168b92"
                    strokeWidth={3}
                    dot={false}
                  />
                  {comparison && (
                    <Line
                    isAnimationActive={false}
                      dataKey="comparison"
                      name={t("compare")}
                      stroke="#c18439"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
            {comparison && (
              <div className="hl-panel-padding">
                <Button variant="ghost" onClick={() => setComparison(null)}>
                  {t("clearComparison")}
                </Button>
              </div>
            )}
          </section>
          <section className="hl-panel">
            <div className="hl-panel-title">
              <div>
                <h2>{t("sensitivity")}</h2>
                <p className="hl-muted">{t("sensitivityHelp")}</p>
              </div>
            </div>
            <div className="hl-stats hl-stats-three hl-panel-padding">
              {[
                calculate.data!.sensitivity[0],
                result,
                calculate.data!.sensitivity[1],
              ].map((scenario, index) => (
                <Stat
                  key={index}
                  label={`${[80, 100, 120][index]}% coefficient`}
                  value={format(scenario.annual_balance_m3)}
                  unit="m³/year"
                />
              ))}
            </div>
            <ul className="hl-assumptions">
              {result.assumptions.map((assumption, index) => (
                <li key={index}>{assumption}</li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
