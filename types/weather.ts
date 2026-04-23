// ─── Raw OpenWeatherMap API Shape (subset we need) ──────────────────────────

export interface OWMApiResponse {
  cod: number | string;
  message?: string | number;
  name: string;
  main: {
    temp: number;       // Kelvin
    humidity: number;   // %
  };
  rain?: {
    "1h"?: number;      // mm in last 1 hour
    "3h"?: number;      // mm in last 3 hours
  };
}

// ─── Normalized output returned by weatherService ───────────────────────────

export interface WeatherData {
  temperature: number; // °C  (rounded to 2 decimal places)
  humidity: number;    // %
  rainfall: number;    // mm  (1h reading, 0 if no rain)
}
