import type { NextRequest } from "next/server";
import { handleDiseaseDetection } from "@/controllers/diseaseController";

export async function POST(req: NextRequest) {
  return handleDiseaseDetection(req);
}
