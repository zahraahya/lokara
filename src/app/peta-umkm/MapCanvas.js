
"use client";

import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

const markerIcon = L.icon({
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function getGoogleMapsUrl(business) {
  const location = String(business?.location || "").trim();
  const name = String(business?.name || "UMKM").trim();

  // Gunakan lokasi dan nama usaha agar pencarian lebih spesifik.
  const query = [name, location, "Indonesia"]
    .filter(Boolean)
    .join(", ");

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    query
  )}`;
}

function MapController({ businesses, selected }) {
  const map = useMap();

  useEffect(() => {
    if (selected) {
      map.flyTo(
        [selected.lat, selected.lng],
        16,
        { duration: 0.8 }
      );
      return;
    }

    if (businesses.length === 1) {
      map.setView(
        [businesses[0].lat, businesses[0].lng],
        14
      );
      return;
    }

    if (businesses.length > 1) {
      const bounds = L.latLngBounds(
        businesses.map((item) => [item.lat, item.lng])
      );

      map.fitBounds(bounds, {
        padding: [35, 35],
        maxZoom: 14,
      });
    }
  }, [map, businesses, selected]);

  return null;
}

export default function MapCanvas({
  businesses = [],
  selected,
  onSelect,
}) {
  return (
    <MapContainer
      center={[-7.05, 110.39]}
      zoom={12}
      scrollWheelZoom={true}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapController
        businesses={businesses}
        selected={selected}
      />

      {businesses.map((business) => (
        <Marker
          key={business.key}
          position={[business.lat, business.lng]}
          icon={markerIcon}
          eventHandlers={{
            click: () => {
              if (onSelect) onSelect(business);
            },
          }}
        >
          <Popup>
            <div className="min-w-[190px]">
              <p className="font-bold text-slate-900">
                {business.name}
              </p>

              <p className="mt-1 text-xs text-blue-700">
                {business.category || "UMKM"}
              </p>

              <p className="mt-2 text-xs leading-5 text-slate-600">
                {business.location || "Alamat belum tersedia"}
              </p>

              <a
                href={getGoogleMapsUrl(business)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-center justify-center rounded-lg bg-blue-800 px-3 py-2 text-xs font-bold text-white no-underline"
              >
                Buka Google Maps ↗
              </a>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
