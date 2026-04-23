import type { NextRequest } from "next/server";
import { handleCropPrediction } from "@/controllers/cropController";

export async function POST(req: NextRequest) {
  return handleCropPrediction(req);
}
