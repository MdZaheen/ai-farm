/**
 * diseaseService.ts — services/
 * ─────────────────────────────────────────────────────────────────────────────
 * Orchestrates the full disease detection pipeline:
 *   1. Validate uploaded file (type + size)
 *   2. Convert file to Buffer
 *   3. Call Python ML API → get disease + confidence
 *   4. Persist detection record to MongoDB
 *   5. Return result to caller (controller)
 *
 * No HTTP concepts (NextRequest / NextResponse) live here.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { predictDisease as callMLDisease } from "@/services/mlService";
import { connectDB } from "@/db/connect";
import DiseaseDetection from "@/models/diseaseModel";

// ─── Validation Constants ─────────────────────────────────────────────────────

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024; // 5 MB

// ─── Custom Validation Error ──────────────────────────────────────────────────

export class ImageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageValidationError";
  }
}

// ─── Return Type ──────────────────────────────────────────────────────────────

export interface DiseaseDetectionResult {
  predicted_disease: string;
  confidence: number;           // 0.0 – 1.0
  confidence_percent: string;   // e.g. "96.40%"
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isAllowedMimeType(mime: string): mime is AllowedMimeType {
  return (ALLOWED_MIME_TYPES as readonly string[]).includes(mime);
}

function validateImage(file: File): void {
  // ── Check MIME type ───────────────────────────────────────────────────────
  if (!isAllowedMimeType(file.type)) {
    throw new ImageValidationError(
      `Invalid file type "${file.type}". Allowed types: ${ALLOWED_MIME_TYPES.join(", ")}`
    );
  }

  // ── Check file size ───────────────────────────────────────────────────────
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMB = (file.size / 1024 / 1024).toFixed(2);
    throw new ImageValidationError(
      `File size ${sizeMB} MB exceeds the ${MAX_FILE_SIZE_MB} MB limit.`
    );
  }

  // ── Check file is not empty ───────────────────────────────────────────────
  if (file.size === 0) {
    throw new ImageValidationError("Uploaded file is empty.");
  }
}

// ─── Main Service Function ────────────────────────────────────────────────────

/**
 * runDiseaseDetection
 *
 * @param file      - File object from multipart/form-data
 * @param imageUrl  - URL or path where the image is stored (for DB record)
 * @returns         - DiseaseDetectionResult
 */
export async function runDiseaseDetection(
  file: File,
  imageUrl: string
): Promise<DiseaseDetectionResult> {

  // ── Step 1: Validate file (type + size) ───────────────────────────────────
  // Throws ImageValidationError on failure
  validateImage(file);

  // ── Step 2: Convert File → Buffer ─────────────────────────────────────────
  const arrayBuffer = await file.arrayBuffer();
  const imageBuffer = Buffer.from(arrayBuffer);

  // ── Step 3: Call Python ML API ────────────────────────────────────────────
  // Throws PythonApiError or PythonApiTimeoutError on failure
  const mlResult = await callMLDisease(imageBuffer, file.type);

  // ── Step 4: Save result to MongoDB ────────────────────────────────────────
  await connectDB();

  await DiseaseDetection.create({
    image_url: imageUrl,
    predicted_disease: mlResult.disease,
    confidence: mlResult.confidence,
  });

  // ── Step 5: Return result ─────────────────────────────────────────────────
  return {
    predicted_disease: mlResult.disease,
    confidence: mlResult.confidence,
    confidence_percent: `${(mlResult.confidence * 100).toFixed(2)}%`,
  };
}
