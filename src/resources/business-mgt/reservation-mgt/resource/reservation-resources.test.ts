/**
 * @fileoverview Tests for Reservation Resources resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../../client/WiilClient';
import {
  CreateResource,
  CreateResourceCatalogBootstrapPlan,
  PaginatedResultType,
  Resource,
  ResourceCatalogBootstrapResult,
  ResourceInstanceStatus,
  ResourceReservationDurationUnit,
  ResourceType,
  ServiceDepositStrategy,
  UpdateResource,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

/** Builds a table resource shaped like the API response. */
function buildTableResource(overrides: Partial<Resource> = {}): Resource {
  return {
    id: 'resource_123',
    locationId: 'loc_123',
    resourceType: ResourceType.TABLE,
    name: 'Table 5',
    description: 'Window-side table for 4 guests',
    capacityConfig: { kind: 'range', min: 2, max: 4 },
    pricing: { kind: 'none' },
    isAvailable: true,
    location: 'Main dining area',
    amenities: ['Window view'],
    reservationDuration: 2,
    reservationDurationUnit: ResourceReservationDurationUnit.HOURS,
    checklistTemplate: [],
    createdAt: 1767200000,
    updatedAt: 1767200000,
    ...overrides,
  };
}

function buildPage(items: Resource[], page = 1, pageSize = 20): PaginatedResultType<Resource> {
  return {
    data: items,
    meta: {
      page,
      pageSize,
      totalCount: items.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: page > 1,
    },
  };
}

function apiResponse<T>(data: T) {
  return { success: true, data, metadata: { timestamp: Date.now(), version: 'v1' } };
}

describe('ReservationResourcesResource', () => {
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
    it('should create a TABLE resource without instances', async () => {
      const input: CreateResource = {
        locationId: 'loc_123',
        resourceType: ResourceType.TABLE,
        name: 'Table 5',
        description: 'Window-side table for 4 guests',
        capacityConfig: { kind: 'range', min: 2, max: 4 },
        pricing: { kind: 'none' },
        isAvailable: true,
        location: 'Main dining area',
        amenities: ['Window view'],
        reservationDuration: 2,
        reservationDurationUnit: ResourceReservationDurationUnit.HOURS,
        checklistTemplate: [],
        instances: [],
      };

      nock(BASE_URL)
        .post('/reservation-resources', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildTableResource()));

      const result = await client.reservationResources.create(input);

      expect(result.id).toBe('resource_123');
      expect(result.resourceType).toBe(ResourceType.TABLE);
      expect(result.capacityConfig).toEqual({ kind: 'range', min: 2, max: 4 });
      expect(result.pricing?.kind).toBe('none');
    });

    describe('bootstrap', () => {
      it('sends a public floor-plan bootstrap plan and parses the result', async () => {
        const plan: CreateResourceCatalogBootstrapPlan = {
          proposal: {
            catalogType: 'table',
            floorPlans: [{
              name: 'Main floor',
              description: 'Restaurant seating',
              locationId: 'loc_123',
              isActive: true,
              canvasDimensions: { width: 100, height: 100, unit: 'px' },
              capacity: 2,
              sections: [{
                name: 'Dining',
                capacity: 2,
                color: '#FFFFFF',
                isActive: true,
                sortOrder: 0,
                tables: [{
                  number: '1',
                  x: 0,
                  y: 0,
                  width: 1,
                  height: 1,
                  shape: 'square',
                  minParty: 1,
                  maxParty: 2,
                  combinableWith: [],
                }],
              }],
            }],
          },
        };
        const result: ResourceCatalogBootstrapResult = {
          categoryIds: [],
          resourceIds: [],
          resourceInstanceIds: [],
          floorPlanIds: ['floor_1'],
        };

        nock(BASE_URL)
          .post('/reservation-resources/bootstrap', plan)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(201, apiResponse(result));

        const created = await client.reservationResources.bootstrap(plan);

        expect(created.floorPlanIds).toEqual(['floor_1']);
      });
    });

    it('should create a ROOM resource with occupancy and day-of-week pricing', async () => {
      const input: CreateResource = {
        resourceType: ResourceType.ROOM,
        name: 'Deluxe King',
        description: 'Deluxe ocean view room',
        capacityConfig: { kind: 'occupancy', standard: 2, max: 3, extraFee: 25 },
        pricing: {
          kind: 'dayOfWeek',
          currency: 'USD',
          rates: { mon: 199, tue: 199, wed: 199, thu: 219, fri: 259, sat: 279, sun: 219 },
        },
        isAvailable: true,
        amenities: ['WiFi', 'Ocean view'],
        reservationDuration: 1,
        reservationDurationUnit: ResourceReservationDurationUnit.NIGHTS,
        taxRuleIds: ['tax_lodging'],
        checklistTemplate: [],
        instances: [
          { name: 'Room 101', code: '101', status: ResourceInstanceStatus.AVAILABLE, isAvailable: true },
          { name: 'Room 102', code: '102', status: ResourceInstanceStatus.AVAILABLE, isAvailable: true },
        ],
      };

      const { instances: _instances, ...resourceFields } = input;
      const mockResponse: Resource = {
        ...resourceFields,
        id: 'resource_456',
        instances: ['ri_101', 'ri_102'],
        createdAt: 1767200000,
        updatedAt: 1767200000,
      };

      nock(BASE_URL)
        .post('/reservation-resources', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(mockResponse));

      const result = await client.reservationResources.create(input);

      expect(result.resourceType).toBe(ResourceType.ROOM);
      expect(result.capacityConfig?.kind).toBe('occupancy');
      expect(result.pricing?.kind).toBe('dayOfWeek');
      expect(result.taxRuleIds).toEqual(['tax_lodging']);
      expect(result.instances).toEqual(['ri_101', 'ri_102']);
    });

    it('should create a RENTAL resource with hourly pricing and a fixed deposit', async () => {
      const input: CreateResource = {
        resourceType: ResourceType.RENTAL,
        name: 'Kayak',
        capacityConfig: { kind: 'single', value: 1, weightLimit: 120 },
        pricing: {
          kind: 'rentalHourly',
          currency: 'USD',
          pricePerHour: 25,
          minimumDurationMinutes: 60,
          maximumDurationMinutes: 480,
          incrementMinutes: 30,
        },
        depositStrategy: ServiceDepositStrategy.FIXED,
        depositValue: 100,
        taxRuleIds: ['tax_rental'],
        isAvailable: true,
        amenities: [],
        checklistTemplate: [
          { id: 'chk_paddle', label: 'Paddle included', required: true, phase: 'both' },
        ],
        instances: [{ name: 'Kayak #1', status: ResourceInstanceStatus.AVAILABLE, isAvailable: true }],
      };

      const { instances: _instances, ...resourceFields } = input;

      nock(BASE_URL)
        .post('/reservation-resources', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse({ ...resourceFields, id: 'resource_789', instances: ['ri_kayak_1'] }));

      const result = await client.reservationResources.create(input);

      expect(result.resourceType).toBe(ResourceType.RENTAL);
      expect(result.pricing?.kind).toBe('rentalHourly');
      expect(result.depositStrategy).toBe(ServiceDepositStrategy.FIXED);
      expect(result.depositValue).toBe(100);
      expect(result.checklistTemplate[0].phase).toBe('both');
    });

    it('should create a RENTAL resource with fixed-option pricing and a percentage deposit', async () => {
      const input: CreateResource = {
        resourceType: ResourceType.RENTAL,
        name: 'Jet Ski',
        capacityConfig: { kind: 'single', value: 2 },
        pricing: {
          kind: 'rentalFixed',
          currency: 'USD',
          options: [
            { id: 'opt_hour', name: '1 Hour', durationMinutes: 60, price: 120, sortOrder: 0 },
            { id: 'opt_half_day', name: 'Half Day', durationMinutes: 240, price: 299.99, sortOrder: 1 },
          ],
        },
        depositStrategy: ServiceDepositStrategy.PERCENTAGE,
        depositValue: 25,
        isAvailable: true,
        amenities: [],
        checklistTemplate: [],
        instances: [{ name: 'Jet Ski A', status: ResourceInstanceStatus.AVAILABLE, isAvailable: true }],
      };

      const { instances: _instances, ...resourceFields } = input;

      nock(BASE_URL)
        .post('/reservation-resources', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse({ ...resourceFields, id: 'resource_jetski', instances: ['ri_jetski_a'] }));

      const result = await client.reservationResources.create(input);

      expect(result.pricing?.kind).toBe('rentalFixed');
      expect(result.depositStrategy).toBe(ServiceDepositStrategy.PERCENTAGE);
      expect(result.depositValue).toBe(25);
    });

    it('should reject a non-table resource without instances', async () => {
      const input: CreateResource = {
        resourceType: ResourceType.ROOM,
        name: 'Standard Queen',
        capacityConfig: { kind: 'occupancy', standard: 2, max: 2 },
        isAvailable: true,
        amenities: [],
        checklistTemplate: [],
        instances: [],
      };

      await expect(client.reservationResources.create(input)).rejects.toThrow(WiilValidationError);
    });

    it('should reject a pricing mode that does not match the resource type', async () => {
      const input: CreateResource = {
        resourceType: ResourceType.TABLE,
        name: 'Table 9',
        capacityConfig: { kind: 'range', min: 2, max: 4 },
        pricing: {
          kind: 'rentalHourly',
          pricePerHour: 10,
          minimumDurationMinutes: 60,
          incrementMinutes: 30,
        },
        isAvailable: true,
        amenities: [],
        checklistTemplate: [],
        instances: [],
      };

      await expect(client.reservationResources.create(input)).rejects.toThrow(WiilValidationError);
    });

    it('should reject a percentage deposit above 100', async () => {
      const input: CreateResource = {
        resourceType: ResourceType.RENTAL,
        name: 'Paddleboard',
        capacityConfig: { kind: 'single', value: 1 },
        depositStrategy: ServiceDepositStrategy.PERCENTAGE,
        depositValue: 150,
        isAvailable: true,
        amenities: [],
        checklistTemplate: [],
        instances: [{ name: 'Board 1', status: ResourceInstanceStatus.AVAILABLE, isAvailable: true }],
      };

      await expect(client.reservationResources.create(input)).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a resource by ID', async () => {
      nock(BASE_URL)
        .get('/reservation-resources/resource_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildTableResource()));

      const result = await client.reservationResources.get('resource_123');

      expect(result.id).toBe('resource_123');
      expect(result.name).toBe('Table 5');
    });

    it('should throw API error when resource not found', async () => {
      nock(BASE_URL)
        .get('/reservation-resources/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Resource not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(client.reservationResources.get('invalid_id')).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByType', () => {
    it('should retrieve resources by type', async () => {
      nock(BASE_URL)
        .get(`/reservation-resources/by-type/${ResourceType.TABLE}`)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([
          buildTableResource(),
          buildTableResource({ id: 'resource_124', name: 'Table 6' }),
        ])));

      const result = await client.reservationResources.getByType(ResourceType.TABLE);

      expect(result.data).toHaveLength(2);
      expect(result.data.every(r => r.resourceType === ResourceType.TABLE)).toBe(true);
    });

    it('should get resources by type with pagination', async () => {
      nock(BASE_URL)
        .get(`/reservation-resources/by-type/${ResourceType.ROOM}`)
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 2, 10)));

      const result = await client.reservationResources.getByType(ResourceType.ROOM, { page: 2, pageSize: 10 });

      expect(result.meta.page).toBe(2);
    });
  });

  describe('update', () => {
    it('should send the update to the collection path with the id in the body', async () => {
      const updateData: UpdateResource = {
        id: 'resource_123',
        name: 'Table 5 (VIP)',
        description: 'Expanded VIP table',
        isAvailable: true,
      };

      nock(BASE_URL)
        .patch('/reservation-resources', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildTableResource({ name: 'Table 5 (VIP)', description: 'Expanded VIP table' })));

      const result = await client.reservationResources.update(updateData);

      expect(result.name).toBe('Table 5 (VIP)');
      expect(result.description).toBe('Expanded VIP table');
    });

    it('should update the deposit and tax rules', async () => {
      const updateData: UpdateResource = {
        id: 'resource_789',
        depositStrategy: ServiceDepositStrategy.PERCENTAGE,
        depositValue: 20,
        taxRuleIds: ['tax_rental', 'tax_city'],
      };

      nock(BASE_URL)
        .patch('/reservation-resources', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildTableResource({
          id: 'resource_789',
          resourceType: ResourceType.RENTAL,
          capacityConfig: { kind: 'single', value: 1 },
          pricing: null,
          depositStrategy: ServiceDepositStrategy.PERCENTAGE,
          depositValue: 20,
          taxRuleIds: ['tax_rental', 'tax_city'],
        })));

      const result = await client.reservationResources.update(updateData);

      expect(result.depositValue).toBe(20);
      expect(result.taxRuleIds).toEqual(['tax_rental', 'tax_city']);
    });

    it('should update room pricing when the resource type is supplied', async () => {
      const updateData: UpdateResource = {
        id: 'resource_456',
        resourceType: ResourceType.ROOM,
        pricing: {
          kind: 'dayOfWeek',
          currency: 'USD',
          rates: { mon: 209, tue: 209, wed: 209, thu: 229, fri: 269, sat: 289, sun: 229 },
        },
      };

      nock(BASE_URL)
        .patch('/reservation-resources', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildTableResource({
          id: 'resource_456',
          resourceType: ResourceType.ROOM,
          capacityConfig: { kind: 'occupancy', standard: 2, max: 3 },
          pricing: updateData.pricing,
        })));

      const result = await client.reservationResources.update(updateData);

      expect(result.pricing?.kind).toBe('dayOfWeek');
    });

    it('should apply the mode rules on update', async () => {
      await expect(
        client.reservationResources.update({
          id: 'resource_456',
          resourceType: ResourceType.ROOM,
          capacityConfig: { kind: 'range', min: 1, max: 2 },
        })
      ).rejects.toThrow(WiilValidationError);
    });

    it('should reject a percentage deposit above 100 on update', async () => {
      await expect(
        client.reservationResources.update({
          id: 'resource_789',
          depositStrategy: ServiceDepositStrategy.PERCENTAGE,
          depositValue: 101,
        })
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('delete', () => {
    it('should delete a resource', async () => {
      nock(BASE_URL)
        .delete('/reservation-resources/resource_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(true));

      const result = await client.reservationResources.delete('resource_123');

      expect(result).toBe(true);
    });

    it('should throw API error when resource not found', async () => {
      nock(BASE_URL)
        .delete('/reservation-resources/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Resource not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(client.reservationResources.delete('invalid_id')).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list resources', async () => {
      nock(BASE_URL)
        .get('/reservation-resources')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([
          buildTableResource(),
          buildTableResource({
            id: 'resource_456',
            resourceType: ResourceType.ROOM,
            capacityConfig: { kind: 'occupancy', standard: 2, max: 3 },
            pricing: null,
          }),
        ])));

      const result = await client.reservationResources.list();

      expect(result.data).toHaveLength(2);
      expect(result.data[1].resourceType).toBe(ResourceType.ROOM);
    });

    it('should list resources with custom pagination parameters', async () => {
      nock(BASE_URL)
        .get('/reservation-resources')
        .query({ page: '3', pageSize: '25' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 3, 25)));

      const result = await client.reservationResources.list({ page: 3, pageSize: 25 });

      expect(result.meta.page).toBe(3);
    });
  });

  describe('createBatch', () => {
    it('should create multiple resources in batch', async () => {
      const input: CreateResource[] = [
        {
          resourceType: ResourceType.TABLE,
          name: 'Table 1',
          capacityConfig: { kind: 'range', min: 1, max: 4 },
          pricing: { kind: 'none' },
          isAvailable: true,
          amenities: [],
          checklistTemplate: [],
          instances: [],
        },
        {
          resourceType: ResourceType.TABLE,
          name: 'Table 2',
          capacityConfig: { kind: 'range', min: 2, max: 6 },
          pricing: { kind: 'none' },
          isAvailable: true,
          amenities: [],
          checklistTemplate: [],
          instances: [],
        },
      ];

      nock(BASE_URL)
        .post('/reservation-resources/batch', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([
          buildTableResource({ id: 'resource_1', name: 'Table 1' }),
          buildTableResource({ id: 'resource_2', name: 'Table 2' }),
        ])));

      const result = await client.reservationResources.createBatch(input);

      expect(result.data).toHaveLength(2);
    });

    it('should reject a batch with an invalid item', async () => {
      const input: CreateResource[] = [
        {
          resourceType: ResourceType.TABLE,
          name: 'Table 1',
          capacityConfig: { kind: 'range', min: 4, max: 2 },
          isAvailable: true,
          amenities: [],
          checklistTemplate: [],
          instances: [],
        },
      ];

      await expect(client.reservationResources.createBatch(input)).rejects.toThrow(
        'Validation failed for item at index 0'
      );
    });
  });
});
