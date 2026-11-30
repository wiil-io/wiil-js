/**
 * @fileoverview Tests for Outbound SMS resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../client/WiilClient';
import {
  SmsRequest,
  CreateSmsRequest,
  CallRequestStatus,
  PaginatedResultType,
} from 'wiil-core-js';
import { WiilValidationError } from '../../errors/WiilError';
import { OutboundBatchResult } from './batch-result';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

const createSms = (overrides: Partial<SmsRequest> = {}): SmsRequest => ({
  id: 'sms_123',
  to: '+12125551234',
  body: 'Your appointment is confirmed.',
  status: CallRequestStatus.PENDING,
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

describe('OutboundSmsResource', () => {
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
    for (const method of ['getByRecipient', 'getByDateRange', 'cancel', 'retry']) {
      expect(method in client.outboundSms).toBe(false);
    }
  });

  describe('create', () => {
    it('should create an SMS request and return the SMS entity', async () => {
      const input: CreateSmsRequest = {
        to: '+12125551234',
        body: 'Your appointment is confirmed.',
        status: CallRequestStatus.PENDING,
      };

      nock(BASE_URL)
        .post('/outbound-sms', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createSms()));

      const result = await client.outboundSms.create(input);

      expect(result.id).toBe('sms_123');
      expect(result.status).toBe(CallRequestStatus.PENDING);
    });

    it('should reject an empty message body', async () => {
      await expect(
        client.outboundSms.create({ to: '+12125551234', body: '', status: CallRequestStatus.PENDING })
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('getByStatus', () => {
    it('should list SMS requests by lifecycle status', async () => {
      nock(BASE_URL)
        .get('/outbound-sms/by-status')
        .query({ status: 'failed' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(page([createSms({ status: CallRequestStatus.FAILED })])));

      const result = await client.outboundSms.getByStatus(CallRequestStatus.FAILED);

      expect(result.data[0].status).toBe(CallRequestStatus.FAILED);
    });
  });

  describe('getByTemplate', () => {
    it('should list SMS requests sent from a template', async () => {
      nock(BASE_URL)
        .get('/outbound-sms/by-template/template_1')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(page([createSms({ templateId: 'template_1' })])));

      const result = await client.outboundSms.getByTemplate('template_1');

      expect(result.data[0].templateId).toBe('template_1');
    });
  });

  describe('update', () => {
    it('should patch the SMS request by ID', async () => {
      const updateData = { id: 'sms_123', body: 'Updated message content' };

      nock(BASE_URL)
        .patch('/outbound-sms/sms_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createSms({ body: 'Updated message content' })));

      const result = await client.outboundSms.update(updateData);

      expect(result.body).toBe('Updated message content');
    });
  });

  describe('delete', () => {
    it('should delete the SMS request', async () => {
      nock(BASE_URL)
        .delete('/outbound-sms/sms_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(true));

      expect(await client.outboundSms.delete('sms_123')).toBe(true);
    });
  });

  describe('createBatch', () => {
    const item: CreateSmsRequest = {
      to: '+12125551234',
      body: 'Hello',
      status: CallRequestStatus.PENDING,
    };

    it('should return the created SMS requests and per-item failures', async () => {
      const batchResult: OutboundBatchResult<SmsRequest> = {
        created: [createSms()],
        failed: [{ index: 1, error: 'Recipient opted out' }],
      };

      nock(BASE_URL)
        .post('/outbound-sms/batch', [item, item])
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(batchResult));

      const result = await client.outboundSms.createBatch([item, item]);

      expect(result.created).toHaveLength(1);
      expect(result.failed[0]).toEqual({ index: 1, error: 'Recipient opted out' });
    });

    it('should reject batches larger than 50 items', async () => {
      await expect(
        client.outboundSms.createBatch(Array.from({ length: 51 }, () => item))
      ).rejects.toThrow(WiilValidationError);
    });
  });
});
