/**
 * pythonClient.ts — lib/
 * ─────────────────────────────────────────────────────────────────────────────
 * Low-level reusable HTTP client for the Python ML API.
 * Handles: base URL, headers, timeout, JSON encoding/decoding, error mapping.
 *
 * Nothing domain-specific lives here — mlService.ts uses this as a transport.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { env } from "@/config/env";

const BASE_URL = env.PYTHON_API_URL;
const DEFAULT_TIMEOUT_MS = 15_000; // 15 seconds

// ─── Custom Errors ────────────────────────────────────────────────────────────

export class PythonApiError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(`Python ML API Error (${statusCode}): ${message}`);
    this.name = "PythonApiError";
    this.statusCode = statusCode;
  }
}

export class PythonApiTimeoutError extends Error {
  constructor(endpoint: string) {
    super(`Python ML API timed out after ${DEFAULT_TIMEOUT_MS}ms on ${endpoint}`);
    this.name = "PythonApiTimeoutError";
  }
}

// ─── Core Request Function ────────────────────────────────────────────────────

/**
 * pythonPost
 * Sends a POST request to the Python ML API at the given endpoint.
 *
 * @param endpoint - e.g. "/predict-crop"
 * @param body     - JSON-serializable payload
 * @returns        - Parsed JSON response typed as T
 */
export async function pythonPost<TBody, TResponse>(
  endpoint: string,
  body: TBody
): Promise<TResponse> {
  if (!BASE_URL) {
    throw new PythonApiError(
      "PYTHON_API_URL is not set in environment variables. Check config/env.ts."
    );
  }

  const url = `${BASE_URL}${endpoint}`;

  // ── Abort controller for timeout ─────────────────────────────────────────
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    DEFAULT_TIMEOUT_MS
  );

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store", // ML predictions must never be cached
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      throw new PythonApiTimeoutError(endpoint);
    }
    throw new PythonApiError(
      `Network error: ${(err as Error).message}`
    );
  } finally {
    clearTimeout(timeoutId);
  }

  // ── Parse response ────────────────────────────────────────────────────────
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new PythonApiError(
      "Response from Python API was not valid JSON.",
      response.status
    );
  }

  // ── Handle non-2xx ────────────────────────────────────────────────────────
  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "detail" in data
        ? String((data as { detail: unknown }).detail)
        : `Unexpected status ${response.status}`;
    throw new PythonApiError(message, response.status);
  }

  return data as TResponse;
}
