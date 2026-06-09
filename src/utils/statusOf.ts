import type { FetchResult, StatusLabel } from '../types';

/**
 * Derive a UI status label from a FetchResult.
 *
 * Previously inlined inside _fetchAllData; now a reusable one-liner.
 */
export function statusOf<T>(result: FetchResult<T>): StatusLabel {
  if (result.error && result.fromCache) return 'cached';
  if (result.error) return 'error';
  if (result.fromCache) return 'cached';
  return 'ok';
}
