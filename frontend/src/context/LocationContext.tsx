import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  useGeolocation,
  type Coordinates,
  type GeolocationStatus,
} from "../hooks/useGeolocation";

const PLACE_STORAGE_KEY = "connectly_location_place_v1";

export interface LocationPlace extends Coordinates {
  label: string;
}

export const LOCATION_PRESETS: LocationPlace[] = [
  { label: "Hyderabad, India", latitude: 17.385, longitude: 78.4867 },
  { label: "Bengaluru, India", latitude: 12.9716, longitude: 77.5946 },
  { label: "Mumbai, India", latitude: 19.076, longitude: 72.8777 },
  { label: "Delhi, India", latitude: 28.6139, longitude: 77.209 },
  { label: "Chennai, India", latitude: 13.0827, longitude: 80.2707 },
  { label: "Pune, India", latitude: 18.5204, longitude: 73.8567 },
];

function readStoredPlace(): LocationPlace | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PLACE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as LocationPlace).label === "string" &&
      typeof (parsed as LocationPlace).latitude === "number" &&
      typeof (parsed as LocationPlace).longitude === "number"
    ) {
      return parsed as LocationPlace;
    }
    return null;
  } catch {
    return null;
  }
}

interface AppLocationContextType {
  coordinates: Coordinates | null;
  status: GeolocationStatus;
  errorMessage: string | null;
  requestLocation: () => void;
  manualPlace: LocationPlace | null;
  setManualPlace: (place: LocationPlace | null) => void;
  locationLabel: string;
}

const AppLocationContext = createContext<AppLocationContextType | undefined>(
  undefined
);

export function AppLocationProvider({ children }: { children: ReactNode }) {
  const geolocation = useGeolocation({ autoRequest: true });
  const [manualPlace, setManualPlaceState] = useState<LocationPlace | null>(
    readStoredPlace
  );

  const setManualPlace = useCallback((place: LocationPlace | null) => {
    setManualPlaceState(place);
    try {
      if (place) {
        window.localStorage.setItem(PLACE_STORAGE_KEY, JSON.stringify(place));
      } else {
        window.localStorage.removeItem(PLACE_STORAGE_KEY);
      }
    } catch {
      // Storage may be unavailable; keep the in-memory choice.
    }
  }, []);

  const requestLocation = useCallback(() => {
    setManualPlace(null);
    geolocation.requestLocation();
  }, [geolocation, setManualPlace]);

  const coordinates: Coordinates | null = manualPlace
    ? { latitude: manualPlace.latitude, longitude: manualPlace.longitude }
    : geolocation.coordinates;

  const locationLabel = manualPlace
    ? manualPlace.label
    : geolocation.coordinates
      ? "Near you"
      : geolocation.status === "requesting"
        ? "Detecting location..."
        : "Set location";

  const value = useMemo(
    () => ({
      coordinates,
      status: manualPlace ? ("granted" as GeolocationStatus) : geolocation.status,
      errorMessage: manualPlace ? null : geolocation.errorMessage,
      requestLocation,
      manualPlace,
      setManualPlace,
      locationLabel,
    }),
    [
      coordinates,
      manualPlace,
      geolocation.status,
      geolocation.errorMessage,
      requestLocation,
      setManualPlace,
      locationLabel,
    ]
  );

  return (
    <AppLocationContext.Provider value={value}>
      {children}
    </AppLocationContext.Provider>
  );
}

export function useAppLocation(): AppLocationContextType {
  const context = useContext(AppLocationContext);
  if (!context) {
    throw new Error("useAppLocation must be used inside AppLocationProvider");
  }
  return context;
}
