"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from "react-leaflet";

type P = [number, number];

function Follow({ pos }: { pos: P }) {
  const map = useMap();
  useEffect(() => {
    map.panTo(pos, { animate: true, duration: 0.8 });
  }, [pos, map]);
  return null;
}

function Fit({ route }: { route: P[] }) {
  const map = useMap();
  useEffect(() => {
    if (route.length > 1) map.fitBounds(route, { padding: [20, 20] });
  }, [route, map]);
  return null;
}

/** `pos` = live mode (follows the runner); without it the map fits the whole route. Needs at least one point. */
export default function RunMap({ route, pos, dark, interactive = true, zoom = 16 }: { route: P[]; pos?: P; dark: boolean; interactive?: boolean; zoom?: number }) {
  const center = pos ?? route[Math.floor(route.length / 2)];
  return (
    <MapContainer center={center} zoom={zoom} zoomControl={false} scrollWheelZoom={interactive} dragging={interactive} attributionControl className="h-full w-full">
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" className={dark ? "map-dark" : ""} />
      {route.length > 1 && <Polyline positions={route} pathOptions={{ color: "#e5142a", weight: 5, lineCap: "round", lineJoin: "round" }} />}
      <CircleMarker center={route[0]} radius={6} pathOptions={{ color: "#fff", fillColor: "#111", fillOpacity: 1, weight: 3 }} />
      {pos ? (
        <>
          <CircleMarker center={pos} radius={16} pathOptions={{ color: "#e5142a", weight: 0, fillOpacity: 0.25 }} className="animate-pulse" />
          <CircleMarker center={pos} radius={8} pathOptions={{ color: "#fff", fillColor: "#e5142a", fillOpacity: 1, weight: 3 }} />
          <Follow pos={pos} />
        </>
      ) : (
        <Fit route={route} />
      )}
    </MapContainer>
  );
}
