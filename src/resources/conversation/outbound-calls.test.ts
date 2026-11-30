/**
 * @fileoverview Tests for Outbound Calls resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../client/WiilClient';
import {
  BusinessCallRequest,
  CreateCallRequest,
  CallRequestStatus,
  ScheduleType,
  PaginatedResultType,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../errors/WiilError';
import { OutboundBatchResult } from './batch-result';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

const createCall = (overrides: Partial<BusinessCallRequest> = {}): BusinessCallRequest => ({
  id: 'call_123',
  to: '+12125551234',
  from: '+12125550000',
  agentConfigurationId: 'agent_1',
  scheduleType: ScheduleType.IMMEDIATE,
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

describe('OutboundCallsResource', () => {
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
    for (const method of ['getByDateRange', 'retry']) {
      expect(method in client.outboundCalls).toBe(false);
    }
  });

  describe('create', () => {
    it('should create a call request and return the call entity', async () => {
      const input: CreateCallRequest = {
        to: '+12125551234',
        from: '+12125550000',
        agentConfigurationId: 'agent_1',
        scheduleType: ScheduleType.SCHEDULED,
        scheduledAt: 1700000600000,
        status: CallRequestStatus.PENDING,
        maxRetries: 2,
      };

      nock(BASE_URL)
        .post('/outbound-calls', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createCall({ scheduleType: ScheduleType.SCHEDULED, scheduledAt: 1700000600000 })));

      const result = await client.outboundCalls.create(input);

      expect(result.id).toBe('call_123');
      expect(result.scheduleType).toBe(ScheduleType.SCHEDULED);
      expect(result.status).toBe(CallRequestStatus.PENDING);
    });

    it('should require a phone configuration, caller ID, or agent configuration', async () => {
      await expect(
        client.outboundCalls.create({
          to: '+12125551234',
          scheduleType: ScheduleType.IMMEDIATE,
          status: CallRequestStatus.PENDING,
        })
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a call request by ID', async () => {
      nock(BASE_URL)
        .get('/outbound-calls/call_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createCall()));

      const result = await client.outboundCalls.get('call_123');

      expect(result.id).toBe('call_123');
    });

    it('should throw API error when call request not found', async () => {
      nock(BASE_URL)
        .get('/outbound-calls/missing')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Call request not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(client.outboundCalls.get('missing')).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByAgent', () => {
    it('should list call requests for an agent configuration', async () => {
      nock(BASE_URL)
        .get('/outbound-calls/by-agent/agent_1')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(page([createCall()])));

      const result = await client.outboundCalls.getByAgent('agent_1');

      expect(result.data).toHaveLength(1);
      expect(result.data[0].agentConfigurationId).toBe('agent_1');
    });
  });

  describe('getByStatus', () => {
    it('should list call requests by status', async () => {
      nock(BASE_URL)
        .get('/outbound-calls/by-status')
        .query({ status: 'pending' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(page([createCall()])));

      const result = await client.outboundCalls.getByStatus(CallRequestStatus.PENDING);

      expect(result.meta.totalCount).toBe(1);
    });
  });

  describe('update', () => {
    it('should patch the call request by ID', async () => {
      const updateData = { id: 'call_123', scheduledAt: 1700007200000 };

      nock(BASE_URL)
        .patch('/outbound-calls/call_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createCall({ scheduledAt: 1700007200000 })));

      const result = await client.outboundCalls.update(updateData);

      expect(result.scheduledAt).toBe(1700007200000);
    });
  });

  describe('updateStatus', () => {
    it('should patch the call request status', async () => {
      nock(BASE_URL)
        .patch('/outbound-calls/call_123/status', { status: 'scheduled' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createCall({ status: CallRequestStatus.SCHEDULED })));

      const result = await client.outboundCalls.updateStatus('call_123', CallRequestStatus.SCHEDULED);

      expect(result.status).toBe(CallRequestStatus.SCHEDULED);
    });
  });

  describe('cancel', () => {
    it('should cancel the call request', async () => {
      nock(BASE_URL)
        .post('/outbound-calls/call_123/cancel', {})
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createCall({ status: CallRequestStatus.CANCELLED })));

      const result = await client.outboundCalls.cancel('call_123');

      expect(result.status).toBe(CallRequestStatus.CANCELLED);
    });
  });

  describe('delete', () => {
    it('should delete the call request', async () => {
      nock(BASE_URL)
        .delete('/outbound-calls/call_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(true));

      const result = await client.outboundCalls.delete('call_123');

      expect(result).toBe(true);
    });
  });

  describe('list', () => {
    it('should list call requests with pagination parameters', async () => {
      nock(BASE_URL)
        .get('/outbound-calls')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(page([createCall()])));

      const result = await client.outboundCalls.list({ page: 2, pageSize: 10 });

      expect(result.data).toHaveLength(1);
    });
  });

  describe('createBatch', () => {
    const item: CreateCallRequest = {
      to: '+12125551234',
      agentConfigurationId: 'agent_1',
      scheduleType: ScheduleType.IMMEDIATE,
      status: CallRequestStatus.PENDING,
    };

    it('should return the created call requests and per-item failures', async () => {
      const batchResult: OutboundBatchResult<BusinessCallRequest> = {
        created: [createCall()],
        failed: [{ index: 1, error: 'Destination number is not dialable' }],
      };

      nock(BASE_URL)
        .post('/outbound-calls/batch', [item, { ...item, to: '+10000000000' }])
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(batchResult));

      const result = await client.outboundCalls.createBatch([item, { ...item, to: '+10000000000' }]);

      expect(result.created).toHaveLength(1);
      expect(result.failed).toEqual([{ index: 1, error: 'Destination number is not dialable' }]);
    });

    it('should reject batches larger than 50 items', async () => {
      await expect(
        client.outboundCalls.createBatch(Array.from({ length: 51 }, () => item))
      ).rejects.toThrow(WiilValidationError);
    });

    it('should reject an invalid item before sending the batch', async () => {
      await expect(
        client.outboundCalls.createBatch([item, { ...item, to: '' }])
      ).rejects.toThrow('Validation failed for item at index 1');
    });
  });
});
