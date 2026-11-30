/**
 * @fileoverview Batch creation result returned by the outbound call, email, and SMS batch endpoints.
 * @module resources/conversation/batch-result
 */

/**
 * An item of an outbound batch request that could not be created.
 */
export interface OutboundBatchFailure {
  /**
   * Zero-based index of the failed item in the submitted batch.
   */
  index: number;

  /**
   * Reason the item could not be created.
   */
  error: string;
}

/**
 * Outcome of an outbound batch request.
 *
 * @remarks
 * Unlike paginated list responses, the outbound batch endpoints create each item
 * independently and report per-item outcomes: the requests that were created plus
 * the input index and error message of every item that was not created.
 *
 * @typeParam T - Type of the created requests
 *
 * @example
 * ```typescript
 * const result = await client.outboundSms.createBatch([...]);
 * console.log(`Created ${result.created.length} SMS requests`);
 * result.failed.forEach(({ index, error }) => {
 *   console.log(`Item ${index} failed: ${error}`);
 * });
 * ```
 */
export interface OutboundBatchResult<T> {
  /**
   * Requests that were created successfully.
   */
  created: T[];

  /**
   * Items that could not be created, with their batch index and error.
   */
  failed: OutboundBatchFailure[];
}
