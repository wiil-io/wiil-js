/**
 * @fileoverview Tests for Service Appointments resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  ServiceAppointment,
  CreateServiceAppointment,
  UpdateServiceAppointment,
  ServiceSlotQueryResponse,
  PaginatedResultType,
  AppointmentStatus,
  CalendarProvider,
  PaymentStatus,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';
const TIMESTAMP = 1735689600;
const START_TIME = 1735725600;
const HOUR = 60 * 60;

/**
 * Builds a service appointment create payload with the schema defaults made explicit.
 * Timestamps are Unix seconds.
 */
function buildCreateInput(overrides: Partial<CreateServiceAppointment> = {}): CreateServiceAppointment {
  return {
    paymentLinkRequested: false,
    businessServiceId: 'service_123',
    customerId: 'cust_456',
    startTime: START_TIME,
    endTime: START_TIME + HOUR,
    duration: 60,
    totalPrice: 79.99,
    depositPaid: 0,
    status: AppointmentStatus.PENDING,
    ...overrides,
  };
}

/**
 * Builds a service appointment shaped like the API response.
 */
function buildAppointment(overrides: Partial<ServiceAppointment> = {}): ServiceAppointment {
  return {
    id: 'appointment_123',
    ...buildCreateInput(),
    paymentStatus: PaymentStatus.PENDING,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

function buildPage(
  data: ServiceAppointment[],
  meta: Partial<PaginatedResultType<ServiceAppointment>['meta']> = {}
): PaginatedResultType<ServiceAppointment> {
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

function buildSlotResponse(overrides: Partial<ServiceSlotQueryResponse> = {}): ServiceSlotQueryResponse {
  return {
    localDate: '2025-01-01',
    timezone: 'America/New_York',
    generatedAt: 1735700000,
    availabilityId: 'avail_123',
    slots: [
      {
        providerId: 'person_123',
        serviceProviderId: 'sp_123',
        locationId: 'loc_123',
        startTimeOfDay: '9:00 AM',
        startMinuteOfDay: 540,
        endMinuteOfDay: 585,
        startTimeUtcSec: 1735740000,
        endTimeUtcSec: 1735742700,
        durationMinutes: 45,
        priceQuote: 45.0,
      },
    ],
    ...overrides,
  };
}

describe('ServiceAppointmentsResource', () => {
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
    it('should create a service appointment with basic details', async () => {
      const input = buildCreateInput();

      const mockResponse = buildAppointment();

      nock(BASE_URL)
        .post('/service-appointments', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.create(input);

      expect(result.id).toBe('appointment_123');
      expect(result.businessServiceId).toBe('service_123');
      expect(result.customerId).toBe('cust_456');
      expect(result.duration).toBe(60);
      expect(result.totalPrice).toBe(79.99);
      expect(result.paymentStatus).toBe(PaymentStatus.PENDING);
    });

    it('should create an appointment with deposit and assigned service person', async () => {
      const input = buildCreateInput({
        businessServiceId: 'service_456',
        customerId: 'cust_789',
        endTime: START_TIME + 45 * 60,
        duration: 45,
        totalPrice: 120.00,
        depositPaid: 40.00,
        status: AppointmentStatus.CONFIRMED,
        providerId: 'person_123',
        serviceProviderId: 'sp_123',
        assignedUserAccountId: 'user_123',
      });

      const mockResponse = buildAppointment({
        id: 'appointment_456',
        ...input,
        paymentStatus: PaymentStatus.PARTIAL,
      });

      nock(BASE_URL)
        .post('/service-appointments', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.create(input);

      expect(result.id).toBe('appointment_456');
      expect(result.depositPaid).toBe(40.00);
      expect(result.providerId).toBe('person_123');
      expect(result.assignedUserAccountId).toBe('user_123');
      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
    });

    it('should create an appointment with calendar integration', async () => {
      const input = buildCreateInput({
        businessServiceId: 'service_789',
        customerId: 'cust_999',
        endTime: START_TIME + 30 * 60,
        duration: 30,
        totalPrice: 50.00,
        calendarId: 'google-cal-123',
        calendarEventId: 'event_456',
        calendarProvider: CalendarProvider.GOOGLE,
      });

      const mockResponse = buildAppointment({ id: 'appointment_789', ...input });

      nock(BASE_URL)
        .post('/service-appointments', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.create(input);

      expect(result.calendarId).toBe('google-cal-123');
      expect(result.calendarEventId).toBe('event_456');
      expect(result.calendarProvider).toBe(CalendarProvider.GOOGLE);
    });

    it('should create an appointment that requests a payment link', async () => {
      const input = buildCreateInput({
        paymentLinkRequested: true,
        customerEmail: 'jane@example.com',
      });

      const mockResponse = buildAppointment({ ...input });

      nock(BASE_URL)
        .post('/service-appointments', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.create(input);

      expect(result.paymentLinkRequested).toBe(true);
      expect(result.customerEmail).toBe('jane@example.com');
    });

    it('should create a complimentary appointment', async () => {
      const input: CreateServiceAppointment = {
        paymentLinkRequested: false,
        businessServiceId: 'service_free',
        customerId: 'cust_111',
        startTime: START_TIME,
        duration: 15,
        totalPrice: 0,
        depositPaid: 0,
        status: AppointmentStatus.PENDING,
      };

      const mockResponse = buildAppointment({
        id: 'appointment_free',
        ...input,
        paymentStatus: PaymentStatus.NOT_REQUIRED,
      });

      nock(BASE_URL)
        .post('/service-appointments', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.create(input);

      expect(result.totalPrice).toBe(0);
      expect(result.depositPaid).toBe(0);
      expect(result.paymentStatus).toBe(PaymentStatus.NOT_REQUIRED);
    });

    it('should throw validation error for an invalid customer email', async () => {
      const input = buildCreateInput({ customerEmail: 'not-an-email' });

      await expect(
        client.serviceAppointments.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a service appointment by ID', async () => {
      const mockResponse = buildAppointment({
        status: AppointmentStatus.CONFIRMED,
        paymentStatus: PaymentStatus.PAID,
      });

      nock(BASE_URL)
        .get('/service-appointments/appointment_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.get('appointment_123');

      expect(result.id).toBe('appointment_123');
      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
      expect(result.paymentStatus).toBe(PaymentStatus.PAID);
    });

    it('should throw API error when appointment not found', async () => {
      nock(BASE_URL)
        .get('/service-appointments/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Service appointment not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.serviceAppointments.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByCustomer', () => {
    it('should retrieve appointments by customer ID', async () => {
      const mockResponse = buildPage([
        buildAppointment({
          id: 'appointment_1',
          businessServiceId: 'service_1',
          customerId: 'cust_123',
          status: AppointmentStatus.COMPLETED,
        }),
        buildAppointment({
          id: 'appointment_2',
          businessServiceId: 'service_2',
          customerId: 'cust_123',
          startTime: START_TIME + 7 * 24 * HOUR,
          status: AppointmentStatus.CONFIRMED,
        }),
      ]);

      nock(BASE_URL)
        .get('/service-appointments/by-customer/cust_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.getByCustomer('cust_123');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(a => a.customerId === 'cust_123')).toBe(true);
      expect(result.data[0].status).toBe(AppointmentStatus.COMPLETED);
      expect(result.data[1].status).toBe(AppointmentStatus.CONFIRMED);
    });

    it('should get customer appointments with pagination', async () => {
      const mockResponse = buildPage([], {
        page: 2,
        pageSize: 10,
        totalCount: 30,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/service-appointments/by-customer/cust_456')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.getByCustomer('cust_456', {
        page: 2,
        pageSize: 10,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.hasNextPage).toBe(true);
    });
  });

  describe('getByService', () => {
    it('should retrieve appointments by service ID', async () => {
      const mockResponse = buildPage([
        buildAppointment({ id: 'appointment_1', customerId: 'cust_1', status: AppointmentStatus.CONFIRMED }),
        buildAppointment({ id: 'appointment_2', customerId: 'cust_2', startTime: START_TIME + 2 * HOUR }),
      ]);

      nock(BASE_URL)
        .get('/service-appointments/by-service/service_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.getByService('service_123');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(a => a.businessServiceId === 'service_123')).toBe(true);
    });

    it('should get service appointments with pagination', async () => {
      const mockResponse = buildPage([], {
        page: 1,
        pageSize: 15,
        totalCount: 50,
        totalPages: 4,
        hasNextPage: true,
        hasPreviousPage: false,
      });

      nock(BASE_URL)
        .get('/service-appointments/by-service/service_456')
        .query({ page: '1', pageSize: '15' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.getByService('service_456', {
        page: 1,
        pageSize: 15,
      });

      expect(result.meta.hasNextPage).toBe(true);
    });
  });

  describe('getAvailableSlots', () => {
    it('should query available slots with provider, location and max results', async () => {
      nock(BASE_URL)
        .get('/service-appointments/available-slots')
        .query({
          serviceId: 'svc_123',
          localDate: '2025-01-01',
          providerId: 'person_123',
          locationId: 'loc_123',
          maxResults: '5',
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: buildSlotResponse(),
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.getAvailableSlots({
        serviceId: 'svc_123',
        localDate: '2025-01-01',
        providerId: 'person_123',
        locationId: 'loc_123',
        maxResults: 5,
      });

      expect(result.availabilityId).toBe('avail_123');
      expect(result.slots).toHaveLength(1);
      expect(result.slots[0].providerId).toBe('person_123');
      expect(result.slots[0].startTimeOfDay).toBe('9:00 AM');
      expect(result.slots[0].startTimeUtcSec).toBe(1735740000);
      expect(result.slots[0].durationMinutes).toBe(45);
    });

    it('should omit an unset provider and send only the parameters the API accepts', async () => {
      nock(BASE_URL)
        .get('/service-appointments/available-slots')
        .query({
          serviceId: 'svc_123',
          localDate: '2025-01-01',
          maxResults: '10',
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: buildSlotResponse({ slots: [] }),
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.getAvailableSlots({
        serviceId: 'svc_123',
        localDate: '2025-01-01',
        providerId: null,
        serviceProviderId: 'sp_123',
        timezone: 'America/New_York',
        maxResults: 10,
      });

      expect(result.slots).toEqual([]);
    });
  });

  describe('update', () => {
    it('should update a service appointment', async () => {
      const input: UpdateServiceAppointment = {
        id: 'appointment_123',
        duration: 45,
        customerName: 'Jane Smith',
      };

      const mockResponse = buildAppointment({ duration: 45, customerName: 'Jane Smith' });

      nock(BASE_URL)
        .patch('/service-appointments', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.update(input);

      expect(result.duration).toBe(45);
      expect(result.customerName).toBe('Jane Smith');
    });
  });

  describe('updateStatus', () => {
    it('should update appointment status to CONFIRMED', async () => {
      const mockResponse = buildAppointment({ status: AppointmentStatus.CONFIRMED });

      nock(BASE_URL)
        .patch('/service-appointments/appointment_123/status', { status: AppointmentStatus.CONFIRMED })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.updateStatus('appointment_123', AppointmentStatus.CONFIRMED);

      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
    });

    it('should update appointment status to NO_SHOW', async () => {
      const mockResponse = buildAppointment({ id: 'appointment_456', status: AppointmentStatus.NO_SHOW });

      nock(BASE_URL)
        .patch('/service-appointments/appointment_456/status', { status: AppointmentStatus.NO_SHOW })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.updateStatus('appointment_456', AppointmentStatus.NO_SHOW);

      expect(result.status).toBe(AppointmentStatus.NO_SHOW);
    });

    it('should update appointment status to COMPLETED', async () => {
      const mockResponse = buildAppointment({ id: 'appointment_789', status: AppointmentStatus.COMPLETED });

      nock(BASE_URL)
        .patch('/service-appointments/appointment_789/status', { status: AppointmentStatus.COMPLETED })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.updateStatus('appointment_789', AppointmentStatus.COMPLETED);

      expect(result.status).toBe(AppointmentStatus.COMPLETED);
    });
  });

  describe('cancel', () => {
    it('should cancel an appointment with reason', async () => {
      const mockResponse = buildAppointment({
        status: AppointmentStatus.CANCELLED,
        cancelReason: 'Customer requested cancellation',
      });

      nock(BASE_URL)
        .post('/service-appointments/appointment_123/cancel', { cancelReason: 'Customer requested cancellation' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.cancel('appointment_123', { cancelReason: 'Customer requested cancellation' });

      expect(result.status).toBe(AppointmentStatus.CANCELLED);
      expect(result.cancelReason).toBe('Customer requested cancellation');
    });
  });

  describe('reschedule', () => {
    it('should reschedule an appointment with new start and end times', async () => {
      const newStartTime = START_TIME + 24 * HOUR;
      const newEndTime = newStartTime + HOUR;

      const mockResponse = buildAppointment({
        startTime: newStartTime,
        endTime: newEndTime,
        status: AppointmentStatus.CONFIRMED,
      });

      nock(BASE_URL)
        .post('/service-appointments/appointment_123/reschedule', {
          startTime: newStartTime,
          endTime: newEndTime,
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.reschedule('appointment_123', {
        startTime: newStartTime,
        endTime: newEndTime,
      });

      expect(result.startTime).toBe(newStartTime);
      expect(result.endTime).toBe(newEndTime);
    });

    it('should reschedule an appointment with only a new start time', async () => {
      const newStartTime = START_TIME + 48 * HOUR;

      const mockResponse = buildAppointment({
        startTime: newStartTime,
        endTime: newStartTime + HOUR,
      });

      nock(BASE_URL)
        .post('/service-appointments/appointment_123/reschedule', { startTime: newStartTime })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.reschedule('appointment_123', {
        startTime: newStartTime,
      });

      expect(result.startTime).toBe(newStartTime);
    });
  });

  describe('delete', () => {
    it('should delete a service appointment', async () => {
      nock(BASE_URL)
        .delete('/service-appointments/appointment_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.delete('appointment_123');
      expect(result).toBe(true);
    });

    it('should throw API error when appointment not found', async () => {
      nock(BASE_URL)
        .delete('/service-appointments/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Service appointment not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.serviceAppointments.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list service appointments with pagination', async () => {
      const mockResponse = buildPage([
        buildAppointment({ id: 'appointment_1', status: AppointmentStatus.CONFIRMED }),
        buildAppointment({ id: 'appointment_2', startTime: START_TIME + 24 * HOUR }),
      ]);

      nock(BASE_URL)
        .get('/service-appointments')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
      expect(result.data[0].status).toBe(AppointmentStatus.CONFIRMED);
      expect(result.data[1].status).toBe(AppointmentStatus.PENDING);
    });

    it('should list appointments with custom pagination parameters', async () => {
      const mockResponse = buildPage([], {
        page: 3,
        pageSize: 25,
        totalCount: 100,
        totalPages: 4,
        hasNextPage: true,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/service-appointments')
        .query({ page: '3', pageSize: '25' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.serviceAppointments.list({
        page: 3,
        pageSize: 25,
      });

      expect(result.meta.page).toBe(3);
      expect(result.meta.pageSize).toBe(25);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });
});
