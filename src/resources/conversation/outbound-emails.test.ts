/**
 * @fileoverview Tests for Outbound Emails resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../client/WiilClient';
import {
  EmailRequest,
  CreateEmailRequest,
  EmailRecordType,
  EmailStatus,
  PaginatedResultType,
} from 'wiil-core-js';
import { WiilValidationError } from '../../errors/WiilError';
import { OutboundBatchResult } from './batch-result';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

const createEmail = (overrides: Partial<EmailRequest> = {}): EmailRequest => ({
  id: 'email_123',
  emailRecordType: EmailRecordType.MERCHANT_REQUEST,
  to: [{ email: 'customer@example.com', name: 'Customer' }],
  subject: 'Order Confirmation',
  bodyHtml: '<h1>Thank you for your order!</h1>',
  status: EmailStatus.PENDING,
  retryCount: 0,
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  ...overrides,
});

const apiResponse = <T>(data: T) => ({
  success: true,
  data,
  metadata: { timestamp: Date.now(), version: 'v1' },
});

const page = <T>(data: T[]): PaginatedResultType<T> => ({
  data,
  meta: {
    page: 1,
    pageSize: 20,
    totalCount: data.length,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
});

describe('OutboundEmailsResource', () => {
  let client: WiilClient;

  beforeEach(() => {
    client = new WiilClient({
      apiKey: API_KEY,
      baseUrl: BASE_URL,
    });
  });

  afterEach(() => {
    nock.cleanAll();
  });

  it('should not expose methods without an API route', () => {
    for (const method of ['getByDateRange', 'getRecords', 'cancel', 'retry']) {
      expect(method in client.outboundEmails).toBe(false);
    }
  });

  describe('create', () => {
    it('should create an email request and return the email entity', async () => {
      const input: CreateEmailRequest = {
        to: [{ email: 'customer@example.com', name: 'Customer' }],
        subject: 'Order Confirmation',
        bodyHtml: '<h1>Thank you for your order!</h1>',
        status: EmailStatus.PENDING,
      };

      nock(BASE_URL)
        .post('/outbound-emails', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createEmail()));

      const result = await client.outboundEmails.create(input);

      expect(result.id).toBe('email_123');
      expect(result.emailRecordType).toBe(EmailRecordType.MERCHANT_REQUEST);
    });

    it('should reject a request without recipients', async () => {
      await expect(
        client.outboundEmails.create({
          to: [],
          subject: 'Hello',
          bodyHtml: '<p>Hi</p>',
          status: EmailStatus.PENDING,
        })
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('getByStatus', () => {
    it('should list email requests by delivery status', async () => {
      nock(BASE_URL)
        .get('/outbound-emails/by-status')
        .query({ status: 'delivered' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(page([createEmail({ status: EmailStatus.DELIVERED })])));

      const result = await client.outboundEmails.getByStatus(EmailStatus.DELIVERED);

      expect(result.data[0].status).toBe(EmailStatus.DELIVERED);
    });
  });

  describe('getByTemplate', () => {
    it('should list email requests sent from a template', async () => {
      nock(BASE_URL)
        .get('/outbound-emails/by-template/template_1')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(page([createEmail({ templateId: 'template_1' })])));

      const result = await client.outboundEmails.getByTemplate('template_1');

      expect(result.data[0].templateId).toBe('template_1');
    });
  });

  describe('update', () => {
    it('should patch the email request by ID', async () => {
      const updateData = { id: 'email_123', subject: 'Updated Subject Line' };

      nock(BASE_URL)
        .patch('/outbound-emails/email_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createEmail({ subject: 'Updated Subject Line' })));

      const result = await client.outboundEmails.update(updateData);

      expect(result.subject).toBe('Updated Subject Line');
    });
  });

  describe('delete', () => {
    it('should delete the email request', async () => {
      nock(BASE_URL)
        .delete('/outbound-emails/email_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(true));

      expect(await client.outboundEmails.delete('email_123')).toBe(true);
    });
  });

  describe('createBatch', () => {
    const item: CreateEmailRequest = {
      to: [{ email: 'user@example.com' }],
      subject: 'Hello',
      bodyHtml: '<p>Hi!</p>',
      status: EmailStatus.PENDING,
    };

    it('should return the created email requests and per-item failures', async () => {
      const batchResult: OutboundBatchResult<EmailRequest> = {
        created: [createEmail()],
        failed: [{ index: 1, error: 'Recipient address bounced previously' }],
      };

      nock(BASE_URL)
        .post('/outbound-emails/batch', [item, item])
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(batchResult));

      const result = await client.outboundEmails.createBatch([item, item]);

      expect(result.created).toHaveLength(1);
      expect(result.failed[0].index).toBe(1);
    });

    it('should reject batches larger than 50 items', async () => {
      await expect(
        client.outboundEmails.createBatch(Array.from({ length: 51 }, () => item))
      ).rejects.toThrow(WiilValidationError);
    });
  });
});
