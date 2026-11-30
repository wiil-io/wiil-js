/**
 * @fileoverview Outbound Emails resource for managing email requests and delivery tracking.
 * @module resources/conversation/outbound-emails
 */

import {
  EmailRequest,
  CreateEmailRequest,
  CreateEmailRequestSchema,
  UpdateEmailRequest,
  UpdateEmailRequestSchema,
  EmailStatus,
  PaginatedResultType,
  PaginationRequest,
} from 'wiil-core-js';
import { HttpClient } from '../../client/HttpClient';
import { WiilValidationError } from '../../errors/WiilError';
import { OutboundBatchResult } from './batch-result';

const BATCH_LIMIT = 50;

/**
 * Resource class for managing outbound email requests in the WIIL Platform.
 *
 * @remarks
 * Provides methods for creating, retrieving, updating, and listing outbound email
 * requests. Supports scheduling, templates, attachments, and delivery tracking
 * with retry logic. All methods require proper authentication via API key.
 *
 * @example
 * ```typescript
 * const client = new WiilClient({ apiKey: 'your-api-key' });
 *
 * // Send an immediate email
 * const email = await client.outboundEmails.create({
 *   to: [{ email: 'customer@example.com', name: 'Customer' }],
 *   subject: 'Order Confirmation',
 *   bodyHtml: '<h1>Thank you for your order!</h1>',
 *   status: EmailStatus.PENDING
 * });
 *
 * // Schedule an email
 * const scheduledEmail = await client.outboundEmails.create({
 *   to: [{ email: 'customer@example.com' }],
 *   subject: 'Reminder',
 *   bodyHtml: '<p>Your appointment is tomorrow</p>',
 *   scheduledAt: Date.now() + 86400000, // 24 hours from now
 *   status: EmailStatus.PENDING
 * });
 * ```
 */
export class OutboundEmailsResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/outbound-emails';

  /**
   * Creates a new OutboundEmailsResource instance.
   *
   * @param http - HTTP client for API communication
   *
   * @internal
   */
  constructor(http: HttpClient) {
    this.http = http;
  }

  /**
   * Creates a new outbound email request.
   *
   * @param data - Email request data
   * @returns Promise resolving to the created email request
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const email = await client.outboundEmails.create({
   *   to: [{ email: 'customer@example.com', name: 'John Doe' }],
   *   cc: [{ email: 'team@example.com' }],
   *   subject: 'Welcome to Our Service',
   *   bodyHtml: '<h1>Welcome!</h1><p>Thank you for signing up.</p>',
   *   bodyText: 'Welcome! Thank you for signing up.',
   *   replyTo: 'support@example.com',
   *   status: EmailStatus.PENDING
   * });
   * console.log('Email created:', email.id, email.status);
   * ```
   */
  public async create(data: CreateEmailRequest): Promise<EmailRequest> {
    return this.http.post<CreateEmailRequest, EmailRequest>(
      this.resource_path,
      data,
      CreateEmailRequestSchema
    );
  }

  /**
   * Retrieves an email request by ID.
   *
   * @param id - Email request ID
   * @returns Promise resolving to the email request
   *
   * @throws {@link WiilAPIError} - When the email request is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const email = await client.outboundEmails.get('email_123');
   * console.log('Email status:', email.status);
   * console.log('Subject:', email.subject);
   * ```
   */
  public async get(id: string): Promise<EmailRequest> {
    return this.http.get<EmailRequest>(`${this.resource_path}/${id}`);
  }

  /**
   * Retrieves email requests by status.
   *
   * @param status - Email status
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of email requests
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const pendingEmails = await client.outboundEmails.getByStatus(EmailStatus.PENDING);
   * console.log(`Found ${pendingEmails.meta.totalCount} pending emails`);
   * ```
   */
  public async getByStatus(
    status: EmailStatus,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<EmailRequest>> {
    const queryParams = new URLSearchParams();
    queryParams.append('status', status);

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-status?${queryParams.toString()}`;

    return this.http.get<PaginatedResultType<EmailRequest>>(path);
  }

  /**
   * Retrieves email requests by template.
   *
   * @param templateId - Template ID
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of email requests
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const emails = await client.outboundEmails.getByTemplate('template_123');
   * console.log(`Found ${emails.meta.totalCount} emails using this template`);
   * ```
   */
  public async getByTemplate(
    templateId: string,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<EmailRequest>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-template/${templateId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<EmailRequest>>(path);
  }

  /**
   * Updates an existing email request.
   *
   * @param data - Email request update data (must include id)
   * @returns Promise resolving to the updated email request
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the email request is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const updated = await client.outboundEmails.update({
   *   id: 'email_123',
   *   subject: 'Updated Subject Line'
   * });
   * console.log('Updated subject:', updated.subject);
   * ```
   */
  public async update(data: UpdateEmailRequest): Promise<EmailRequest> {
    return this.http.patch<UpdateEmailRequest, EmailRequest>(
      `${this.resource_path}/${data.id}`,
      data,
      UpdateEmailRequestSchema
    );
  }

  /**
   * Deletes an email request.
   *
   * @param id - Email request ID
   * @returns Promise resolving to boolean indicating deletion success
   *
   * @throws {@link WiilAPIError} - When the email request is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const deleted = await client.outboundEmails.delete('email_123');
   * if (deleted) {
   *   console.log('Email request deleted successfully');
   * }
   * ```
   */
  public async delete(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/${id}`);
  }

  /**
   * Lists email requests with optional pagination.
   *
   * @param params - Pagination parameters
   * @returns Promise resolving to paginated list of email requests
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const result = await client.outboundEmails.list({ page: 1, pageSize: 20 });
   * console.log(`Found ${result.meta.totalCount} email requests`);
   * result.data.forEach(email => {
   *   console.log(`- ${email.id}: ${email.subject} (${email.status})`);
   * });
   * ```
   */
  public async list(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<EmailRequest>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<EmailRequest>>(path);
  }

  /**
   * Creates multiple email requests in a single batch request.
   *
   * @remarks
   * Each item is created independently: the result lists the created email
   * requests and, for every item that could not be created, its index in
   * `data` and the error.
   *
   * @param data - Array of email request data (maximum 50 items)
   * @returns Promise resolving to the created email requests and per-item failures
   *
   * @throws {@link WiilValidationError} - When input validation fails or batch limit exceeded
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const result = await client.outboundEmails.createBatch([
   *   { to: [{ email: 'user1@example.com' }], subject: 'Hello', bodyHtml: '<p>Hi!</p>', status: EmailStatus.PENDING },
   *   { to: [{ email: 'user2@example.com' }], subject: 'Hello', bodyHtml: '<p>Hi!</p>', status: EmailStatus.PENDING }
   * ]);
   * console.log(`Created ${result.created.length} email requests, ${result.failed.length} failed`);
   * ```
   */
  public async createBatch(
    data: CreateEmailRequest[]
  ): Promise<OutboundBatchResult<EmailRequest>> {
    if (data.length > BATCH_LIMIT) {
      throw new WiilValidationError(
        `Batch size exceeds maximum limit of ${BATCH_LIMIT}`,
        [{ path: ['data'], message: `Array length ${data.length} exceeds maximum of ${BATCH_LIMIT}` }]
      );
    }

    for (let i = 0; i < data.length; i++) {
      const validation = CreateEmailRequestSchema.safeParse(data[i]);
      if (!validation.success) {
        throw new WiilValidationError(
          `Validation failed for item at index ${i}`,
          validation.error.issues
        );
      }
    }

    return this.http.post<CreateEmailRequest[], OutboundBatchResult<EmailRequest>>(
      `${this.resource_path}/batch`,
      data
    );
  }
}
