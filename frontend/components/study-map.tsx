"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as MapType } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useResearch } from "./providers";
export function StudyMap({
  longitude,
  latitude,
}: {
  longitude: number;
  latitude: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapType | null>(null);
  const [failure, setFailure] = useState(false);
  const [basemap, setBasemap] = useState(true);
  const basemapVisible = useRef(true);
  const { t } = useResearch();
  useEffect(() => {
    let disposed = false;
    setFailure(false);
    container.current?.removeAttribute("data-map-ready");
    import("maplibre-gl")
      .then(
        ({
          Map,
          Marker,
          NavigationControl,
          ScaleControl,
          Popup,
          setWorkerUrl,
          setWorkerCount,
        }) => {
          if (disposed || !container.current) return;
          try {
            setWorkerUrl("/maplibre-worker.mjs");
            setWorkerCount(1);
            const instance = new Map({
              container: container.current,
              style: {
                version: 8,
                sources: {
                  osm: {
                    type: "raster",
                    tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
                    tileSize: 256,
                    attribution:
                      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
                  },
                },
                layers: [
                  {
                    id: "background",
                    type: "background",
                    paint: { "background-color": "#e0e9e5" },
                  },
                  {
                    id: "basemap",
                    type: "raster",
                    source: "osm",
                    layout: {
                      visibility: basemapVisible.current ? "visible" : "none",
                    },
                  },
                ],
              },
              center: [longitude, latitude],
              zoom: 8.5,
              cooperativeGestures: true,
            });
            map.current = instance;
            instance.addControl(new NavigationControl(), "top-right");
            instance.addControl(new ScaleControl());
            new Marker({ color: "#087d83" })
              .setLngLat([longitude, latitude])
              .setPopup(
                new Popup().setText(
                  `Dataset query point (${latitude}, ${longitude}); not a monitoring station.`,
                ),
              )
              .addTo(instance);
            instance.on("error", () => setFailure(true));
            instance.on("idle", () =>
              container.current?.setAttribute("data-map-ready", "true"),
            );
            instance.on("load", () => {
              if (disposed) return;
              instance.addSource("query-point", {
                type: "geojson",
                data: {
                  type: "Feature",
                  properties: { kind: "climate_query_point" },
                  geometry: {
                    type: "Point",
                    coordinates: [longitude, latitude],
                  },
                },
              });
            });
          } catch {
            setFailure(true);
          }
        },
      )
      .catch(() => setFailure(true));
    return () => {
      disposed = true;
      map.current?.remove();
      map.current = null;
    };
  }, [longitude, latitude]);
  useEffect(() => {
    basemapVisible.current = basemap;
    const instance = map.current;
    if (instance?.getLayer("basemap"))
      instance.setLayoutProperty(
        "basemap",
        "visibility",
        basemap ? "visible" : "none",
      );
  }, [basemap]);
  return (
    <div>
      <div
        ref={container}
        className="hl-map"
        role="region"
        aria-label={t("mapTitle")}
      />
      <div className="hl-map-caption">
        <label>
          <input
            type="checkbox"
            checked={basemap}
            onChange={(e) => setBasemap(e.target.checked)}
          />
          {t("mapLayer")}
        </label>
        <span dir="ltr">
          {Math.abs(latitude).toFixed(4)}° {latitude < 0 ? "S" : "N"},{" "}
          {Math.abs(longitude).toFixed(4)}° {longitude < 0 ? "W" : "E"} · WGS84
        </span>
      </div>
      {failure && (
        <p className="hl-map-warning" role="status">
          {t("mapError")}
        </p>
      )}
      <p className="hl-caption">{t("mapHelp")}</p>
    </div>
  );
}
