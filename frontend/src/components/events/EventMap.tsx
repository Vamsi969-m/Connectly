import { useEffect } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { EventItem } from "../../types";
import {
  formatDistanceKm,
  formatEventDate,
  formatTime24to12,
} from "../../utils/dateUtils";

interface EventMapProps {
  center: [number, number];
  events: EventItem[];
  userLocation?: { latitude: number; longitude: number } | null;
  showRadiusCircle?: boolean;
  heightClassName?: string;
  zoom?: number;
}

const userLocationIcon = L.divIcon({
  className: "connectly-user-marker",
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#171717;border:3px solid #ffffff;box-shadow:0 1px 6px rgba(15,23,42,0.35);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const eventPinIcon = L.divIcon({
  className: "connectly-event-marker",
  html: `<div style="width:28px;height:28px;border-radius:9999px;background:#FF6B00;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(23,23,23,0.28);display:flex;align-items:center;justify-content:center;"><span style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></span></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
});

function MapRecenter({
  center,
  zoom,
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center, zoom]);

  return null;
}

function EventMap({
  center,
  events,
  userLocation,
  showRadiusCircle = false,
  heightClassName = "h-80 sm:h-96",
  zoom = 13,
}: EventMapProps) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white ${heightClassName}`}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapRecenter center={center} zoom={zoom} />

        {userLocation && (
          <>
            <Marker
              position={[userLocation.latitude, userLocation.longitude]}
              icon={userLocationIcon}
            >
              <Popup>
                <div className="text-xs font-medium text-slate-800">
                  Your current location
                </div>
              </Popup>
            </Marker>

            {showRadiusCircle && (
              <Circle
                center={[userLocation.latitude, userLocation.longitude]}
                radius={10000}
                pathOptions={{
                  color: "#FF6B00",
                  weight: 1.5,
                  fillColor: "#FF8A33",
                  fillOpacity: 0.08,
                }}
              />
            )}
          </>
        )}

        {events.map((event) => {
          const coords = event.location?.coordinates?.coordinates;
          if (!Array.isArray(coords) || coords.length !== 2) return null;
          const [lng, lat] = coords;

          return (
            <Marker key={event._id} position={[lat, lng]} icon={eventPinIcon}>
              <Popup>
                <div className="min-w-[180px] space-y-1.5 text-slate-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-600">
                      {event.category}
                    </span>
                    {event.distance !== undefined && (
                      <span className="text-[11px] font-semibold text-slate-700">
                        {formatDistanceKm(event.distance)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-900">
                    {event.title}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {formatEventDate(event.date)} ·{" "}
                    {formatTime24to12(event.startTime)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {event.location.address}
                  </p>
                  <Link
                    to={`/events/${event._id}`}
                    className="mt-1 inline-block text-xs font-semibold text-orange-600 hover:underline"
                  >
                    View details →
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

export default EventMap;
