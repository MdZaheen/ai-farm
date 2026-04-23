/**
 * mlService.ts — services/
 * ─────────────────────────────────────────────────────────────────────────────
 * Domain-level ML service. Knows WHAT to send and WHAT to expect.
 * Uses pythonClient (lib/) as transport — no raw fetch here.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { pythonPost } from "@/lib/pythonClient";

// ─── Endpoint constants ───────────────────────────────────────────────────────

const ENDPOINTS = {
  CROP: "/predict-crop",
  DISEASE: "/predict-disease",
} as const;

// ─── Crop Prediction ──────────────────────────────────────────────────────────

/** Payload sent to Python /predict-crop */
export interface CropMLPayload {
  soil_type: string;
  temperature: number;
  humidity: number;
  rainfall: number;
  ph: number;
}

/** Response received from Python /predict-crop */
export interface CropMLResult {
  crop: string;
}

/**
 * predictCrop
 * Calls the Python ML model to predict the best crop.
 *
 * @param payload - CropMLPayload (soil, weather, pH)
 * @returns       - { crop: string }
 * @throws        PythonApiError | PythonApiTimeoutError
 */
export async function predictCrop(
  payload: CropMLPayload
): Promise<CropMLResult> {
  const result = await pythonPost<CropMLPayload, CropMLResult>(
    ENDPOINTS.CROP,
    payload
  );

  // ── Validate response shape ───────────────────────────────────────────────
  if (!result.crop || typeof result.crop !== "string") {
    throw new Error(
      "Invalid response from ML model: missing or non-string 'crop' field."
    );
  }

  return result;
}

// ─── Disease Detection ────────────────────────────────────────────────────────

/** Payload sent to Python /predict-disease (base64 encoded image) */
export interface DiseaseMLPayload {
  image_base64: string; // base64-encoded image string
  mime_type: string;    // e.g. "image/jpeg"
}

/** Response received from Python /predict-disease */
export interface DiseaseMLResult {
  disease: string;
  confidence: number; // 0.0 – 1.0
}

/**
 * predictDisease
 * Sends a base64-encoded leaf image to the Python ML model.
 *
 * @param imageBuffer - Raw image buffer from the uploaded file
 * @param mimeType    - MIME type of the image (e.g. "image/jpeg")
 * @returns           - { disease: string, confidence: number }
 * @throws            PythonApiError | PythonApiTimeoutError
 */
export async function predictDisease(
  imageBuffer: Buffer,
  mimeType: string
): Promise<DiseaseMLResult> {
  // ── Encode buffer to base64 for JSON transport ────────────────────────────
  const image_base64 = imageBuffer.toString("base64");

  const payload: DiseaseMLPayload = { image_base64, mime_type: mimeType };

  const result = await pythonPost<DiseaseMLPayload, DiseaseMLResult>(
    ENDPOINTS.DISEASE,
    payload
  );

  // ── Validate response shape ───────────────────────────────────────────────
  if (!result.disease || typeof result.disease !== "string") {
    throw new Error(
      "Invalid response from ML model: missing or non-string 'disease' field."
    );
  }
  if (typeof result.confidence !== "number") {
    throw new Error(
      "Invalid response from ML model: 'confidence' must be a number."
    );
  }

  return result;
}
