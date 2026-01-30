"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { taxiFleet } from "@/data/taxis";
import type { Taxi } from "@/data/taxis";
import type { Coordinates } from "@/lib/geo";
import { formatDistance, haversineDistanceKm } from "@/lib/geo";
import { TaxiList } from "@/components/TaxiList";

const TaxiMap = dynamic(
  () => import("@/components/TaxiMap").then((mod) => mod.TaxiMap),
  {
    ssr: false,
  },
);

const fallbackCenter: Coordinates = { lat: 55.7558, lng: 37.6173 };
const DEFAULT_SPEED_KMH = 32;

type TaxiWithDynamic = Taxi & {
  distanceKm: number | null;
  etaMinutes: number | null;
};

export default function Home() {
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [geoError, setGeoError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return "geolocation" in navigator
      ? null
      : "Геолокация не поддерживается в вашем браузере";
  });
  const [isTracking, setIsTracking] = useState(false);
  const [focusedTaxiId, setFocusedTaxiId] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const [taxis, setTaxis] = useState<Taxi[]>(() => taxiFleet);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTaxis((prev) =>
        prev.map((taxi) => {
          const driftLat = (Math.random() - 0.5) * 0.0006;
          const driftLng = (Math.random() - 0.5) * 0.0006;
          return {
            ...taxi,
            coords: {
              lat: taxi.coords.lat + driftLat,
              lng: taxi.coords.lng + driftLng,
            },
          };
        }),
      );
    }, 13000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGeoError(null);
      },
      () => {
        setGeoError(
          "Не удалось получить текущую позицию. Разрешите доступ к геолокации.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 },
    );
  }, []);

  useEffect(
    () => () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    },
    [],
  );

  const taxisWithMetrics: TaxiWithDynamic[] = useMemo(() => {
    return taxis.map((taxi) => {
      const distanceKm = userLocation
        ? haversineDistanceKm(userLocation, taxi.coords)
        : null;

      const etaMinutes =
        distanceKm !== null
          ? Math.max(
              1,
              Math.round(
                (distanceKm / Math.max(DEFAULT_SPEED_KMH, 5)) * 60,
              ),
            )
          : null;

      return { ...taxi, distanceKm, etaMinutes };
    });
  }, [taxis, userLocation]);

  const sortedTaxis = useMemo(() => {
    return [...taxisWithMetrics].sort((a, b) => {
      if (a.distanceKm === null && b.distanceKm === null) return 0;
      if (a.distanceKm === null) return 1;
      if (b.distanceKm === null) return -1;
      return a.distanceKm - b.distanceKm;
    });
  }, [taxisWithMetrics]);

  const nearestTaxiId = sortedTaxis[0]?.id ?? null;
  const effectiveHighlightId = focusedTaxiId ?? nearestTaxiId;

  const focusPosition: Coordinates | null = useMemo(() => {
    if (focusedTaxiId) {
      const taxi = sortedTaxis.find((item) => item.id === focusedTaxiId);
      return taxi?.coords ?? null;
    }

    return userLocation;
  }, [focusedTaxiId, sortedTaxis, userLocation]);

  const startTracking = () => {
    if (!("geolocation" in navigator)) {
      setGeoError("Геолокация не поддерживается");
      return;
    }

    setGeoError(null);
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        setGeoError(error.message);
        stopTracking();
      },
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );

    watchIdRef.current = watchId;
    setIsTracking(true);
  };

  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
  };

  const resetLocationToCenter = () => {
    setUserLocation(fallbackCenter);
    setGeoError(null);
  };

  const totalAvailable = sortedTaxis.length;
  const withinOneKm = sortedTaxis.filter(
    (taxi) => taxi.distanceKm !== null && taxi.distanceKm <= 1,
  ).length;

  const nearestTaxi =
    sortedTaxis.find((taxi) => taxi.id === nearestTaxiId) ?? null;

  return (
    <div className="min-h-screen bg-slate-950/95 pb-16 pt-10 text-slate-900">
      <div className="mx-auto max-w-6xl px-4">
        <header className="flex flex-col gap-6 rounded-3xl bg-gradient-to-br from-slate-100 via-white to-slate-100 p-8 shadow-xl shadow-slate-900/20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                Онлайн мониторинг
              </p>
              <h1 className="mt-1 text-3xl font-semibold text-slate-900 md:text-4xl">
                Ближайшие свободные такси
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={isTracking ? stopTracking : startTracking}
                className={`rounded-full px-4 py-2 text-sm font-medium text-white transition ${
                  isTracking
                    ? "bg-rose-500 hover:bg-rose-600"
                    : "bg-sky-600 hover:bg-sky-700"
                }`}
              >
                {isTracking ? "Остановить отслеживание" : "Отслеживать мою позицию"}
              </button>
              <button
                type="button"
                onClick={resetLocationToCenter}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-800"
              >
                Центр Москвы
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3">
              <p className="text-xs text-slate-500">Доступно машин</p>
              <p className="text-2xl font-semibold text-slate-900">
                {totalAvailable}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3">
              <p className="text-xs text-slate-500">До 1 км</p>
              <p className="text-2xl font-semibold text-slate-900">
                {withinOneKm}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3">
              <p className="text-xs text-slate-500">Ближайшее такси</p>
              <p className="text-lg font-semibold text-slate-900">
                {nearestTaxi
                  ? `${nearestTaxi.callsign} • ${formatDistance(
                      nearestTaxi.distanceKm ?? 0,
                    )}`
                  : "—"}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3">
              <p className="text-xs text-slate-500">Моя позиция</p>
              <p className="text-sm text-slate-700">
                {userLocation
                  ? `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`
                  : "Ожидаем..."}
              </p>
            </div>
          </div>

          {geoError && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {geoError}
            </div>
          )}
        </header>

        <main className="mt-8 grid gap-6 lg:grid-cols-[1.5fr,1fr]">
          <section className="flex h-[520px] flex-col gap-4 rounded-3xl bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur">
            <div className="flex items-center justify-between px-2">
              <h2 className="text-lg font-semibold text-slate-900">
                Карта движения
              </h2>
              <span className="text-xs text-slate-500">
                Данные обновляются каждые 13 секунд
              </span>
            </div>
            <div className="relative h-full overflow-hidden rounded-2xl">
              <TaxiMap
                userLocation={userLocation}
                taxis={sortedTaxis.map((taxi) => ({
                  id: taxi.id,
                  callsign: taxi.callsign,
                  driverName: taxi.driverName,
                  carModel: taxi.carModel,
                  plateNumber: taxi.plateNumber,
                  coords: taxi.coords,
                  distanceKm: taxi.distanceKm,
                  etaMinutes: taxi.etaMinutes,
                }))}
                defaultCenter={fallbackCenter}
                highlightedTaxiId={effectiveHighlightId}
                focusPosition={focusPosition}
              />
            </div>
          </section>

          <aside className="flex flex-col gap-4 rounded-3xl bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-lg font-semibold text-slate-900">
                Список ближайших
              </h2>
              <span className="text-xs text-slate-500">
                Нажмите, чтобы выделить на карте
              </span>
            </div>
            <div className="flex-1 overflow-y-auto pr-1">
              <TaxiList
                taxis={sortedTaxis.map((taxi) => ({
                  id: taxi.id,
                  callsign: taxi.callsign,
                  driverName: taxi.driverName,
                  carModel: taxi.carModel,
                  plateNumber: taxi.plateNumber,
                  phone: taxi.phone,
                  rating: taxi.rating,
                  seats: taxi.seats,
                  distanceKm: taxi.distanceKm,
                  etaMinutes: taxi.etaMinutes,
                }))}
                highlightedId={effectiveHighlightId}
                onFocusTaxi={(id) =>
                  setFocusedTaxiId((current) => (current === id ? null : id))
                }
              />
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}
