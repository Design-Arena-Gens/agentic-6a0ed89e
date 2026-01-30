"use client";

type TaxiListItem = {
  id: string;
  callsign: string;
  driverName: string;
  carModel: string;
  plateNumber: string;
  phone: string;
  rating: number;
  seats: number;
  distanceKm: number | null;
  etaMinutes: number | null;
};

type TaxiListProps = {
  taxis: TaxiListItem[];
  highlightedId: string | null;
  onFocusTaxi: (id: string) => void;
};

export function TaxiList({
  taxis,
  highlightedId,
  onFocusTaxi,
}: TaxiListProps) {
  return (
    <div className="grid gap-3">
      {taxis.map((taxi) => {
        const isActive = taxi.id === highlightedId;
        return (
          <button
            key={taxi.id}
            type="button"
            onClick={() => onFocusTaxi(taxi.id)}
            className={`rounded-2xl border px-4 py-3 text-left shadow-sm transition hover:-translate-y-[1px] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              isActive
                ? "border-sky-500 bg-sky-50"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-900">
                {taxi.callsign}
              </div>
              <div className="text-xs text-slate-500">
                {taxi.distanceKm !== null
                  ? `~${(taxi.distanceKm * 1000).toFixed(0)} м`
                  : "Дистанция неизвестна"}
              </div>
            </div>
            <div className="mt-1 text-xs text-slate-600">
              {taxi.carModel} • {taxi.plateNumber} • Мест: {taxi.seats}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span>Водитель: {taxi.driverName}</span>
              <span>Оценка: {taxi.rating.toFixed(1)}</span>
              {taxi.etaMinutes !== null && (
                <span>Прибытие ~{taxi.etaMinutes} мин</span>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
              <span>Телефон: {taxi.phone}</span>
              <span className="font-medium text-sky-600">
                {taxi.distanceKm !== null
                  ? `Доставка ${
                      taxi.distanceKm < 0.5
                        ? "рядом"
                        : `${taxi.distanceKm.toFixed(1)} км`
                    }`
                  : "Расстояние уточняется"}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
