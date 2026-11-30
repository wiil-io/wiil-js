/**
 * @fileoverview Tests for Business Locations resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  BusinessLocation,
  CreateBusinessLocation,
  PaginatedResultType,
  UpdateBusinessLocation,
  WeeklySchedule,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

/** Weekly hours keyed by day index (0 = Sunday through 6 = Saturday). */
const BUSINESS_HOURS: WeeklySchedule = {
  '0': { isOpen: false, startTime: '00:00', endTime: '00:00' },
  '1': {
    isOpen: true,
    startTime: '09:00',
    endTime: '17:00',
    breakTimes: [{ start: '12:00', end: '12:30' }],
  },
  '2': { isOpen: true, startTime: '09:00', endTime: '17:00' },
  '3': { isOpen: true, startTime: '09:00', endTime: '17:00' },
  '4': { isOpen: true, startTime: '09:00', endTime: '17:00' },
  '5': { isOpen: true, startTime: '09:00', endTime: '17:00' },
  '6': { isOpen: false, startTime: '00:00', endTime: '00:00' },
};

/** Builds a business location shaped like the API response. */
function buildLocation(overrides: Partial<BusinessLocation> = {}): BusinessLocation {
  return {
    id: 'loc_123',
    name: 'Downtown Branch',
    code: 'DT001',
    isPrimary: false,
    isActive: true,
    isVerified: false,
    timezone: 'America/New_York',
    businessHours: BUSINESS_HOURS,
    phoneNumber: '+15551234567',
    email: 'downtown@example.com',
    address: {
      street: '123 Main St',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'US',
    },
    coordinates: { latitude: 40.75, longitude: -73.99 },
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    ...overrides,
  };
}

function buildPage(items: BusinessLocation[], pageSize = 20): PaginatedResultType<BusinessLocation> {
  return {
    data: items,
    meta: {
      page: 1,
      pageSize,
      totalCount: items.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

function apiResponse<T>(data: T) {
  return { success: true, data, metadata: { timestamp: Date.now(), version: 'v1' } };
}

describe('BusinessLocationsResource', () => {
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
    it('should create a new business location', async () => {
      const input: CreateBusinessLocation = {
        name: 'Downtown Branch',
        code: 'DT001',
        isPrimary: false,
        isActive: true,
        timezone: 'America/New_York',
        businessHours: BUSINESS_HOURS,
        phoneNumber: '+15551234567',
        email: 'downtown@example.com',
        address: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        coordinates: { latitude: 40.75, longitude: -73.99 },
      };

      nock(BASE_URL)
        .post('/business-locations', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildLocation()));

      const result = await client.businessLocations.create(input);

      expect(result.id).toBe('loc_123');
      expect(result.name).toBe('Downtown Branch');
      expect(result.code).toBe('DT001');
      expect(result.isActive).toBe(true);
      expect(result.isPrimary).toBe(false);
      expect(result.isVerified).toBe(false);
    });

    it('should create a primary location with appointment and check-in settings', async () => {
      const input: CreateBusinessLocation = {
        name: 'Main Office',
        code: 'HQ001',
        isPrimary: true,
        isActive: true,
        timezone: 'America/Los_Angeles',
        businessHours: BUSINESS_HOURS,
        appointmentSettings: {
          customerActivityPolicy: {
            creationLimits: [{ maxCount: 2, windowMinutes: 60 }],
            maxOutstanding: 2,
          },
          minAdvanceMinutes: 30,
          maxAdvanceDays: 60,
          allowSameDayAppointment: true,
          appointmentBuffer: 0,
          autoConfirmAppointments: true,
          requireDeposit: false,
        },
        checkInSettings: {
          selfCheckInEnabled: true,
          selfCheckInRadiusMeters: 150,
        },
      };

      const mockResponse = buildLocation({
        id: 'loc_456',
        name: 'Main Office',
        code: 'HQ001',
        isPrimary: true,
        timezone: 'America/Los_Angeles',
        appointmentSettings: { ...input.appointmentSettings!, externalMaster: null },
        checkInSettings: input.checkInSettings,
      });

      nock(BASE_URL)
        .post('/business-locations', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(mockResponse));

      const result = await client.businessLocations.create(input);

      expect(result.id).toBe('loc_456');
      expect(result.isPrimary).toBe(true);
      expect(result.appointmentSettings?.appointmentBuffer).toBe(0);
      expect(result.checkInSettings?.selfCheckInEnabled).toBe(true);
      expect(result.checkInSettings?.selfCheckInRadiusMeters).toBe(150);
    });

    it('should reject an out-of-range self check-in radius', async () => {
      const input: CreateBusinessLocation = {
        name: 'Gym',
        isPrimary: false,
        isActive: true,
        businessHours: BUSINESS_HOURS,
        checkInSettings: { selfCheckInEnabled: true, selfCheckInRadiusMeters: 10 },
      };

      await expect(client.businessLocations.create(input)).rejects.toThrow(WiilValidationError);
    });

    it('should reject a business hours key that is not a day index', async () => {
      const input = {
        name: 'Downtown Branch',
        isPrimary: false,
        isActive: true,
        businessHours: { monday: { isOpen: true, startTime: '09:00', endTime: '17:00' } },
      } as CreateBusinessLocation;

      await expect(client.businessLocations.create(input)).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a business location by ID', async () => {
      nock(BASE_URL)
        .get('/business-locations/loc_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildLocation()));

      const result = await client.businessLocations.get('loc_123');

      expect(result.id).toBe('loc_123');
      expect(result.name).toBe('Downtown Branch');
      expect(result.businessHours['1'].breakTimes).toHaveLength(1);
    });

    it('should throw API error when business location not found', async () => {
      nock(BASE_URL)
        .get('/business-locations/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Business location not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.businessLocations.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByCode', () => {
    it('should retrieve a business location by code', async () => {
      nock(BASE_URL)
        .get('/business-locations/code/DT001')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildLocation()));

      const result = await client.businessLocations.getByCode('DT001');

      expect(result?.code).toBe('DT001');
      expect(result?.name).toBe('Downtown Branch');
    });

    it('should return null when business location not found by code', async () => {
      nock(BASE_URL)
        .get('/business-locations/code/UNKNOWN')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(null));

      const result = await client.businessLocations.getByCode('UNKNOWN');
      expect(result).toBeNull();
    });
  });

  describe('getPrimary', () => {
    it('should retrieve the primary business location', async () => {
      nock(BASE_URL)
        .get('/business-locations/primary')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildLocation({ id: 'loc_primary', name: 'Headquarters', isPrimary: true })));

      const result = await client.businessLocations.getPrimary();

      expect(result?.isPrimary).toBe(true);
      expect(result?.name).toBe('Headquarters');
    });

    it('should return null when no primary location exists', async () => {
      nock(BASE_URL)
        .get('/business-locations/primary')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(null));

      const result = await client.businessLocations.getPrimary();
      expect(result).toBeNull();
    });
  });

  describe('getActive', () => {
    it('should retrieve active business locations', async () => {
      const mockResponse = buildPage([
        buildLocation({ id: 'loc_1', name: 'Store A', isPrimary: true }),
        buildLocation({ id: 'loc_2', name: 'Store B' }),
      ]);

      nock(BASE_URL)
        .get('/business-locations/active')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(mockResponse));

      const result = await client.businessLocations.getActive();

      expect(result.data).toHaveLength(2);
      expect(result.data.every(loc => loc.isActive)).toBe(true);
    });

    it('should pass pagination parameters', async () => {
      nock(BASE_URL)
        .get('/business-locations/active')
        .query({ page: '2', pageSize: '5' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 5)));

      const result = await client.businessLocations.getActive({ page: 2, pageSize: 5 });

      expect(result.data).toHaveLength(0);
    });
  });

  describe('update', () => {
    it('should update a business location', async () => {
      const updateData: UpdateBusinessLocation = {
        id: 'loc_123',
        name: 'Updated Downtown Branch',
        phoneNumber: '+15559876543',
      };

      nock(BASE_URL)
        .patch('/business-locations/loc_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildLocation({ name: 'Updated Downtown Branch', phoneNumber: '+15559876543' })));

      const result = await client.businessLocations.update(updateData);

      expect(result.name).toBe('Updated Downtown Branch');
      expect(result.phoneNumber).toBe('+15559876543');
    });

    it('should deactivate a location', async () => {
      const updateData: UpdateBusinessLocation = {
        id: 'loc_123',
        isActive: false,
      };

      nock(BASE_URL)
        .patch('/business-locations/loc_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildLocation({ isActive: false })));

      const result = await client.businessLocations.update(updateData);

      expect(result.isActive).toBe(false);
    });

    it('should send only the supplied appointment and check-in settings fields', async () => {
      const updateData: UpdateBusinessLocation = {
        id: 'loc_123',
        appointmentSettings: { appointmentBuffer: 15 },
        checkInSettings: { selfCheckInEnabled: true },
      };

      nock(BASE_URL)
        .patch('/business-locations/loc_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildLocation({
          checkInSettings: { selfCheckInEnabled: true, selfCheckInRadiusMeters: 150 },
        })));

      const result = await client.businessLocations.update(updateData);

      expect(result.checkInSettings?.selfCheckInEnabled).toBe(true);
    });
  });

  describe('delete', () => {
    it('should delete a business location', async () => {
      nock(BASE_URL)
        .delete('/business-locations/loc_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(true));

      const result = await client.businessLocations.delete('loc_123');
      expect(result).toBe(true);
    });

    it('should throw API error when business location not found', async () => {
      nock(BASE_URL)
        .delete('/business-locations/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Business location not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.businessLocations.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list business locations', async () => {
      const mockResponse = buildPage([
        buildLocation({ id: 'loc_1', name: 'Store A', isPrimary: true }),
        buildLocation({ id: 'loc_2', name: 'Store B' }),
        buildLocation({ id: 'loc_3', name: 'Store C', isActive: false }),
      ]);

      nock(BASE_URL)
        .get('/business-locations')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(mockResponse));

      const result = await client.businessLocations.list();

      expect(result.data).toHaveLength(3);
      expect(result.meta.totalCount).toBe(3);
      expect(result.data[0].name).toBe('Store A');
      expect(result.data[2].isActive).toBe(false);
    });

    it('should list business locations with pagination', async () => {
      nock(BASE_URL)
        .get('/business-locations')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 10)));

      const result = await client.businessLocations.list({ page: 2, pageSize: 10 });

      expect(result.data).toHaveLength(0);
    });
  });

  describe('createBatch', () => {
    it('should create multiple business locations in batch', async () => {
      const inputData: CreateBusinessLocation[] = [
        {
          name: 'North Store',
          code: 'NS',
          isPrimary: false,
          isActive: true,
          timezone: 'America/Chicago',
          businessHours: BUSINESS_HOURS,
        },
        {
          name: 'South Store',
          code: 'SS',
          isPrimary: false,
          isActive: true,
          timezone: 'America/Chicago',
          businessHours: BUSINESS_HOURS,
        },
      ];

      const mockResponse = buildPage([
        buildLocation({ id: 'loc_1', name: 'North Store', code: 'NS' }),
        buildLocation({ id: 'loc_2', name: 'South Store', code: 'SS' }),
      ], 2);

      nock(BASE_URL)
        .post('/business-locations/batch', inputData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(mockResponse));

      const result = await client.businessLocations.createBatch(inputData);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('North Store');
      expect(result.data[1].name).toBe('South Store');
    });

    it('should reject a batch that exceeds the limit', async () => {
      const item: CreateBusinessLocation = {
        name: 'Store',
        isPrimary: false,
        isActive: true,
        businessHours: BUSINESS_HOURS,
      };

      await expect(
        client.businessLocations.createBatch(Array.from({ length: 51 }, () => item))
      ).rejects.toThrow(WiilValidationError);
    });

    it('should reject a batch with an invalid item', async () => {
      const items = [
        { name: 'Store', isPrimary: false, isActive: true, businessHours: BUSINESS_HOURS },
        { name: '', isPrimary: false, isActive: true, businessHours: BUSINESS_HOURS },
      ] as CreateBusinessLocation[];

      await expect(client.businessLocations.createBatch(items)).rejects.toThrow(
        'Validation failed for item at index 1'
      );
    });
  });
});
