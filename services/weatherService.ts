import type { OWMApiResponse, WeatherData } from "@/types/weather";
import { env } from "@/config/env";

// ─── Constants ───────────────────────────────────────────────────────────────

const API_KEY = env.WEATHER_API_KEY;
const BASE_URL = "https://api.openweathermap.org/data/2.5/weather";

// ─── Custom Errors ───────────────────────────────────────────────────────────

export class CityNotFoundError extends Error {
  constructor(city: string) {
    super(`City "${city}" was not found. Please check the city name.`);
    this.name = "CityNotFoundError";
  }
}

export class WeatherApiError extends Error {
  constructor(message: string) {
    super(`Weather API error: ${message}`);
    this.name = "WeatherApiError";
  }
}

// ─── Helper: Kelvin → Celsius ─────────────────────────────────────────────

function kelvinToCelsius(kelvin: number): number {
  return parseFloat((kelvin - 273.15).toFixed(2));
}

// ─── Main Service Function ───────────────────────────────────────────────────

/**
 * fetchWeather
 * Fetches live weather data from OpenWeatherMap for a given city.
 *
 * @param city  - City name (e.g. "Bangalore", "Mumbai")
 * @returns     - Normalized { temperature, humidity, rainfall }
 *
 * @throws CityNotFoundError  - When the city doesn't exist in OpenWeatherMap
 * @throws WeatherApiError    - On any other API/network failure
 */
export async function fetchWeather(city: string): Promise<WeatherData> {
  // ── Guard: API key is validated at startup by config/env.ts ───────────────
  if (!API_KEY) {
    throw new WeatherApiError(
      "WEATHER_API_KEY is not set in environment variables."
    );
  }

  // ── Guard: city must not be empty ─────────────────────────────────────────
  const trimmedCity = city.trim();
  if (!trimmedCity) {
    throw new WeatherApiError("City name cannot be empty.");
  }

  // ── Build request URL ─────────────────────────────────────────────────────
  const url = `${BASE_URL}?q=${encodeURIComponent(trimmedCity)}&appid=${API_KEY}`;

  // ── Fetch ─────────────────────────────────────────────────────────────────
  let response: Response;
  try {
    response = await fetch(url, {
      next: { revalidate: 1800 }, // Cache weather for 30 min (Next.js fetch cache)
    });
  } catch (networkError) {
    throw new WeatherApiError(
      `Network request failed: ${(networkError as Error).message}`
    );
  }

  // ── Parse JSON ────────────────────────────────────────────────────────────
  const data: OWMApiResponse = await response.json();

  // ── Handle API-level errors (OWM returns 200 even for some errors) ────────
  const cod = Number(data.cod);

  if (cod === 404) {
    throw new CityNotFoundError(trimmedCity);
  }

  if (!response.ok || cod !== 200) {
    throw new WeatherApiError(
      typeof data.message === "string"
        ? data.message
        : `Unexpected response code ${cod}`
    );
  }

  // ── Normalize and return ──────────────────────────────────────────────────
  const weather: WeatherData = {
    temperature: kelvinToCelsius(data.main.temp),
    humidity: data.main.humidity,
    rainfall: data.rain?.["1h"] ?? data.rain?.["3h"] ?? 0,
  };

  return weather;
}
