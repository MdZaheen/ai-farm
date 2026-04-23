/**
 * diseaseController.ts — controllers/
 * ─────────────────────────────────────────────────────────────────────────────
 * Thin controller — handles HTTP only:
 *   1. Parse multipart/form-data
 *   2. Validate file presence    (basic check here; deep validation in service)
 *   3. Delegate to diseaseService
 *   4. Map errors → HTTP codes
 *   5. Return shaped response    (utils/apiResponse)
 *
 * Zero business logic lives here.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { NextRequest } from "next/server";
import { runDiseaseDetection, ImageValidationError } from "@/services/diseaseService";
import { successResponse, errorResponse } from "@/utils/apiResponse";
import { PythonApiError, PythonApiTimeoutError } from "@/lib/pythonClient";

export async function handleDiseaseDetection(req: NextRequest) {
  // ── 1. Parse multipart/form-data ─────────────────────────────────────────
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return errorResponse(
      "Request must be multipart/form-data with an image file.",
      400
    );
  }

  // ── 2. Validate file presence ─────────────────────────────────────────────
  const file = formData.get("image");

  if (!file) {
    return errorResponse("No file uploaded. Send the image field as 'image'.", 400);
  }
  if (!(file instanceof File)) {
    return errorResponse("'image' field must be a file, not a plain string.", 400);
  }

  // Build a URL/path for the DB record (placeholder until storage is wired up)
  const imageUrl = `/uploads/${Date.now()}-${file.name}`;

  // ── 3 & 4. Call service + map errors to HTTP status ───────────────────────
  try {
    const result = await runDiseaseDetection(file, imageUrl);

    // ── 5. Return success ─────────────────────────────────────────────────
    return successResponse(result, 200);

  } catch (err) {
    if (err instanceof ImageValidationError) {
      return errorResponse(err.message, 400);
    }
    if (err instanceof PythonApiTimeoutError) {
      return errorResponse(err.message, 504);
    }
    if (err instanceof PythonApiError) {
      return errorResponse(err.message, err.statusCode ?? 502);
    }

    console.error("[diseaseController] Unhandled error:", err);
    return errorResponse("An unexpected error occurred.", 500);
  }
}
