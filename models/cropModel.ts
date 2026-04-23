import mongoose, { Schema, Document, Model } from "mongoose";

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface ICropPrediction extends Document {
  soil_type: string;
  city: string;
  temperature: number;
  humidity: number;
  rainfall: number;
  ph: number;
  predicted_crop: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Valid Soil Types ────────────────────────────────────────────────────────

const SOIL_TYPES = ["Sandy", "Loamy", "Clay", "Silty", "Peaty", "Chalky", "Saline"] as const;

// ─── Schema ──────────────────────────────────────────────────────────────────

const CropPredictionSchema = new Schema<ICropPrediction>(
  {
    soil_type: {
      type: String,
      required: [true, "Soil type is required"],
      enum: {
        values: SOIL_TYPES,
        message: "Invalid soil type. Must be one of: " + SOIL_TYPES.join(", "),
      },
      trim: true,
    },

    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
      minlength: [2, "City name must be at least 2 characters"],
      maxlength: [100, "City name must not exceed 100 characters"],
    },

    temperature: {
      type: Number,
      required: [true, "Temperature is required"],
      min: [-50, "Temperature cannot be below -50°C"],
      max: [60, "Temperature cannot exceed 60°C"],
    },

    humidity: {
      type: Number,
      required: [true, "Humidity is required"],
      min: [0, "Humidity cannot be below 0%"],
      max: [100, "Humidity cannot exceed 100%"],
    },

    rainfall: {
      type: Number,
      required: [true, "Rainfall is required"],
      min: [0, "Rainfall cannot be negative"],
    },

    ph: {
      type: Number,
      required: [true, "pH is required"],
      min: [0, "pH cannot be below 0"],
      max: [14, "pH cannot exceed 14"],
    },

    predicted_crop: {
      type: String,
      required: [true, "Predicted crop is required"],
      trim: true,
    },
  },
  {
    timestamps: true, // Auto-adds createdAt and updatedAt
    collection: "crop_predictions",
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────

CropPredictionSchema.index({ city: 1 });
CropPredictionSchema.index({ predicted_crop: 1 });
CropPredictionSchema.index({ createdAt: -1 });

// ─── Model Export (with Next.js hot-reload guard) ────────────────────────────

const CropPrediction: Model<ICropPrediction> =
  mongoose.models.CropPrediction ||
  mongoose.model<ICropPrediction>("CropPrediction", CropPredictionSchema);

export default CropPrediction;
