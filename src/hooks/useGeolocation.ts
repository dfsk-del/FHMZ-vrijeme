import { useCallback, useEffect, useState } from 'react';
import type { Coordinates } from '../lib/cityCoordinates.ts';

export type LocationPermissionState =
  | 'unknown'
  | 'prompt'
  | 'granted'
  | 'denied'
  | 'unsupported';

const STORAGE_DISMISSED_KEY = 'bih-vrijeme-location-prompt-dismissed';

export function useGeolocation() {
  const [permission, setPermission] = useState<LocationPermissionState>(() =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator
      ? 'unknown'
      : 'unsupported'
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [lastCoords, setLastCoords] = useState<Coordinates | null>(null);
  const [promptDismissed, setPromptDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setPermission('unsupported');
      return;
    }

    let cancelled = false;
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status) => {
          if (cancelled) return;
          setPermission(status.state as LocationPermissionState);
          status.onchange = () => {
            if (!cancelled) {
              setPermission(status.state as LocationPermissionState);
            }
          };
        })
        .catch(() => {
          if (!cancelled) setPermission('prompt');
        });
    } else {
      setPermission('prompt');
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const dismissPrompt = useCallback(() => {
    setPromptDismissed(true);
    try {
      window.localStorage.setItem(STORAGE_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const requestLocation = useCallback((): Promise<Coordinates | null> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setPermission('unsupported');
        setLocationError('Vaš uređaj ili preglednik ne podržava lokaciju.');
        resolve(null);
        return;
      }

      setLocating(true);
      setLocationError(null);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: Coordinates = {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
          };
          setLastCoords(coords);
          setPermission('granted');
          setLocating(false);
          setPromptDismissed(true);
          try {
            window.localStorage.setItem(STORAGE_DISMISSED_KEY, '1');
          } catch {
            // ignore
          }
          resolve(coords);
        },
        (err) => {
          setLocating(false);
          if (err.code === err.PERMISSION_DENIED) {
            setPermission('denied');
            setLocationError(
              'Dozvola za lokaciju je odbijena. Omogućite je u postavkama preglednika ili telefona.'
            );
          } else if (err.code === err.TIMEOUT) {
            setLocationError('Određivanje lokacije je isteklo. Pokušajte ponovo.');
          } else {
            setLocationError('Trenutno nije moguće odrediti vašu lokaciju.');
          }
          resolve(null);
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 5 * 60 * 1000,
        }
      );
    });
  }, []);

  return {
    permission,
    locating,
    locationError,
    lastCoords,
    promptDismissed,
    dismissPrompt,
    requestLocation,
    clearLocationError: () => setLocationError(null),
  };
}
