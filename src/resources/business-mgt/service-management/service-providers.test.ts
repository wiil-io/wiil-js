/**
 * @fileoverview Tests for Service Providers resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  ServiceProvider,
  CreateServiceProvider,
  UpdateServiceProvider,
  PaginatedResultType,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';
const TIMESTAMP = 1735689600;

/**
 * Builds a service provider binding shaped like the API response.
 */
function buildProvider(overrides: Partial<ServiceProvider> = {}): ServiceProvider {
  return {
    id: 'sp_123',
    serviceId: 'svc_123',
    providerId: 'person_456',
    priceOverride: null,
    durationOverride: null,
    active: true,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

function buildPage(
  data: ServiceProvider[],
  meta: Partial<PaginatedResultType<ServiceProvider>['meta']> = {}
): PaginatedResultType<ServiceProvider> {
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

describe('ServiceProvidersResource', () => {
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
    it('should create a service provider assignment with basic details', async () => {
      const input: CreateServiceProvider = {
        serviceId: 'svc_123',
        providerId: 'person_456',
        priceOverride: null,
        durationOverride: null,
        active: true,
      };

      const mockResponse = buildProvider();

      nock(BASE_URL)
        .post('/service-providers/bindings', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.create(input);

      expect(result.id).toBe('sp_123');
      expect(result.serviceId).toBe('svc_123');
      expect(result.providerId).toBe('person_456');
      expect(result.priceOverride).toBeNull();
      expect(result.durationOverride).toBeNull();
      expect(result.active).toBe(true);
    });

    it('should create a service provider with price override', async () => {
      const input: CreateServiceProvider = {
        serviceId: 'svc_456',
        providerId: 'person_789',
        priceOverride: 80.00,
        durationOverride: null,
        active: true,
      };

      const mockResponse = buildProvider({
        id: 'sp_456',
        serviceId: 'svc_456',
        providerId: 'person_789',
        priceOverride: 80.00,
      });

      nock(BASE_URL)
        .post('/service-providers/bindings', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.create(input);

      expect(result.priceOverride).toBe(80.00);
    });

    it('should create a service provider with duration override', async () => {
      const input: CreateServiceProvider = {
        serviceId: 'svc_789',
        providerId: 'person_123',
        priceOverride: null,
        durationOverride: 45,
        active: true,
      };

      const mockResponse = buildProvider({
        id: 'sp_789',
        serviceId: 'svc_789',
        providerId: 'person_123',
        durationOverride: 45,
      });

      nock(BASE_URL)
        .post('/service-providers/bindings', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.create(input);

      expect(result.durationOverride).toBe(45);
    });

    it('should create a service provider with both price and duration overrides', async () => {
      const input: CreateServiceProvider = {
        serviceId: 'svc_premium',
        providerId: 'person_senior',
        priceOverride: 150.00,
        durationOverride: 90,
        active: true,
      };

      const mockResponse = buildProvider({
        id: 'sp_premium',
        serviceId: 'svc_premium',
        providerId: 'person_senior',
        priceOverride: 150.00,
        durationOverride: 90,
      });

      nock(BASE_URL)
        .post('/service-providers/bindings', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.create(input);

      expect(result.priceOverride).toBe(150.00);
      expect(result.durationOverride).toBe(90);
    });

    it('should throw validation error for a non-positive duration override', async () => {
      const input: CreateServiceProvider = {
        serviceId: 'svc_123',
        providerId: 'person_456',
        priceOverride: null,
        durationOverride: 0,
        active: true,
      };

      await expect(
        client.serviceProviders.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a service provider assignment by ID', async () => {
      const mockResponse = buildProvider({ priceOverride: 75.00 });

      nock(BASE_URL)
        .get('/service-providers/bindings/sp_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.get('sp_123');

      expect(result.id).toBe('sp_123');
      expect(result.serviceId).toBe('svc_123');
      expect(result.priceOverride).toBe(75.00);
    });

    it('should throw API error when assignment not found', async () => {
      nock(BASE_URL)
        .get('/service-providers/bindings/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Service provider not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.serviceProviders.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByService', () => {
    it('should retrieve service provider assignments by service ID', async () => {
      const mockResponse = buildPage([
        buildProvider({ id: 'sp_1', serviceId: 'svc_123', providerId: 'person_1' }),
        buildProvider({ id: 'sp_2', serviceId: 'svc_123', providerId: 'person_2', priceOverride: 90.00 }),
      ]);

      nock(BASE_URL)
        .get('/service-providers/bindings/by-service/svc_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.getByService('svc_123');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(sp => sp.serviceId === 'svc_123')).toBe(true);
    });

    it('should get service providers with pagination', async () => {
      const mockResponse = buildPage([], {
        page: 2,
        pageSize: 10,
        totalCount: 15,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/service-providers/bindings/by-service/svc_456')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.getByService('svc_456', {
        page: 2,
        pageSize: 10,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  describe('getByProvider', () => {
    it('should retrieve service provider assignments by provider ID', async () => {
      const mockResponse = buildPage([
        buildProvider({ id: 'sp_1', serviceId: 'svc_haircut', providerId: 'person_456' }),
        buildProvider({ id: 'sp_2', serviceId: 'svc_color', providerId: 'person_456', durationOverride: 120 }),
      ]);

      nock(BASE_URL)
        .get('/service-providers/bindings/by-provider/person_456')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.getByProvider('person_456');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(sp => sp.providerId === 'person_456')).toBe(true);
    });

    it('should get provider services with pagination', async () => {
      const mockResponse = buildPage([], {
        page: 1,
        pageSize: 5,
        totalCount: 12,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: false,
      });

      nock(BASE_URL)
        .get('/service-providers/bindings/by-provider/person_789')
        .query({ page: '1', pageSize: '5' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.getByProvider('person_789', {
        page: 1,
        pageSize: 5,
      });

      expect(result.meta.hasNextPage).toBe(true);
    });
  });

  describe('update', () => {
    it('should update a service provider price override', async () => {
      const input: UpdateServiceProvider = {
        id: 'sp_123',
        priceOverride: 95.00,
      };

      const mockResponse = buildProvider({ priceOverride: 95.00 });

      nock(BASE_URL)
        .patch('/service-providers/bindings/sp_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.update(input);

      expect(result.priceOverride).toBe(95.00);
    });

    it('should update a service provider active status', async () => {
      const input: UpdateServiceProvider = {
        id: 'sp_456',
        active: false,
      };

      const mockResponse = buildProvider({ id: 'sp_456', active: false });

      nock(BASE_URL)
        .patch('/service-providers/bindings/sp_456', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.update(input);

      expect(result.active).toBe(false);
    });

    it('should update duration override', async () => {
      const input: UpdateServiceProvider = {
        id: 'sp_789',
        durationOverride: 60,
      };

      const mockResponse = buildProvider({ id: 'sp_789', durationOverride: 60 });

      nock(BASE_URL)
        .patch('/service-providers/bindings/sp_789', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.update(input);

      expect(result.durationOverride).toBe(60);
    });

    it('should clear an override with null', async () => {
      const input: UpdateServiceProvider = {
        id: 'sp_123',
        priceOverride: null,
      };

      const mockResponse = buildProvider();

      nock(BASE_URL)
        .patch('/service-providers/bindings/sp_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.update(input);

      expect(result.priceOverride).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete a service provider assignment', async () => {
      nock(BASE_URL)
        .delete('/service-providers/bindings/sp_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.delete('sp_123');
      expect(result).toBe(true);
    });

    it('should throw API error when assignment not found', async () => {
      nock(BASE_URL)
        .delete('/service-providers/bindings/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Service provider not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.serviceProviders.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list service provider assignments with pagination', async () => {
      const mockResponse = buildPage([
        buildProvider({ id: 'sp_1', serviceId: 'svc_1', providerId: 'person_1' }),
        buildProvider({ id: 'sp_2', serviceId: 'svc_2', providerId: 'person_2', priceOverride: 100.00 }),
      ]);

      nock(BASE_URL)
        .get('/service-providers/bindings')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
    });

    it('should list assignments with custom pagination parameters', async () => {
      const mockResponse = buildPage([], {
        page: 2,
        pageSize: 50,
        totalCount: 75,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/service-providers/bindings')
        .query({ page: '2', pageSize: '50' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.list({
        page: 2,
        pageSize: 50,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.pageSize).toBe(50);
    });
  });

  describe('createBatch', () => {
    it('should create multiple service provider assignments in batch', async () => {
      const input: CreateServiceProvider[] = [
        { serviceId: 'svc_1', providerId: 'person_1', priceOverride: null, durationOverride: null, active: true },
        { serviceId: 'svc_1', providerId: 'person_2', priceOverride: 85.00, durationOverride: null, active: true },
      ];

      const mockResponse = buildPage(
        [
          buildProvider({ id: 'sp_1', serviceId: 'svc_1', providerId: 'person_1' }),
          buildProvider({ id: 'sp_2', serviceId: 'svc_1', providerId: 'person_2', priceOverride: 85.00 }),
        ],
        { pageSize: 2 }
      );

      nock(BASE_URL)
        .post('/service-providers/bindings/batch', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceProviders.createBatch(input);

      expect(result.data).toHaveLength(2);
      expect(result.data[1].priceOverride).toBe(85.00);
    });

    it('should throw validation error when batch exceeds limit', async () => {
      const input: CreateServiceProvider[] = Array(51).fill({
        serviceId: 'svc_1',
        providerId: 'person_1',
        priceOverride: null,
        durationOverride: null,
        active: true,
      });

      await expect(
        client.serviceProviders.createBatch(input)
      ).rejects.toThrow('Batch size exceeds maximum limit of 50');
    });
  });
});
