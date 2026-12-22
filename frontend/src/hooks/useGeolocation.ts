import { useCallback, useEffect, useRef, useState } from "react";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type GeolocationStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "denied"
  | "unavailable"
  | "error";

interface UseGeolocationOptions {
  autoRequest?: boolean;
}

export function useGeolocation({
  autoRequest = true,
}: UseGeolocationOptions = {}) {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [status, setStatus] = useState<GeolocationStatus>(() =>
    autoRequest ? "requesting" : "idle"
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestedOnMountRef = useRef(false);

  const requestLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unavailable");
      setErrorMessage(
        "Geolocation is not supported by your browser. Try a modern browser like Chrome, Edge, or Firefox."
      );
      return;
    }

    setStatus("requesting");
    setErrorMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setStatus("granted");
        setErrorMessage(null);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setStatus("denied");
          setErrorMessage(
            "Location permission was denied. Allow location access in your browser settings to discover events within 10 km."
          );
          return;
        }

        if (error.code === error.POSITION_UNAVAILABLE) {
          setStatus("unavailable");
          setErrorMessage(
            "Your device location is currently unavailable. Please check your GPS or network connection and try again."
          );
          return;
        }

        setStatus("error");
        setErrorMessage(
          "Location request timed out. Please try refreshing your location."
        );
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, []);

  useEffect(() => {
    if (!autoRequest || requestedOnMountRef.current) return;
    requestedOnMountRef.current = true;
    queueMicrotask(() => {
      requestLocation();
    });
  }, [autoRequest, requestLocation]);

  return {
    coordinates,
    status,
    errorMessage,
    requestLocation,
  };
}
