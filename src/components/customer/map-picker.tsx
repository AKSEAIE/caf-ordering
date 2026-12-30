"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

export type LatLng = { lat: number; lng: number };

const DUBAI: LatLng = { lat: 25.2048, lng: 55.2708 };

// A CSS pin, so no marker image assets are needed.
const PIN = L.divIcon({
  className: "",
  html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#b0171f;border:3px solid #fff;outline:1px solid #1d1b1a;transform:rotate(-45deg)"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 22],
});

function TapToPlace({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function FlyTo({ target }: { target: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target, Math.max(map.getZoom(), 17));
  }, [map, target]);
  return null;
}

export default function MapPicker({
  value,
  onChange,
  flyTarget,
}: {
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  flyTarget: LatLng | null;
}) {
  return (
    <MapContainer
      center={value ?? DUBAI}
      zoom={value ? 17 : 12}
      className="h-52 w-full rounded border border-line-strong"
      attributionControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <TapToPlace onPick={onChange} />
      <FlyTo target={flyTarget} />
      {value && (
        <Marker
          position={value}
          icon={PIN}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const p = (e.target as L.Marker).getLatLng();
              onChange({ lat: p.lat, lng: p.lng });
            },
          }}
        />
      )}
    </MapContainer>
  );
}
