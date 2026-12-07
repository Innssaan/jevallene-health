"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from "react-leaflet";

function Follow({ pos }: { pos?: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (pos) map.panTo(pos, { animate: true, duration: 0.8 });
  }, [pos, map]);
  return null;
}

export default function RunMap({
  route,
  done,
  pos,
  dark,
  interactive = true,
  zoom = 15,
}: {
  route: [number, number][];
  done?: [number, number][];
  pos?: [number, number];
  dark: boolean;
  interactive?: boolean;
  zoom?: number;
}) {
  const center = pos ?? route[Math.floor(route.length / 2)];
  return (
    <MapContainer
      center={[(route[0][0] + route[6][0]) / 2, (route[0][1] + route[10][1]) / 2]}
      zoom={zoom}
      zoomControl={false}
      scrollWheelZoom={interactive}
      dragging={interactive}
      attributionControl
      className="h-full w-full"
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap"
        className={dark ? "map-dark" : ""}
      />
      <Polyline positions={route} pathOptions={{ color: dark ? "#555" : "#bbb", weight: 5, dashArray: done ? "6 8" : undefined }} />
      <Polyline positions={done ?? route} pathOptions={{ color: "#e5142a", weight: 6, lineCap: "round", lineJoin: "round" }} />
      <CircleMarker center={route[0]} radius={7} pathOptions={{ color: "#fff", fillColor: "#111", fillOpacity: 1, weight: 3 }} />
      {pos && (
        <>
          <CircleMarker center={pos} radius={16} pathOptions={{ color: "#e5142a", weight: 0, fillOpacity: 0.25 }} className="animate-pulse" />
          <CircleMarker center={pos} radius={8} pathOptions={{ color: "#fff", fillColor: "#e5142a", fillOpacity: 1, weight: 3 }} />
        </>
      )}
      {pos && <Follow pos={center} />}
    </MapContainer>
  );
}
