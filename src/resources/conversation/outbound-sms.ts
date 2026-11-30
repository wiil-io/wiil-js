/**
 * @fileoverview Outbound SMS resource for managing SMS requests.
 * @module resources/conversation/outbound-sms
 */

import {
  SmsRequest,
  CreateSmsRequest,
  CreateSmsRequestSchema,
  UpdateSmsRequest,
  UpdateSmsRequestSchema,
  CallRequestStatus,
  PaginatedResultType,
  PaginationRequest,
} from 'wiil-core-js';
import { HttpClient } from '../../client/HttpClient';
import { WiilValidationError } from '../../errors/WiilError';
import { OutboundBatchResult } from './batch-result';

const BATCH_LIMIT = 50;

/**
 * Resource class for managing outbound SMS requests in the WIIL Platform.
 *
 * @remarks
 * Provides methods for creating, retrieving, updating, and listing outbound SMS
 * requests. Supports scheduling, templates, and delivery tracking with retry logic.
 * All methods require proper authentication via API key.
 *
 * @example
 * ```typescript
 * const client = new WiilClient({ apiKey: 'your-api-key' });
 *
 * // Send an immediate SMS
 * const sms = await client.outboundSms.create({
 *   to: '+14155551234',
 *   body: 'Your appointment is confirmed for tomorrow at 10am.',
 *   status: CallRequestStatus.PENDING
 * });
 *
 * // Schedule an SMS
 * const scheduledSms = await client.outboundSms.create({
 *   to: '+14155551234',
 *   body: 'Reminder: Your appointment is in 1 hour.',
 *   scheduledAt: Date.now() + 3600000, // 1 hour from now
 *   status: CallRequestStatus.PENDING
 * });
 * ```
 */
export class OutboundSmsResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/outbound-sms';

  /**
   * Creates a new OutboundSmsResource instance.
   *
   * @param http - HTTP client for API communication
   *
   * @internal
   */
  constructor(http: HttpClient) {
    this.http = http;
  }

  /**
   * Creates a new outbound SMS request.
   *
   * @param data - SMS request data
   * @returns Promise resolving to the created SMS request
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const sms = await client.outboundSms.create({
   *   to: '+14155551234',
   *   from: '+14155555678',
   *   body: 'Hello! Your verification code is 123456.',
   *   status: CallRequestStatus.PENDING,
   *   maxRetries: 2
   * });
   * console.log('SMS created:', sms.id, sms.status);
   * ```
   */
  public async create(data: CreateSmsRequest): Promise<SmsRequest> {
    return this.http.post<CreateSmsRequest, SmsRequest>(
      this.resource_path,
      data,
      CreateSmsRequestSchema
    );
  }

  /**
   * Retrieves an SMS request by ID.
   *
   * @param id - SMS request ID
   * @returns Promise resolving to the SMS request
   *
   * @throws {@link WiilAPIError} - When the SMS request is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const sms = await client.outboundSms.get('sms_123');
   * console.log('SMS status:', sms.status);
   * console.log('Body:', sms.body);
   * ```
   */
  public async get(id: string): Promise<SmsRequest> {
    return this.http.get<SmsRequest>(`${this.resource_path}/${id}`);
  }

  /**
   * Retrieves SMS requests by lifecycle status.
   *
   * @remarks
   * SMS requests share the call request lifecycle (`SmsRequest.status` is a
   * {@link CallRequestStatus}).
   *
   * @param status - SMS request lifecycle status
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of SMS requests
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const failedSms = await client.outboundSms.getByStatus(CallRequestStatus.FAILED);
   * console.log(`Found ${failedSms.meta.totalCount} failed SMS messages`);
   * ```
   */
  public async getByStatus(
    status: CallRequestStatus,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<SmsRequest>> {
    const queryParams = new URLSearchParams();
    queryParams.append('status', status);

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-status?${queryParams.toString()}`;

    return this.http.get<PaginatedResultType<SmsRequest>>(path);
  }

  /**
   * Retrieves SMS requests by template.
   *
   * @param templateId - Template ID
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of SMS requests
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const sms = await client.outboundSms.getByTemplate('template_123');
   * console.log(`Found ${sms.meta.totalCount} SMS messages using this template`);
   * ```
   */
  public async getByTemplate(
    templateId: string,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<SmsRequest>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-template/${templateId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<SmsRequest>>(path);
  }

  /**
   * Updates an existing SMS request.
   *
   * @param data - SMS request update data (must include id)
   * @returns Promise resolving to the updated SMS request
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the SMS request is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const updated = await client.outboundSms.update({
   *   id: 'sms_123',
   *   body: 'Updated message content'
   * });
   * console.log('Updated body:', updated.body);
   * ```
   */
  public async update(data: UpdateSmsRequest): Promise<SmsRequest> {
    return this.http.patch<UpdateSmsRequest, SmsRequest>(
      `${this.resource_path}/${data.id}`,
      data,
      UpdateSmsRequestSchema
    );
  }

  /**
   * Deletes an SMS request.
   *
   * @param id - SMS request ID
   * @returns Promise resolving to boolean indicating deletion success
   *
   * @throws {@link WiilAPIError} - When the SMS request is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const deleted = await client.outboundSms.delete('sms_123');
   * if (deleted) {
   *   console.log('SMS request deleted successfully');
   * }
   * ```
   */
  public async delete(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/${id}`);
  }

  /**
   * Lists SMS requests with optional pagination.
   *
   * @param params - Pagination parameters
   * @returns Promise resolving to paginated list of SMS requests
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const result = await client.outboundSms.list({ page: 1, pageSize: 20 });
   * console.log(`Found ${result.meta.totalCount} SMS requests`);
   * result.data.forEach(sms => {
   *   console.log(`- ${sms.id}: ${sms.to} (${sms.status})`);
   * });
   * ```
   */
  public async list(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<SmsRequest>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<SmsRequest>>(path);
  }

  /**
   * Creates multiple SMS requests in a single batch request.
   *
   * @remarks
   * Each item is created independently: the result lists the created SMS
   * requests and, for every item that could not be created, its index in
   * `data` and the error.
   *
   * @param data - Array of SMS request data (maximum 50 items)
   * @returns Promise resolving to the created SMS requests and per-item failures
   *
   * @throws {@link WiilValidationError} - When input validation fails or batch limit exceeded
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const result = await client.outboundSms.createBatch([
   *   { to: '+14155551234', body: 'Hello User 1', status: CallRequestStatus.PENDING },
   *   { to: '+14155551235', body: 'Hello User 2', status: CallRequestStatus.PENDING }
   * ]);
   * console.log(`Created ${result.created.length} SMS requests, ${result.failed.length} failed`);
   * ```
   */
  public async createBatch(
    data: CreateSmsRequest[]
  ): Promise<OutboundBatchResult<SmsRequest>> {
    if (data.length > BATCH_LIMIT) {
      throw new WiilValidationError(
        `Batch size exceeds maximum limit of ${BATCH_LIMIT}`,
        [{ path: ['data'], message: `Array length ${data.length} exceeds maximum of ${BATCH_LIMIT}` }]
      );
    }

    for (let i = 0; i < data.length; i++) {
      const validation = CreateSmsRequestSchema.safeParse(data[i]);
      if (!validation.success) {
        throw new WiilValidationError(
          `Validation failed for item at index ${i}`,
          validation.error.issues
        );
      }
    }

    return this.http.post<CreateSmsRequest[], OutboundBatchResult<SmsRequest>>(
      `${this.resource_path}/batch`,
      data
    );
  }
}
