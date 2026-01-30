"use client";

import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import type { Coordinates } from "@/lib/geo";

type TaxiLocation = {
  id: string;
  callsign: string;
  driverName: string;
  carModel: string;
  plateNumber: string;
  coords: Coordinates;
  distanceKm: number | null;
  etaMinutes: number | null;
};

type TaxiMapProps = {
  userLocation: Coordinates | null;
  taxis: TaxiLocation[];
  defaultCenter: Coordinates;
  highlightedTaxiId: string | null;
  focusPosition: Coordinates | null;
};

function Recenter({ position }: { position: Coordinates | null }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView([position.lat, position.lng], 15, {
        animate: true,
      });
    }
  }, [map, position]);

  return null;
}

export function TaxiMap({
  userLocation,
  taxis,
  defaultCenter,
  highlightedTaxiId,
  focusPosition,
}: TaxiMapProps) {
  const center: LatLngExpression = [
    userLocation?.lat ?? defaultCenter.lat,
    userLocation?.lng ?? defaultCenter.lng,
  ];

  return (
    <MapContainer
      center={center}
      zoom={14}
      scrollWheelZoom
      className="h-full w-full rounded-xl border border-slate-200 shadow-inner"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <Recenter position={focusPosition ?? userLocation} />

      {userLocation && (
        <CircleMarker
          center={[userLocation.lat, userLocation.lng]}
          radius={12}
          color="#0ea5e9"
          fillColor="#38bdf8"
          fillOpacity={0.7}
        >
          <Popup>Вы здесь</Popup>
        </CircleMarker>
      )}

      {taxis.map((taxi) => (
        <CircleMarker
          key={taxi.id}
          center={[taxi.coords.lat, taxi.coords.lng]}
          radius={10}
          color={
            taxi.id === highlightedTaxiId ? "#f97316" : "#f59e0b"
          }
          fillColor={
            taxi.id === highlightedTaxiId ? "#fb923c" : "#fbbf24"
          }
          fillOpacity={0.9}
        >
          <Popup>
            <div className="space-y-1 text-sm">
              <div className="font-semibold">{taxi.callsign}</div>
              <div>{taxi.carModel}</div>
              <div>Водитель: {taxi.driverName}</div>
              <div>Номер: {taxi.plateNumber}</div>
              {taxi.distanceKm !== null && (
                <div>
                  Дистанция: {(taxi.distanceKm * 1000).toFixed(0)} м
                </div>
              )}
              {taxi.etaMinutes !== null && (
                <div>Прибудет через ~{taxi.etaMinutes} мин</div>
              )}
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
