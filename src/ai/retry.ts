/**
 * Retries transient Gemini API errors (e.g., 503 Service Unavailable / 429 rate limits).
 */
export async function withGeminiRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 2
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const status =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: number }).status)
          : undefined;

      const isTransient =
        status === 503 ||
        status === 429 ||
        /503|429|service unavailable|high demand|overloaded|try again later/i.test(
          msg
        );

      if (!isTransient || attempt === maxRetries) {
        throw error;
      }

      const delayMs = 900 * (attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}
