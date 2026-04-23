/**
 * cropController.ts — controllers/
 * ─────────────────────────────────────────────────────────────────────────────
 * Thin controller — handles HTTP only:
 *   1. Parse request body
 *   2. Validate inputs          (utils/validate)
 *   3. Delegate to cropService  (services/cropService)
 *   4. Map errors → HTTP codes
 *   5. Return shaped response   (utils/apiResponse)
 *
 * Zero business logic lives here.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { NextRequest } from "next/server";
import { runCropPrediction } from "@/services/cropService";
import { validateCropInput, ValidationError } from "@/utils/validate";
import { successResponse, errorResponse } from "@/utils/apiResponse";
import { CityNotFoundError, WeatherApiError } from "@/services/weatherService";
import { PythonApiError, PythonApiTimeoutError } from "@/lib/pythonClient";

export async function handleCropPrediction(req: NextRequest) {
  // ── 1. Parse JSON body ────────────────────────────────────────────────────
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }

  // ── 2. Validate inputs ────────────────────────────────────────────────────
  let validated: ReturnType<typeof validateCropInput>;
  try {
    validated = validateCropInput(body as Parameters<typeof validateCropInput>[0]);
  } catch (err) {
    if (err instanceof ValidationError) {
      return errorResponse(err.message, 400);
    }
    return errorResponse("Invalid request body.", 400);
  }

  // ── 3 & 4. Call service + map errors to HTTP status ───────────────────────
  try {
    const result = await runCropPrediction(
      validated.soil_type,
      validated.city,
      validated.ph
    );

    // ── 5. Return success ─────────────────────────────────────────────────
    return successResponse(result, 200);

  } catch (err) {
    if (err instanceof ValidationError) {
      return errorResponse(err.message, 400);
    }
    if (err instanceof CityNotFoundError) {
      return errorResponse(err.message, 404);
    }
    if (err instanceof WeatherApiError) {
      return errorResponse(err.message, 502);
    }
    if (err instanceof PythonApiTimeoutError) {
      return errorResponse(err.message, 504);
    }
    if (err instanceof PythonApiError) {
      return errorResponse(err.message, err.statusCode ?? 502);
    }

    console.error("[cropController] Unhandled error:", err);
    return errorResponse("An unexpected error occurred.", 500);
  }
}
