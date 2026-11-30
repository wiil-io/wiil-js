/**
 * @fileoverview Tests for Service Persons resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  ServicePerson,
  CreateServicePerson,
  UpdateServicePerson,
  PaginatedResultType,
  WeeklySchedule,
  BusinessIntegrationProvider,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';
const TIMESTAMP = 1735689600;

const WORKING_HOURS: WeeklySchedule = {
  '1': { isOpen: true, startTime: '09:00', endTime: '17:00', breakTimes: [{ start: '12:00', end: '13:00' }] },
  '2': { isOpen: true, startTime: '09:00', endTime: '17:00' },
  '0': { isOpen: false, startTime: '00:00', endTime: '00:00' },
};

/**
 * Builds a service person shaped like the API response.
 */
function buildPerson(overrides: Partial<ServicePerson> = {}): ServicePerson {
  return {
    id: 'person_123',
    name: 'Jane Smith',
    bookableOnline: true,
    bookableByStaff: true,
    isActive: true,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

function buildPage(
  data: ServicePerson[],
  meta: Partial<PaginatedResultType<ServicePerson>['meta']> = {}
): PaginatedResultType<ServicePerson> {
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

describe('ServicePersonsResource', () => {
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
    it('should create a service person with basic details', async () => {
      const input: CreateServicePerson = {
        name: 'Jane Smith',
        description: 'Senior Hair Stylist',
        bookableOnline: true,
        bookableByStaff: true,
        isActive: true,
      };

      const mockResponse = buildPerson({ description: 'Senior Hair Stylist' });

      nock(BASE_URL)
        .post('/service-providers/persons', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.create(input);

      expect(result.id).toBe('person_123');
      expect(result.name).toBe('Jane Smith');
      expect(result.description).toBe('Senior Hair Stylist');
      expect(result.bookableOnline).toBe(true);
      expect(result.bookableByStaff).toBe(true);
    });

    it('should create a service person with location and commission', async () => {
      const input: CreateServicePerson = {
        name: 'John Doe',
        description: 'Massage Therapist',
        locationId: 'loc_123',
        commissionPercent: 35,
        bookableOnline: true,
        bookableByStaff: true,
        isActive: true,
      };

      const mockResponse = buildPerson({
        id: 'person_456',
        name: 'John Doe',
        description: 'Massage Therapist',
        locationId: 'loc_123',
        commissionPercent: 35,
      });

      nock(BASE_URL)
        .post('/service-providers/persons', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.create(input);

      expect(result.id).toBe('person_456');
      expect(result.locationId).toBe('loc_123');
      expect(result.commissionPercent).toBe(35);
    });

    it('should create a service person with skills and user account', async () => {
      const input: CreateServicePerson = {
        name: 'Sarah Johnson',
        userAccountId: 'user_789',
        skills: ['massage', 'aromatherapy', 'reflexology'],
        avatar: 'https://example.com/sarah.jpg',
        scheduleId: 'schedule_123',
        bookableOnline: true,
        bookableByStaff: true,
        isActive: true,
      };

      const mockResponse = buildPerson({
        id: 'person_789',
        name: 'Sarah Johnson',
        userAccountId: 'user_789',
        skills: ['massage', 'aromatherapy', 'reflexology'],
        avatar: 'https://example.com/sarah.jpg',
        scheduleId: 'schedule_123',
      });

      nock(BASE_URL)
        .post('/service-providers/persons', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.create(input);

      expect(result.skills).toHaveLength(3);
      expect(result.userAccountId).toBe('user_789');
      expect(result.avatar).toBe('https://example.com/sarah.jpg');
      expect(result.scheduleId).toBe('schedule_123');
    });

    it('should create a service person with working hours', async () => {
      const input: CreateServicePerson = {
        name: 'Alex Stylist',
        workingHours: WORKING_HOURS,
        bookableOnline: true,
        bookableByStaff: true,
        isActive: true,
      };

      const mockResponse = buildPerson({
        id: 'person_hours',
        name: 'Alex Stylist',
        workingHours: WORKING_HOURS,
      });

      nock(BASE_URL)
        .post('/service-providers/persons', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.create(input);

      expect(result.workingHours).toEqual(WORKING_HOURS);
      expect(result.workingHours?.['1'].breakTimes).toHaveLength(1);
      expect(result.workingHours?.['0'].isOpen).toBe(false);
    });

    it('should create a service person with catalog visibility and channel mappings', async () => {
      const input: CreateServicePerson = {
        name: 'Alex Stylist',
        showInCatalog: true,
        channelMappings: [
          {
            businessIntegrationConfigurationId: 'bic_1',
            businessIntegrationProvider: BusinessIntegrationProvider.SQUARE,
            externalServicePersonId: 'sq_tm_5',
          },
        ],
        bookableOnline: true,
        bookableByStaff: true,
        isActive: true,
      };

      const mockResponse = buildPerson({
        id: 'person_mapped',
        name: 'Alex Stylist',
        showInCatalog: true,
        channelMappings: input.channelMappings,
      });

      nock(BASE_URL)
        .post('/service-providers/persons', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.create(input);

      expect(result.showInCatalog).toBe(true);
      expect(result.channelMappings).toHaveLength(1);
      expect(result.channelMappings![0].externalServicePersonId).toBe('sq_tm_5');
    });

    it('should create a service person with staff-only booking', async () => {
      const input: CreateServicePerson = {
        name: 'Back Office Staff',
        bookableOnline: false,
        bookableByStaff: true,
        isActive: true,
      };

      const mockResponse = buildPerson({
        id: 'person_staff',
        name: 'Back Office Staff',
        bookableOnline: false,
      });

      nock(BASE_URL)
        .post('/service-providers/persons', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.create(input);

      expect(result.bookableOnline).toBe(false);
      expect(result.bookableByStaff).toBe(true);
    });

    it('should throw validation error for an out-of-range commission percentage', async () => {
      const input: CreateServicePerson = {
        name: 'Invalid Commission',
        commissionPercent: 150,
        bookableOnline: true,
        bookableByStaff: true,
        isActive: true,
      };

      await expect(
        client.servicePersons.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a service person by ID', async () => {
      const mockResponse = buildPerson({
        description: 'Senior Hair Stylist',
        commissionPercent: 40,
        workingHours: WORKING_HOURS,
      });

      nock(BASE_URL)
        .get('/service-providers/persons/person_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.get('person_123');

      expect(result.id).toBe('person_123');
      expect(result.name).toBe('Jane Smith');
      expect(result.commissionPercent).toBe(40);
      expect(result.workingHours).toEqual(WORKING_HOURS);
    });

    it('should throw API error when person not found', async () => {
      nock(BASE_URL)
        .get('/service-providers/persons/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Service person not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.servicePersons.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByAccount', () => {
    it('should retrieve a service person by account ID', async () => {
      nock(BASE_URL)
        .get('/service-providers/persons/by-account/account_123')
        .reply(200, {
          success: true,
          data: buildPerson({ userAccountId: 'account_123' }),
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.getByAccount('account_123');

      expect(result?.userAccountId).toBe('account_123');
    });

    it('should return null when the account has no service person', async () => {
      nock(BASE_URL)
        .get('/service-providers/persons/by-account/account_456')
        .reply(200, {
          success: true,
          data: null,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(client.servicePersons.getByAccount('account_456')).resolves.toBeNull();
    });
  });

  describe('getByLocation', () => {
    it('should retrieve service persons by location ID', async () => {
      const mockResponse = buildPage([
        buildPerson({ id: 'person_1', name: 'Jane Smith', locationId: 'loc_123' }),
        buildPerson({ id: 'person_2', name: 'John Doe', locationId: 'loc_123' }),
      ]);

      nock(BASE_URL)
        .get('/service-providers/persons/by-location/loc_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.getByLocation('loc_123');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(p => p.locationId === 'loc_123')).toBe(true);
    });

    it('should get location persons with pagination', async () => {
      const mockResponse = buildPage([], {
        page: 2,
        pageSize: 10,
        totalCount: 25,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/service-providers/persons/by-location/loc_456')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.getByLocation('loc_456', {
        page: 2,
        pageSize: 10,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.hasNextPage).toBe(true);
    });
  });

  describe('update', () => {
    it('should update a service person name and description', async () => {
      const input: UpdateServicePerson = {
        id: 'person_123',
        name: 'Jane Smith-Wilson',
        description: 'Lead Hair Stylist',
      };

      const mockResponse = buildPerson({
        name: 'Jane Smith-Wilson',
        description: 'Lead Hair Stylist',
      });

      nock(BASE_URL)
        .patch('/service-providers/persons/person_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.update(input);

      expect(result.name).toBe('Jane Smith-Wilson');
      expect(result.description).toBe('Lead Hair Stylist');
    });

    it('should update commission percentage and booking settings', async () => {
      const input: UpdateServicePerson = {
        id: 'person_456',
        commissionPercent: 45,
        bookableOnline: false,
      };

      const mockResponse = buildPerson({
        id: 'person_456',
        name: 'John Doe',
        commissionPercent: 45,
        bookableOnline: false,
      });

      nock(BASE_URL)
        .patch('/service-providers/persons/person_456', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.update(input);

      expect(result.commissionPercent).toBe(45);
      expect(result.bookableOnline).toBe(false);
    });

    it('should replace working hours with the complete new schedule', async () => {
      const newHours: WeeklySchedule = {
        '3': { isOpen: true, startTime: '10:00', endTime: '18:00' },
      };
      const input: UpdateServicePerson = {
        id: 'person_123',
        workingHours: newHours,
      };

      const mockResponse = buildPerson({ workingHours: newHours });

      nock(BASE_URL)
        .patch('/service-providers/persons/person_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.update(input);

      expect(result.workingHours).toEqual(newHours);
    });

    it('should clear working hours with null', async () => {
      const input: UpdateServicePerson = {
        id: 'person_123',
        workingHours: null,
      };

      const mockResponse = buildPerson({ workingHours: null });

      nock(BASE_URL)
        .patch('/service-providers/persons/person_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.update(input);

      expect(result.workingHours).toBeNull();
    });

    it('should deactivate a service person', async () => {
      const input: UpdateServicePerson = {
        id: 'person_789',
        isActive: false,
      };

      const mockResponse = buildPerson({
        id: 'person_789',
        name: 'Former Employee',
        bookableOnline: false,
        bookableByStaff: false,
        isActive: false,
      });

      nock(BASE_URL)
        .patch('/service-providers/persons/person_789', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.update(input);

      expect(result.isActive).toBe(false);
    });
  });

  describe('delete', () => {
    it('should delete a service person', async () => {
      nock(BASE_URL)
        .delete('/service-providers/persons/person_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.delete('person_123');
      expect(result).toBe(true);
    });

    it('should throw API error when person not found', async () => {
      nock(BASE_URL)
        .delete('/service-providers/persons/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Service person not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.servicePersons.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list service persons with pagination', async () => {
      const mockResponse = buildPage([
        buildPerson({ id: 'person_1', name: 'Jane Smith' }),
        buildPerson({ id: 'person_2', name: 'John Doe' }),
      ]);

      nock(BASE_URL)
        .get('/service-providers/persons')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
      expect(result.data[0].name).toBe('Jane Smith');
      expect(result.data[1].name).toBe('John Doe');
    });

    it('should list persons with custom pagination parameters', async () => {
      const mockResponse = buildPage([], {
        page: 3,
        pageSize: 15,
        totalCount: 50,
        totalPages: 4,
        hasNextPage: true,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/service-providers/persons')
        .query({ page: '3', pageSize: '15' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.list({
        page: 3,
        pageSize: 15,
      });

      expect(result.meta.page).toBe(3);
      expect(result.meta.pageSize).toBe(15);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  describe('createBatch', () => {
    it('should create multiple service persons in batch', async () => {
      const input: CreateServicePerson[] = [
        { name: 'Jane Smith', bookableOnline: true, bookableByStaff: true, isActive: true },
        { name: 'John Doe', bookableOnline: true, bookableByStaff: true, isActive: true },
      ];

      const mockResponse = buildPage(
        [
          buildPerson({ id: 'person_1', name: 'Jane Smith' }),
          buildPerson({ id: 'person_2', name: 'John Doe' }),
        ],
        { pageSize: 2 }
      );

      nock(BASE_URL)
        .post('/service-providers/persons/batch', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePersons.createBatch(input);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('Jane Smith');
      expect(result.data[1].name).toBe('John Doe');
    });

    it('should throw validation error when batch exceeds limit', async () => {
      const input: CreateServicePerson[] = Array(51).fill({
        name: 'Test Person',
        bookableOnline: true,
        bookableByStaff: true,
        isActive: true,
      });

      await expect(
        client.servicePersons.createBatch(input)
      ).rejects.toThrow('Batch size exceeds maximum limit of 50');
    });

    it('should throw validation error for an invalid item', async () => {
      const input: CreateServicePerson[] = [
        { name: 'Valid Person', bookableOnline: true, bookableByStaff: true, isActive: true },
        { name: 'Invalid Person', commissionPercent: -5, bookableOnline: true, bookableByStaff: true, isActive: true },
      ];

      await expect(
        client.servicePersons.createBatch(input)
      ).rejects.toThrow('Validation failed for item at index 1');
    });
  });
});
