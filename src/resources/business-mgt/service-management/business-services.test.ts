/**
 * @fileoverview Tests for Business Services resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  BusinessService,
  CreateBusinessService,
  UpdateBusinessService,
  PaginatedResultType,
  ServiceSchedulingMode,
  ServiceCheckInAttendance,
  ServiceCheckInSettings,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';
const TIMESTAMP = 1735689600;

const CHECK_IN_SETTINGS: ServiceCheckInSettings = {
  requireConfirmedBooking: true,
  opensMinutesBefore: 30,
  closesMinutesAfterEnd: 15,
  attendance: ServiceCheckInAttendance.OPEN,
};

/**
 * Builds a business service create payload with the schema defaults made explicit.
 */
function buildCreateInput(overrides: Partial<CreateBusinessService> = {}): CreateBusinessService {
  return {
    name: 'Professional Haircut',
    duration: 60,
    bufferTime: 0,
    bufferBefore: 0,
    bufferAfter: 0,
    isBookable: true,
    schedulingMode: ServiceSchedulingMode.FLEXIBLE_APPOINTMENT,
    basePrice: 0,
    isActive: true,
    requiredResources: [],
    lateCancelFeePercent: 0,
    noShowFeePercent: 0,
    ...overrides,
  };
}

/**
 * Builds a business service shaped like the API response.
 */
function buildService(overrides: Partial<BusinessService> = {}): BusinessService {
  return {
    id: 'service_123',
    ...buildCreateInput(),
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

function buildPage(
  data: BusinessService[],
  meta: Partial<PaginatedResultType<BusinessService>['meta']> = {}
): PaginatedResultType<BusinessService> {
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

describe('BusinessServicesResource', () => {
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
    it('should create a new business service', async () => {
      const input = buildCreateInput({
        description: 'Premium haircut service with styling',
      });

      const mockResponse = buildService({ description: 'Premium haircut service with styling' });

      nock(BASE_URL)
        .post('/business-services', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.create(input);

      expect(result.id).toBe('service_123');
      expect(result.name).toBe('Professional Haircut');
      expect(result.duration).toBe(60);
      expect(result.schedulingMode).toBe(ServiceSchedulingMode.FLEXIBLE_APPOINTMENT);
    });

    it('should create a business service with tax rules and check-in settings', async () => {
      const input = buildCreateInput({
        name: 'Yoga Class',
        schedulingMode: ServiceSchedulingMode.RECURRING_TIMETABLE,
        price: 25.00,
        basePrice: 25.00,
        taxRuleIds: ['tax_rule_1', 'tax_rule_2'],
        checkInSettings: CHECK_IN_SETTINGS,
      });

      const mockResponse = buildService({ id: 'service_yoga', ...input });

      nock(BASE_URL)
        .post('/business-services', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.create(input);

      expect(result.taxRuleIds).toEqual(['tax_rule_1', 'tax_rule_2']);
      expect(result.checkInSettings).toEqual(CHECK_IN_SETTINGS);
      expect(result.schedulingMode).toBe(ServiceSchedulingMode.RECURRING_TIMETABLE);
    });

    it('should throw validation error for a duration above the maximum', async () => {
      const input = buildCreateInput({ duration: 600 });

      await expect(
        client.businessServices.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a business service by ID', async () => {
      const mockResponse = buildService({
        name: 'Massage Therapy',
        description: '60-minute therapeutic massage',
        bufferTime: 10,
        price: 80.00,
        basePrice: 80.00,
        taxRuleIds: ['tax_rule_1'],
        checkInSettings: null,
        isPropertyInquiry: false,
      });

      nock(BASE_URL)
        .get('/business-services/service_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.get('service_123');

      expect(result.id).toBe('service_123');
      expect(result.name).toBe('Massage Therapy');
      expect(result.duration).toBe(60);
      expect(result.taxRuleIds).toEqual(['tax_rule_1']);
      expect(result.checkInSettings).toBeNull();
    });

    it('should throw API error when business service not found', async () => {
      nock(BASE_URL)
        .get('/business-services/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Business service not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.businessServices.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('update', () => {
    it('should update a business service', async () => {
      const updateData: UpdateBusinessService = {
        id: 'service_123',
        name: 'Premium Massage Therapy',
        price: 90.00,
      };

      const mockResponse = buildService({
        name: 'Premium Massage Therapy',
        description: '60-minute therapeutic massage',
        bufferTime: 10,
        price: 90.00,
      });

      nock(BASE_URL)
        .patch('/business-services', {
          id: 'service_123',
          name: 'Premium Massage Therapy',
          price: 90.00,
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.update(updateData);

      expect(result.name).toBe('Premium Massage Therapy');
      expect(result.price).toBe(90.00);
    });

    it('should update tax rules and check-in settings', async () => {
      const updateData: UpdateBusinessService = {
        id: 'service_123',
        taxRuleIds: ['tax_rule_3'],
        checkInSettings: CHECK_IN_SETTINGS,
      };

      const mockResponse = buildService({
        taxRuleIds: ['tax_rule_3'],
        checkInSettings: CHECK_IN_SETTINGS,
      });

      nock(BASE_URL)
        .patch('/business-services', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.update(updateData);

      expect(result.taxRuleIds).toEqual(['tax_rule_3']);
      expect(result.checkInSettings?.attendance).toBe(ServiceCheckInAttendance.OPEN);
    });
  });

  describe('delete', () => {
    it('should delete a business service', async () => {
      nock(BASE_URL)
        .delete('/business-services/service_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.delete('service_123');
      expect(result).toBe(true);
    });

    it('should throw API error when business service not found', async () => {
      nock(BASE_URL)
        .delete('/business-services/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Business service not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.businessServices.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list business services with pagination', async () => {
      const mockResponse = buildPage([
        buildService({
          id: 'service_1',
          name: 'Haircut',
          description: 'Standard haircut',
          duration: 30,
          bufferTime: 10,
          price: 40.00,
        }),
        buildService({
          id: 'service_2',
          name: 'Consultation',
          description: 'Initial consultation',
          duration: 15,
          bufferTime: 5,
          price: 0,
        }),
      ]);

      nock(BASE_URL)
        .get('/business-services')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
      expect(result.data[0].name).toBe('Haircut');
      expect(result.data[1].name).toBe('Consultation');
    });

    it('should list business services with custom pagination parameters', async () => {
      const mockResponse = buildPage([], {
        page: 2,
        pageSize: 50,
        totalCount: 100,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/business-services')
        .query({ page: '2', pageSize: '50' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.list({
        page: 2,
        pageSize: 50,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.pageSize).toBe(50);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  describe('createBatch', () => {
    it('should create multiple business services in batch', async () => {
      const input: CreateBusinessService[] = [
        buildCreateInput({ name: 'Haircut', duration: 30, price: 25.00 }),
        buildCreateInput({ name: 'Massage', duration: 60, price: 80.00, taxRuleIds: ['tax_rule_1'] }),
      ];

      const mockResponse = buildPage(
        [
          buildService({ id: 'service_1', ...input[0] }),
          buildService({ id: 'service_2', ...input[1] }),
        ],
        { pageSize: 2 }
      );

      nock(BASE_URL)
        .post('/business-services/batch', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.businessServices.createBatch(input);

      expect(result.data).toHaveLength(2);
      expect(result.data[1].taxRuleIds).toEqual(['tax_rule_1']);
    });

    it('should throw validation error when batch exceeds limit', async () => {
      const input: CreateBusinessService[] = Array(51).fill(buildCreateInput());

      await expect(
        client.businessServices.createBatch(input)
      ).rejects.toThrow('Batch size exceeds maximum limit of 50');
    });
  });
});
