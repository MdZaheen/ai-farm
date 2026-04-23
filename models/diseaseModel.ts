import mongoose, { Schema, Document, Model } from "mongoose";

// ─── TypeScript Interface ────────────────────────────────────────────────────

export interface IDiseaseDetection extends Document {
  image_url: string;
  predicted_disease: string;
  confidence: number;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const DiseaseDetectionSchema = new Schema<IDiseaseDetection>(
  {
    image_url: {
      type: String,
      required: [true, "Image URL is required"],
      trim: true,
      validate: {
        validator: (v: string) =>
          /^https?:\/\/.+\..+/.test(v) || v.startsWith("/uploads/"),
        message: "image_url must be a valid URL or a local upload path",
      },
    },

    predicted_disease: {
      type: String,
      required: [true, "Predicted disease is required"],
      trim: true,
      minlength: [2, "Disease name must be at least 2 characters"],
    },

    confidence: {
      type: Number,
      required: [true, "Confidence score is required"],
      min: [0, "Confidence cannot be below 0"],
      max: [1, "Confidence cannot exceed 1"],
    },
  },
  {
    timestamps: true, // Auto-adds createdAt and updatedAt
    collection: "disease_detections",
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────

DiseaseDetectionSchema.index({ predicted_disease: 1 });
DiseaseDetectionSchema.index({ createdAt: -1 });
DiseaseDetectionSchema.index({ confidence: -1 });

// ─── Model Export (with Next.js hot-reload guard) ────────────────────────────

const DiseaseDetection: Model<IDiseaseDetection> =
  mongoose.models.DiseaseDetection ||
  mongoose.model<IDiseaseDetection>("DiseaseDetection", DiseaseDetectionSchema);

export default DiseaseDetection;
