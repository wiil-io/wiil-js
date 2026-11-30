/**
 * @fileoverview Tests for Service Time Offs resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  ServiceProviderTimeOff,
  CreateServiceProviderTimeOff,
  UpdateServiceProviderTimeOff,
  PaginatedResultType,
  ServiceProviderTimeOffType,
  ServiceProviderTimeOffStatus,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';
const TIMESTAMP = 1735689600;
const DAY = 24 * 60 * 60;
const HOUR = 60 * 60;

/**
 * Builds a specific (one-time) time off shaped like the API response.
 * Timestamps are Unix seconds.
 */
function buildTimeOff(overrides: Partial<ServiceProviderTimeOff> = {}): ServiceProviderTimeOff {
  return {
    id: 'to_123',
    providerId: 'person_123',
    type: ServiceProviderTimeOffType.SPECIFIC,
    startDate: TIMESTAMP,
    endDate: TIMESTAMP + 7 * DAY,
    reason: 'Annual vacation',
    status: ServiceProviderTimeOffStatus.PENDING,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

function buildPage(
  data: ServiceProviderTimeOff[],
  meta: Partial<PaginatedResultType<ServiceProviderTimeOff>['meta']> = {}
): PaginatedResultType<ServiceProviderTimeOff> {
  return {
    data,
    meta: {
      page: 1,
      pageSize: 20,
      totalCount: data.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      ...meta,
    },
  };
}

describe('ServiceTimeOffsResource', () => {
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

  describe('create', () => {
    it('should create a specific (one-time) time off', async () => {
      const input: CreateServiceProviderTimeOff = {
        providerId: 'person_123',
        type: ServiceProviderTimeOffType.SPECIFIC,
        startDate: TIMESTAMP,
        endDate: TIMESTAMP + 7 * DAY,
        reason: 'Annual vacation',
        status: ServiceProviderTimeOffStatus.PENDING,
      };

      const mockResponse = buildTimeOff();

      nock(BASE_URL)
        .post('/service-providers/time-off', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.create(input);

      expect(result.id).toBe('to_123');
      expect(result.providerId).toBe('person_123');
      expect(result.type).toBe(ServiceProviderTimeOffType.SPECIFIC);
      expect(result.reason).toBe('Annual vacation');
      expect(result.status).toBe(ServiceProviderTimeOffStatus.PENDING);
    });

    it('should create a recurring time off', async () => {
      const input: CreateServiceProviderTimeOff = {
        providerId: 'person_456',
        type: ServiceProviderTimeOffType.RECURRING,
        startDate: TIMESTAMP + 12 * HOUR,
        endDate: TIMESTAMP + 13 * HOUR,
        recurrence: { dayOfWeek: ['1', '2', '3', '4', '5'] },
        reason: 'Daily lunch break',
        status: ServiceProviderTimeOffStatus.APPROVED,
      };

      const mockResponse = buildTimeOff({
        id: 'to_456',
        providerId: 'person_456',
        type: ServiceProviderTimeOffType.RECURRING,
        startDate: TIMESTAMP + 12 * HOUR,
        endDate: TIMESTAMP + 13 * HOUR,
        recurrence: { dayOfWeek: ['1', '2', '3', '4', '5'] },
        reason: 'Daily lunch break',
        status: ServiceProviderTimeOffStatus.APPROVED,
      });

      nock(BASE_URL)
        .post('/service-providers/time-off', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.create(input);

      expect(result.type).toBe(ServiceProviderTimeOffType.RECURRING);
      expect(result.recurrence).toBeDefined();
      expect(result.recurrence!.dayOfWeek).toHaveLength(5);
    });

    it('should create time off without reason', async () => {
      const input: CreateServiceProviderTimeOff = {
        providerId: 'person_789',
        type: ServiceProviderTimeOffType.SPECIFIC,
        startDate: TIMESTAMP,
        endDate: TIMESTAMP + DAY,
        status: ServiceProviderTimeOffStatus.PENDING,
      };

      const mockResponse = buildTimeOff({
        id: 'to_789',
        providerId: 'person_789',
        endDate: TIMESTAMP + DAY,
        reason: null,
      });

      nock(BASE_URL)
        .post('/service-providers/time-off', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.create(input);

      expect(result.id).toBe('to_789');
      expect(result.reason).toBeNull();
    });

    it('should throw validation error for an invalid recurrence day', async () => {
      const input: CreateServiceProviderTimeOff = {
        providerId: 'person_456',
        type: ServiceProviderTimeOffType.RECURRING,
        startDate: TIMESTAMP,
        endDate: TIMESTAMP + HOUR,
        recurrence: { dayOfWeek: ['7'] },
        status: ServiceProviderTimeOffStatus.PENDING,
      };

      await expect(
        client.serviceTimeOffs.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a time off record by ID', async () => {
      const mockResponse = buildTimeOff({ status: ServiceProviderTimeOffStatus.APPROVED });

      nock(BASE_URL)
        .get('/service-providers/time-off/to_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.get('to_123');

      expect(result.id).toBe('to_123');
      expect(result.status).toBe(ServiceProviderTimeOffStatus.APPROVED);
    });

    it('should throw API error when time off not found', async () => {
      nock(BASE_URL)
        .get('/service-providers/time-off/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Time off not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.serviceTimeOffs.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByProvider', () => {
    it('should retrieve time off records by provider ID', async () => {
      const mockResponse = buildPage([
        buildTimeOff({ id: 'to_1' }),
        buildTimeOff({
          id: 'to_2',
          type: ServiceProviderTimeOffType.RECURRING,
          startDate: TIMESTAMP + 12 * HOUR,
          endDate: TIMESTAMP + 13 * HOUR,
          recurrence: { dayOfWeek: ['1', '3'] },
          reason: 'Weekly training',
        }),
      ]);

      nock(BASE_URL)
        .get('/service-providers/time-off/by-provider/person_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.getByProvider('person_123');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(to => to.providerId === 'person_123')).toBe(true);
    });

    it('should get provider time offs with pagination', async () => {
      const mockResponse = buildPage([], {
        page: 2,
        pageSize: 10,
        totalCount: 15,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/service-providers/time-off/by-provider/person_456')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.getByProvider('person_456', {
        page: 2,
        pageSize: 10,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  describe('getByDateRange', () => {
    it('should retrieve time off records within a date range', async () => {
      const startDate = TIMESTAMP;
      const endDate = TIMESTAMP + 30 * DAY;

      const mockResponse = buildPage([buildTimeOff({ id: 'to_1' })]);

      nock(BASE_URL)
        .get('/service-providers/time-off/by-date-range/person_123')
        .query({ startDate: startDate.toString(), endDate: endDate.toString() })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.getByDateRange('person_123', startDate, endDate);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].providerId).toBe('person_123');
    });

    it('should get date range time offs with pagination', async () => {
      const startDate = TIMESTAMP;
      const endDate = TIMESTAMP + 30 * DAY;

      const mockResponse = buildPage([], {
        page: 1,
        pageSize: 10,
        totalCount: 0,
      });

      nock(BASE_URL)
        .get('/service-providers/time-off/by-date-range/person_123')
        .query({
          startDate: startDate.toString(),
          endDate: endDate.toString(),
          page: '1',
          pageSize: '10',
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.getByDateRange('person_123', startDate, endDate, {
        page: 1,
        pageSize: 10,
      });

      expect(result.meta.pageSize).toBe(10);
      expect(result.data).toHaveLength(0);
    });
  });

  describe('update', () => {
    it('should update time off end date', async () => {
      const input: UpdateServiceProviderTimeOff = {
        id: 'to_123',
        endDate: TIMESTAMP + 14 * DAY,
      };

      const mockResponse = buildTimeOff({ endDate: TIMESTAMP + 14 * DAY });

      nock(BASE_URL)
        .patch('/service-providers/time-off/to_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.update(input);

      expect(result.endDate).toBe(TIMESTAMP + 14 * DAY);
    });

    it('should update time off reason', async () => {
      const input: UpdateServiceProviderTimeOff = {
        id: 'to_123',
        reason: 'Extended family vacation',
      };

      const mockResponse = buildTimeOff({ reason: 'Extended family vacation' });

      nock(BASE_URL)
        .patch('/service-providers/time-off/to_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.update(input);

      expect(result.reason).toBe('Extended family vacation');
    });

    it('should approve a pending time off request by setting status', async () => {
      const input: UpdateServiceProviderTimeOff = {
        id: 'to_123',
        status: ServiceProviderTimeOffStatus.APPROVED,
      };

      const mockResponse = buildTimeOff({ status: ServiceProviderTimeOffStatus.APPROVED });

      nock(BASE_URL)
        .patch('/service-providers/time-off/to_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.update(input);

      expect(result.status).toBe(ServiceProviderTimeOffStatus.APPROVED);
    });

    it('should reject a pending time off request by setting status', async () => {
      const input: UpdateServiceProviderTimeOff = {
        id: 'to_456',
        status: ServiceProviderTimeOffStatus.REJECTED,
      };

      const mockResponse = buildTimeOff({
        id: 'to_456',
        status: ServiceProviderTimeOffStatus.REJECTED,
      });

      nock(BASE_URL)
        .patch('/service-providers/time-off/to_456', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.update(input);

      expect(result.status).toBe(ServiceProviderTimeOffStatus.REJECTED);
    });
  });

  describe('delete', () => {
    it('should delete a time off record', async () => {
      nock(BASE_URL)
        .delete('/service-providers/time-off/to_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.delete('to_123');
      expect(result).toBe(true);
    });

    it('should throw API error when time off not found', async () => {
      nock(BASE_URL)
        .delete('/service-providers/time-off/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Time off not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.serviceTimeOffs.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('createBatch', () => {
    it('should create multiple time off records in batch', async () => {
      const input: CreateServiceProviderTimeOff[] = [
        {
          providerId: 'person_1',
          type: ServiceProviderTimeOffType.SPECIFIC,
          startDate: TIMESTAMP,
          endDate: TIMESTAMP + DAY,
          reason: 'Holiday',
          status: ServiceProviderTimeOffStatus.PENDING,
        },
        {
          providerId: 'person_2',
          type: ServiceProviderTimeOffType.SPECIFIC,
          startDate: TIMESTAMP,
          endDate: TIMESTAMP + DAY,
          reason: 'Holiday',
          status: ServiceProviderTimeOffStatus.PENDING,
        },
      ];

      const mockResponse = buildPage(
        [
          buildTimeOff({ id: 'to_1', providerId: 'person_1', endDate: TIMESTAMP + DAY, reason: 'Holiday' }),
          buildTimeOff({ id: 'to_2', providerId: 'person_2', endDate: TIMESTAMP + DAY, reason: 'Holiday' }),
        ],
        { pageSize: 2 }
      );

      nock(BASE_URL)
        .post('/service-providers/time-off/batch', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceTimeOffs.createBatch(input);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].providerId).toBe('person_1');
      expect(result.data[1].providerId).toBe('person_2');
    });

    it('should throw validation error when batch exceeds limit', async () => {
      const input: CreateServiceProviderTimeOff[] = Array(51).fill({
        providerId: 'person_1',
        type: ServiceProviderTimeOffType.SPECIFIC,
        startDate: TIMESTAMP,
        endDate: TIMESTAMP + DAY,
        status: ServiceProviderTimeOffStatus.PENDING,
      });

      await expect(
        client.serviceTimeOffs.createBatch(input)
      ).rejects.toThrow('Batch size exceeds maximum limit of 50');
    });

    it('should throw validation error for an invalid item', async () => {
      const input: CreateServiceProviderTimeOff[] = [
        {
          providerId: 'person_1',
          type: ServiceProviderTimeOffType.SPECIFIC,
          startDate: TIMESTAMP,
          endDate: TIMESTAMP + DAY,
          status: ServiceProviderTimeOffStatus.PENDING,
        },
        {
          providerId: 'person_2',
          type: ServiceProviderTimeOffType.RECURRING,
          startDate: TIMESTAMP,
          endDate: TIMESTAMP + HOUR,
          recurrence: { dayOfWeek: [] },
          status: ServiceProviderTimeOffStatus.PENDING,
        },
      ];

      await expect(
        client.serviceTimeOffs.createBatch(input)
      ).rejects.toThrow('Validation failed for item at index 1');
    });
  });
});
