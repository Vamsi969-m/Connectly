import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { Crosshair } from "lucide-react";

interface LocationPickerMapProps {
  /** [longitude, latitude] */
  value: [number, number] | null;
  onChange: (coords: [number, number]) => void;
  onUseMyLocation?: () => void;
  locating?: boolean;
}

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];

const pickerPinIcon = L.divIcon({
  className: "connectly-picker-marker",
  html: `<div style="width:28px;height:28px;border-radius:9999px;background:#FF6B00;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.35);"></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function MapClickHandler({
  onSelect,
}: {
  onSelect: (coords: [number, number]) => void;
}) {
  useMapEvents({
    click(event) {
      onSelect([
        Number(event.latlng.lng.toFixed(6)),
        Number(event.latlng.lat.toFixed(6)),
      ]);
    },
  });
  return null;
}

function MapCenterUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, Math.max(map.getZoom(), 13));
  }, [map, center]);
  return null;
}

function LocationPickerMap({
  value,
  onChange,
  onUseMyLocation,
  locating = false,
}: LocationPickerMapProps) {
  const center: [number, number] = value
    ? [value[1], value[0]]
    : DEFAULT_CENTER;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Click anywhere on the map to pin the event location.
        </p>
        {onUseMyLocation && (
          <button
            type="button"
            onClick={onUseMyLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <Crosshair className="h-3.5 w-3.5 text-orange-500" />
            {locating ? "Detecting..." : "Use my current location"}
          </button>
        )}
      </div>

      <div className="h-64 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        <MapContainer
          center={center}
          zoom={value ? 14 : 4}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onSelect={onChange} />
          {value && (
            <>
              <MapCenterUpdater center={[value[1], value[0]]} />
              <Marker position={[value[1], value[0]]} icon={pickerPinIcon} />
            </>
          )}
        </MapContainer>
      </div>

      {value && (
        <p className="text-xs text-slate-500">
          Selected coordinates: {value[1].toFixed(5)}, {value[0].toFixed(5)}
        </p>
      )}
    </div>
  );
}

export default LocationPickerMap;
