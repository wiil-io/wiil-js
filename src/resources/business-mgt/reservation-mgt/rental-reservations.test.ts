/**
 * @fileoverview Tests for Rental Reservations resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  BusinessIntegrationProvider,
  CreateRentalReservation,
  DepositStatus,
  PaginatedResultType,
  PaymentStatus,
  RentalHourlyPricingSnapshot,
  RentalReservation,
  RentalReservationSlotQueryResponse,
  RentalReservationStatus,
  ResourceType,
  UpdateRentalReservation,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

/** Rental timestamps are Unix epoch seconds. */
const START_AT = 1767261600;
const HOURLY_END_AT = START_AT + 2 * 3600;
const FIXED_END_AT = START_AT + 4 * 3600;

const HOURLY_SNAPSHOT: RentalHourlyPricingSnapshot = {
  kind: 'hourly',
  durationMinutes: 120,
  pricePerHour: 25,
  quantityHours: 2,
  rentalCharge: 50,
};

/** Builds a rental reservation shaped like the API response. */
function buildReservation(overrides: Partial<RentalReservation> = {}): RentalReservation {
  return {
    id: 'rental_123',
    paymentLinkRequested: false,
    locationId: 'loc_123',
    customerId: 'cust_456',
    resourceId: 'res_kayak',
    startAt: START_AT,
    endAt: HOURLY_END_AT,
    pricingSnapshot: HOURLY_SNAPSHOT,
    status: RentalReservationStatus.UPCOMING,
    payment: {
      rentalCharge: 50,
      securityDeposit: 100,
      depositStatus: DepositStatus.PENDING,
    },
    paymentStatus: PaymentStatus.PENDING,
    checklistCompletions: [],
    createdAt: 1767200000,
    updatedAt: 1767200000,
    ...overrides,
  };
}

function buildPage(items: RentalReservation[], page = 1, pageSize = 20): PaginatedResultType<RentalReservation> {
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

describe('RentalReservationsResource', () => {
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
    it('should create a rental reservation with an hourly pricing snapshot', async () => {
      const input: CreateRentalReservation = {
        paymentLinkRequested: true,
        locationId: 'loc_123',
        customerId: 'cust_456',
        resourceId: 'res_kayak',
        startAt: START_AT,
        endAt: HOURLY_END_AT,
        pricingSnapshot: HOURLY_SNAPSHOT,
        status: RentalReservationStatus.UPCOMING,
        payment: {
          rentalCharge: 50,
          securityDeposit: 100,
          depositStatus: DepositStatus.PENDING,
        },
        checklistCompletions: [],
        notes: 'Customer is a first-time renter',
      };

      nock(BASE_URL)
        .post('/rental-reservations', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ paymentLinkRequested: true, notes: input.notes })));

      const result = await client.rentalReservations.create(input);

      expect(result.id).toBe('rental_123');
      expect(result.pricingSnapshot?.kind).toBe('hourly');
      expect(result.paymentStatus).toBe(PaymentStatus.PENDING);
      expect(result.payment.rentalCharge).toBe(50);
    });

    it('should create a rental reservation with a fixed pricing option, waiver and ID verification', async () => {
      const input: CreateRentalReservation = {
        paymentLinkRequested: false,
        locationId: 'loc_456',
        channelId: 'channel_web',
        customerId: 'cust_premium_001',
        resourceId: 'res_jetski',
        startAt: START_AT,
        endAt: FIXED_END_AT,
        pricingOptionId: 'opt_half_day',
        pricingSnapshot: {
          kind: 'fixed',
          optionId: 'opt_half_day',
          optionName: 'Half Day',
          durationMinutes: 240,
          rentalCharge: 299.99,
        },
        status: RentalReservationStatus.UPCOMING,
        payment: {
          rentalCharge: 299.99,
          securityDeposit: 500,
          depositStatus: DepositStatus.PAID,
        },
        checklistCompletions: [
          { itemId: 'check_life_jacket', completed: true, completedAt: START_AT - 600, completedBy: 'staff_001' },
        ],
        waiver: { waiverId: 'waiver_001', signedAt: START_AT - 900, status: 'signed' },
        idVerification: {
          verificationId: 'verify_001',
          provider: 'jumio',
          verifiedAt: START_AT - 900,
          status: 'verified',
        },
        externalRef: {
          businessIntegrationConfigurationId: 'bic_1',
          businessIntegrationProvider: BusinessIntegrationProvider.SQUARE,
          externalId: 'ext_rental_123',
        },
      };

      const mockResponse = buildReservation({
        ...input,
        id: 'rental_premium_001',
      } as Partial<RentalReservation>);

      nock(BASE_URL)
        .post('/rental-reservations', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(mockResponse));

      const result = await client.rentalReservations.create(input);

      expect(result.id).toBe('rental_premium_001');
      expect(result.pricingOptionId).toBe('opt_half_day');
      expect(result.waiver?.status).toBe('signed');
      expect(result.idVerification?.status).toBe('verified');
      expect(result.payment.depositStatus).toBe(DepositStatus.PAID);
    });

    it('should reject a pricing snapshot whose duration does not match the rental period', async () => {
      const input: CreateRentalReservation = {
        paymentLinkRequested: false,
        customerId: 'cust_456',
        resourceId: 'res_kayak',
        startAt: START_AT,
        endAt: FIXED_END_AT,
        pricingSnapshot: HOURLY_SNAPSHOT,
        status: RentalReservationStatus.UPCOMING,
        payment: { rentalCharge: 50, securityDeposit: 0, depositStatus: DepositStatus.PENDING },
        checklistCompletions: [],
      };

      await expect(client.rentalReservations.create(input)).rejects.toThrow(WiilValidationError);
    });

    it('should reject a fixed pricing snapshot without a matching pricing option', async () => {
      const input: CreateRentalReservation = {
        paymentLinkRequested: false,
        customerId: 'cust_456',
        resourceId: 'res_jetski',
        startAt: START_AT,
        endAt: FIXED_END_AT,
        pricingSnapshot: {
          kind: 'fixed',
          optionId: 'opt_half_day',
          optionName: 'Half Day',
          durationMinutes: 240,
          rentalCharge: 120,
        },
        status: RentalReservationStatus.UPCOMING,
        payment: { rentalCharge: 120, securityDeposit: 0, depositStatus: DepositStatus.PENDING },
        checklistCompletions: [],
      };

      await expect(client.rentalReservations.create(input)).rejects.toThrow(WiilValidationError);
    });

    it('should reject a create request without a pricing snapshot', async () => {
      const input = {
        customerId: 'cust_456',
        resourceId: 'res_kayak',
        startAt: START_AT,
        endAt: HOURLY_END_AT,
        payment: { rentalCharge: 50, securityDeposit: 0, depositStatus: DepositStatus.PENDING },
      } as CreateRentalReservation;

      await expect(client.rentalReservations.create(input)).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a rental reservation by ID', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/rental_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ status: RentalReservationStatus.OUT })));

      const result = await client.rentalReservations.get('rental_123');

      expect(result.id).toBe('rental_123');
      expect(result.status).toBe(RentalReservationStatus.OUT);
    });

    it('should throw API error when rental reservation not found', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Rental reservation not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(client.rentalReservations.get('invalid_id')).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByCustomer', () => {
    it('should retrieve rental reservations by customer ID', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/by-customer/cust_456')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([buildReservation(), buildReservation({ id: 'rental_456' })])));

      const result = await client.rentalReservations.getByCustomer('cust_456');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(r => r.customerId === 'cust_456')).toBe(true);
    });

    it('should get reservations by customer with pagination', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/by-customer/cust_456')
        .query({ page: '2', pageSize: '5' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 2, 5)));

      const result = await client.rentalReservations.getByCustomer('cust_456', { page: 2, pageSize: 5 });

      expect(result.meta.page).toBe(2);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  describe('getByResource', () => {
    it('should retrieve rental reservations by resource ID', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/by-resource/res_kayak')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([buildReservation()])));

      const result = await client.rentalReservations.getByResource('res_kayak');

      expect(result.data[0].resourceId).toBe('res_kayak');
    });
  });

  describe('getByDateRange', () => {
    it('should send the range as start and end', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/by-date-range')
        .query({ start: START_AT.toString(), end: FIXED_END_AT.toString() })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([buildReservation()])));

      const result = await client.rentalReservations.getByDateRange(START_AT, FIXED_END_AT);

      expect(result.data).toHaveLength(1);
    });

    it('should get reservations by date range with pagination', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/by-date-range')
        .query({ start: START_AT.toString(), end: FIXED_END_AT.toString(), page: '3', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 3, 10)));

      const result = await client.rentalReservations.getByDateRange(START_AT, FIXED_END_AT, {
        page: 3,
        pageSize: 10,
      });

      expect(result.meta.page).toBe(3);
    });
  });

  describe('update', () => {
    it('should update a rental reservation', async () => {
      const updateData: UpdateRentalReservation = {
        id: 'rental_123',
        status: RentalReservationStatus.PICKUP_SOON,
        notes: 'Customer called to confirm',
      };

      nock(BASE_URL)
        .patch('/rental-reservations/rental_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({
          status: RentalReservationStatus.PICKUP_SOON,
          notes: 'Customer called to confirm',
        })));

      const result = await client.rentalReservations.update('rental_123', updateData);

      expect(result.status).toBe(RentalReservationStatus.PICKUP_SOON);
      expect(result.notes).toBe('Customer called to confirm');
    });

    it('should update reservation payment', async () => {
      const updateData: UpdateRentalReservation = {
        id: 'rental_123',
        payment: { rentalCharge: 50, securityDeposit: 100, depositStatus: DepositStatus.PAID },
      };

      nock(BASE_URL)
        .patch('/rental-reservations/rental_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ payment: updateData.payment! })));

      const result = await client.rentalReservations.update('rental_123', updateData);

      expect(result.payment.depositStatus).toBe(DepositStatus.PAID);
    });
  });

  describe('recordReturn', () => {
    it('should record the return of a rental item', async () => {
      const actualReturnAt = HOURLY_END_AT + 900;

      nock(BASE_URL)
        .post('/rental-reservations/rental_123/return', { actualReturnAt })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({
          status: RentalReservationStatus.RETURNED,
          actualReturnAt,
        })));

      const result = await client.rentalReservations.recordReturn('rental_123', actualReturnAt);

      expect(result.status).toBe(RentalReservationStatus.RETURNED);
      expect(result.actualReturnAt).toBe(actualReturnAt);
    });
  });

  describe('cancel', () => {
    it('should send the cancellation reason as cancelReason', async () => {
      nock(BASE_URL)
        .post('/rental-reservations/rental_123/cancel', { cancelReason: 'Weather conditions' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ status: RentalReservationStatus.CANCELLED })));

      const result = await client.rentalReservations.cancel('rental_123', 'Weather conditions');

      expect(result.status).toBe(RentalReservationStatus.CANCELLED);
    });

    it('should send an empty body when no reason is given', async () => {
      nock(BASE_URL)
        .post('/rental-reservations/rental_456/cancel', {})
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ id: 'rental_456', status: RentalReservationStatus.CANCELLED })));

      const result = await client.rentalReservations.cancel('rental_456');

      expect(result.status).toBe(RentalReservationStatus.CANCELLED);
    });
  });

  describe('delete', () => {
    it('should delete a rental reservation', async () => {
      nock(BASE_URL)
        .delete('/rental-reservations/rental_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(true));

      const result = await client.rentalReservations.delete('rental_123');

      expect(result).toBe(true);
    });

    it('should throw API error when rental reservation not found', async () => {
      nock(BASE_URL)
        .delete('/rental-reservations/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Rental reservation not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(client.rentalReservations.delete('invalid_id')).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list rental reservations', async () => {
      nock(BASE_URL)
        .get('/rental-reservations')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([
          buildReservation(),
          buildReservation({ id: 'rental_2', status: RentalReservationStatus.OUT }),
          buildReservation({ id: 'rental_3', status: RentalReservationStatus.RETURNED }),
        ])));

      const result = await client.rentalReservations.list();

      expect(result.data).toHaveLength(3);
      expect(result.meta.totalCount).toBe(3);
    });

    it('should list rental reservations with custom pagination', async () => {
      nock(BASE_URL)
        .get('/rental-reservations')
        .query({ page: '2', pageSize: '50' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 2, 50)));

      const result = await client.rentalReservations.list({ page: 2, pageSize: 50 });

      expect(result.meta.page).toBe(2);
    });
  });

  describe('getAvailableSlots', () => {
    const slotResponse: RentalReservationSlotQueryResponse = {
      resourceType: ResourceType.RENTAL,
      pickupDate: '2026-01-01',
      returnDate: '2026-01-01',
      generatedAt: 1767200000,
      slots: [
        {
          resourceId: 'res_kayak',
          pickupDate: '2026-01-01',
          returnDate: '2026-01-01',
          pickupTimeOfDay: '10:00 AM',
          returnTimeOfDay: '12:00 PM',
          durationMinutes: 120,
          startTimeUtcSec: START_AT,
          endTimeUtcSec: HOURLY_END_AT,
          unitsAvailable: 3,
          totalWithTax: 54.5,
          priceQuote: 50,
          isAvailable: true,
        },
      ],
    };

    it('should query hourly slots by duration', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/available-slots')
        .query({
          resourceType: ResourceType.RENTAL,
          localDate: '2026-01-01',
          maxResults: '10',
          resourceId: 'res_kayak',
          durationMinutes: '120',
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(slotResponse));

      const result = await client.rentalReservations.getAvailableSlots({
        resourceType: ResourceType.RENTAL,
        localDate: '2026-01-01',
        maxResults: 10,
        resourceId: 'res_kayak',
        durationMinutes: 120,
      });

      expect(result.slots).toHaveLength(1);
      expect(result.slots[0].durationMinutes).toBe(120);
    });

    it('should query fixed-option slots by pricing option', async () => {
      nock(BASE_URL)
        .get('/rental-reservations/available-slots')
        .query({
          resourceType: ResourceType.RENTAL,
          localDate: '2026-01-01',
          maxResults: '20',
          locationId: 'loc_123',
          resourceId: 'res_jetski',
          pricingOptionId: 'opt_half_day',
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse({ ...slotResponse, slots: [] }));

      const result = await client.rentalReservations.getAvailableSlots({
        resourceType: ResourceType.RENTAL,
        localDate: '2026-01-01',
        maxResults: 20,
        locationId: 'loc_123',
        resourceId: 'res_jetski',
        pricingOptionId: 'opt_half_day',
      });

      expect(result.slots).toHaveLength(0);
    });
  });
});
