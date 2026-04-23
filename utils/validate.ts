/**
 * validate.ts — utils/
 * Pure validation helpers. No HTTP, no services — just boolean checks.
 * Returns a string error message on failure, null on success.
 */

const VALID_SOIL_TYPES = [
  "Sandy", "Loamy", "Clay", "Silty", "Peaty", "Chalky", "Saline",
] as const;

export type SoilType = (typeof VALID_SOIL_TYPES)[number];

// ─── Crop Input Validation ────────────────────────────────────────────────────

export interface CropInput {
  soil_type: unknown;
  city: unknown;
  ph: unknown;
}

export interface CropInputValidated {
  soil_type: SoilType;
  city: string;
  ph: number;
}

/**
 * validateCropInput
 * Returns validated + typed fields, or throws with a descriptive message.
 */
export function validateCropInput(body: CropInput): CropInputValidated {
  const { soil_type, city, ph } = body;

  // soil_type
  if (!soil_type || typeof soil_type !== "string") {
    throw new ValidationError("'soil_type' is required and must be a string.");
  }
  if (!(VALID_SOIL_TYPES as readonly string[]).includes(soil_type)) {
    throw new ValidationError(
      `Invalid soil_type "${soil_type}". Valid values: ${VALID_SOIL_TYPES.join(", ")}`
    );
  }

  // city
  if (!city || typeof city !== "string" || city.trim().length < 2) {
    throw new ValidationError(
      "'city' is required and must be at least 2 characters."
    );
  }

  // ph
  const phNum = Number(ph);
  if (ph === undefined || ph === null || ph === "" || isNaN(phNum)) {
    throw new ValidationError("'ph' is required and must be a number.");
  }
  if (phNum < 0 || phNum > 14) {
    throw new ValidationError("'ph' must be between 0 and 14.");
  }

  return {
    soil_type: soil_type as SoilType,
    city: city.trim(),
    ph: phNum,
  };
}

// ─── Custom Validation Error ──────────────────────────────────────────────────

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}
