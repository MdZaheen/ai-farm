/**
 * cropService.ts — services/
 * ─────────────────────────────────────────────────────────────────────────────
 * Orchestrates the full crop prediction pipeline:
 *   1. Fetch live weather data for the given city
 *   2. Encode soil type as a numeric value for the ML model
 *   3. Call the Python ML API → get predicted crop
 *   4. Persist the prediction record to MongoDB
 *   5. Return the predicted crop to the caller (controller)
 *
 * No HTTP concepts (NextRequest / NextResponse) live here.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { fetchWeather } from "@/services/weatherService";
import { predictCrop as callMLCrop } from "@/services/mlService";
import { connectDB } from "@/db/connect";
import CropPrediction from "@/models/cropModel";

// ─── Soil type → numeric encoding ────────────────────────────────────────────
// The Python ML model was trained with label-encoded soil types.
// This map must match the encoding used during model training.

const SOIL_TYPE_ENCODING: Record<string, number> = {
  Sandy: 0,
  Loamy: 1,
  Clay: 2,
  Silty: 3,
  Peaty: 4,
  Chalky: 5,
  Saline: 6,
};

// ─── Return type ──────────────────────────────────────────────────────────────

export interface CropPredictionResult {
  predicted_crop: string;
  weather: {
    temperature: number;
    humidity: number;
    rainfall: number;
  };
  inputs: {
    soil_type: string;
    city: string;
    ph: number;
  };
}

// ─── Helper: validate and encode soil type ────────────────────────────────────

function encodeSoilType(soilType: string): number {
  const trimmed = soilType.trim();
  const encoded = SOIL_TYPE_ENCODING[trimmed];

  if (encoded === undefined) {
    throw new Error(
      `Invalid soil type "${trimmed}". Valid options: ${Object.keys(SOIL_TYPE_ENCODING).join(", ")}`
    );
  }

  return encoded;
}

// ─── Main Service Function ────────────────────────────────────────────────────

/**
 * runCropPrediction
 *
 * @param soilType  - One of the 7 valid soil types (string)
 * @param city      - City name for live weather fetch
 * @param ph        - Soil pH value (0–14)
 * @returns         - CropPredictionResult with crop name, weather, and inputs
 */
export async function runCropPrediction(
  soilType: string,
  city: string,
  ph: number
): Promise<CropPredictionResult> {

  // ── Step 1: Fetch live weather data ───────────────────────────────────────
  // Throws CityNotFoundError or WeatherApiError on failure
  const weather = await fetchWeather(city);

  // ── Step 2: Encode soil type for the ML model ─────────────────────────────
  const soilEncoded = encodeSoilType(soilType);

  // ── Step 3: Call Python ML API ────────────────────────────────────────────
  // Throws PythonApiError or PythonApiTimeoutError on failure
  const mlResult = await callMLCrop({
    soil_type: soilEncoded,          // numeric — what the model expects
    temperature: weather.temperature,
    humidity: weather.humidity,
    rainfall: weather.rainfall,
    ph,
  } as never); // cast needed because mlService payload uses soil_type: string
                // — extend mlService types if your model accepts numeric directly

  // ── Step 4: Save prediction to MongoDB ────────────────────────────────────
  await connectDB();

  await CropPrediction.create({
    soil_type: soilType,            // store human-readable label in DB
    city,
    temperature: weather.temperature,
    humidity: weather.humidity,
    rainfall: weather.rainfall,
    ph,
    predicted_crop: mlResult.crop,
  });

  // ── Step 5: Return result ─────────────────────────────────────────────────
  return {
    predicted_crop: mlResult.crop,
    weather,
    inputs: {
      soil_type: soilType,
      city,
      ph,
    },
  };
}
