"use client";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { FileUp } from "lucide-react";
import { environmentSchema, request, type Environment } from "../lib/contracts";
import { useResearch } from "./providers";
import { Button } from "./ui/button";
const importedSchema = environmentSchema.extend({
  dataset_id: environmentSchema.shape.provenance.shape.title,
});
export function CsvImporter({
  onImported,
}: {
  onImported: (id: string, data: Environment) => void;
}) {
  const { t } = useResearch();
  const [localError, setLocalError] = useState("");
  const upload = useMutation({
    mutationFn: (body: FormData) =>
      request("/api/environment/import", importedSchema, {
        method: "POST",
        body,
      }),
    onSuccess: (data) => onImported(data.dataset_id, data),
  });
  return (
    <details className="hl-csv-import">
      <summary>
        <FileUp size={15} />
        {t("csvImport")}
      </summary>
      <form
        className="hl-form"
        onSubmit={(event) => {
          event.preventDefault();
          setLocalError("");
          const body = new FormData(event.currentTarget);
          const file = body.get("file");
          if (
            !(file instanceof File) ||
            !file.size ||
            file.size > 1024 * 1024
          ) {
            setLocalError("Select a nonempty CSV of at most 1 MiB.");
            return;
          }
          upload.mutate(body);
        }}
      >
        <p className="hl-muted">{t("csvHelp")}</p>
        <div className="hl-form-grid">
          <label>
            CSV ≤ 1 MiB
            <input type="file" name="file" accept=".csv,text/csv" required />
          </label>
          <label>
            {t("title")}
            <input name="title" maxLength={200} required />
          </label>
          <label>
            Data kind
            <select name="data_kind" defaultValue="synthetic">
              <option value="synthetic">Synthetic</option>
              <option value="observed">
                Observed · user claim, unverified
              </option>
              <option value="estimated">Estimated</option>
              <option value="modeled">Modeled</option>
            </select>
          </label>
          <label>
            Latitude (WGS84)
            <input
              type="number"
              name="latitude"
              min={-90}
              max={90}
              step="any"
              defaultValue={31.63}
              required
            />
          </label>
          <label>
            Longitude (WGS84)
            <input
              type="number"
              name="longitude"
              min={-180}
              max={180}
              step="any"
              defaultValue={-7.98}
              required
            />
          </label>
        </div>
        <Button type="submit" disabled={upload.isPending}>
          {upload.isPending ? t("uploading") : t("csvImport")}
        </Button>
        {(localError || upload.isError) && (
          <p role="alert" className="hl-error">
            {localError || upload.error?.message}
          </p>
        )}
        {upload.isSuccess && (
          <p role="status" className="hl-success">
            Imported {upload.data.records.length} records. Source metadata
            remains user-supplied and unverified.
          </p>
        )}
      </form>
    </details>
  );
}
