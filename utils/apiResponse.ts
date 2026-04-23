/**
 * apiResponse.ts — utils/
 * Standardized JSON response shapes used across all controllers.
 * Controllers call these instead of writing NextResponse.json() inline.
 */

import { NextResponse } from "next/server";

// ─── Success Response ─────────────────────────────────────────────────────────

export function successResponse<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(
    { success: true, data },
    { status }
  );
}

// ─── Error Response ───────────────────────────────────────────────────────────

export function errorResponse(
  message: string,
  status = 500,
  details?: unknown
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: message,
      ...(details !== undefined && { details }),
    },
    { status }
  );
}
