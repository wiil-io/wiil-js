/**
 * @fileoverview Tests for Room Reservations resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  BusinessIntegrationProvider,
  CreateRoomReservation,
  PaginatedResultType,
  PaymentStatus,
  ReservationStatus,
  ResourceType,
  RoomReservation,
  RoomReservationSlotQueryResponse,
  UpdateRoomReservation,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

const CHECK_IN = 1767276000;
const CHECK_OUT = CHECK_IN + 2 * 86400;

const RATE_PER_NIGHT = [
  { date: '2026-01-01', amount: 120 },
  { date: '2026-01-02', amount: 140 },
];

/**
 * Builds a room reservation shaped like the API response.
 * `paymentStatus` is server-managed and always present on a reservation.
 */
function buildReservation(overrides: Partial<RoomReservation> = {}): RoomReservation {
  return {
    id: 'rres_123',
    paymentLinkRequested: false,
    locationId: 'loc_123',
    resourceId: 'room_deluxe',
    primaryGuestId: 'guest_789',
    personsNumber: 2,
    checkIn: CHECK_IN,
    checkOut: CHECK_OUT,
    nights: 2,
    status: ReservationStatus.CONFIRMED,
    source: 'web',
    ratePerNight: RATE_PER_NIGHT,
    totalWithTax: 286,
    deposit: 50,
    paymentStatus: PaymentStatus.PENDING,
    createdAt: 1767200000,
    updatedAt: 1767200000,
    ...overrides,
  };
}

function buildPage(items: RoomReservation[], page = 1, pageSize = 20): PaginatedResultType<RoomReservation> {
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

describe('RoomReservationsResource', () => {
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
    it('should create a new room reservation', async () => {
      const input: CreateRoomReservation = {
        paymentLinkRequested: true,
        locationId: 'loc_123',
        resourceId: 'room_deluxe',
        primaryGuestId: 'guest_789',
        personsNumber: 2,
        checkIn: CHECK_IN,
        checkOut: CHECK_OUT,
        nights: 2,
        status: ReservationStatus.PENDING,
        ratePerNight: RATE_PER_NIGHT,
        totalWithTax: 286,
        deposit: 50,
        notes: 'Late check-in requested',
      };

      nock(BASE_URL)
        .post('/room-reservations', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({
          paymentLinkRequested: true,
          status: ReservationStatus.PENDING,
          notes: 'Late check-in requested',
        })));

      const result = await client.roomReservations.create(input);

      expect(result.id).toBe('rres_123');
      expect(result.primaryGuestId).toBe('guest_789');
      expect(result.nights).toBe(2);
      expect(result.ratePerNight).toHaveLength(2);
      expect(result.paymentStatus).toBe(PaymentStatus.PENDING);
    });

    it('should create a room reservation with external reference', async () => {
      const input: CreateRoomReservation = {
        paymentLinkRequested: false,
        locationId: 'loc_456',
        channelId: 'channel_booking',
        resourceId: 'room_suite',
        primaryGuestId: 'guest_vip_001',
        personsNumber: 4,
        checkIn: CHECK_IN,
        checkOut: CHECK_OUT,
        nights: 2,
        status: ReservationStatus.CONFIRMED,
        source: 'booking.com',
        ratePerNight: RATE_PER_NIGHT,
        totalWithTax: 286,
        deposit: 0,
        externalRef: {
          businessIntegrationConfigurationId: 'bic_1',
          businessIntegrationProvider: BusinessIntegrationProvider.SQUARE,
          externalId: 'BK-12345678',
        },
        metadata: { loyaltyTier: 'gold' },
      };

      nock(BASE_URL)
        .post('/room-reservations', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({
          id: 'rres_ext_001',
          locationId: 'loc_456',
          channelId: 'channel_booking',
          resourceId: 'room_suite',
          primaryGuestId: 'guest_vip_001',
          personsNumber: 4,
          source: 'booking.com',
          deposit: 0,
          externalRef: input.externalRef,
          metadata: input.metadata,
          paymentStatus: PaymentStatus.PAID,
          amountPaid: 286,
        })));

      const result = await client.roomReservations.create(input);

      expect(result.id).toBe('rres_ext_001');
      expect(result.externalRef?.externalId).toBe('BK-12345678');
      expect(result.paymentStatus).toBe(PaymentStatus.PAID);
      expect(result.amountPaid).toBe(286);
    });

    it('should reject a stay whose check-out is not after check-in', async () => {
      const input: CreateRoomReservation = {
        paymentLinkRequested: false,
        resourceId: 'room_deluxe',
        primaryGuestId: 'guest_789',
        personsNumber: 2,
        checkIn: CHECK_IN,
        checkOut: CHECK_IN,
        nights: 1,
        status: ReservationStatus.PENDING,
        ratePerNight: [],
        totalWithTax: 120,
        deposit: 0,
      };

      await expect(client.roomReservations.create(input)).rejects.toThrow(WiilValidationError);
    });

    it('should reject a create request without a primary guest', async () => {
      const input = {
        resourceId: 'room_deluxe',
        personsNumber: 2,
        checkIn: CHECK_IN,
        checkOut: CHECK_OUT,
        nights: 2,
        totalWithTax: 286,
      } as CreateRoomReservation;

      await expect(client.roomReservations.create(input)).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a room reservation by ID', async () => {
      nock(BASE_URL)
        .get('/room-reservations/rres_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation()));

      const result = await client.roomReservations.get('rres_123');

      expect(result.id).toBe('rres_123');
      expect(result.status).toBe(ReservationStatus.CONFIRMED);
      expect(result.paymentStatus).toBe(PaymentStatus.PENDING);
    });

    it('should throw API error when room reservation not found', async () => {
      nock(BASE_URL)
        .get('/room-reservations/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Room reservation not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(client.roomReservations.get('invalid_id')).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByGuest', () => {
    it('should retrieve room reservations by primary guest ID', async () => {
      nock(BASE_URL)
        .get('/room-reservations/by-primary-guest/guest_789')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([buildReservation(), buildReservation({ id: 'rres_456' })])));

      const result = await client.roomReservations.getByGuest('guest_789');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(r => r.primaryGuestId === 'guest_789')).toBe(true);
    });

    it('should get reservations by primary guest with pagination', async () => {
      nock(BASE_URL)
        .get('/room-reservations/by-primary-guest/guest_789')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 2, 10)));

      const result = await client.roomReservations.getByGuest('guest_789', { page: 2, pageSize: 10 });

      expect(result.meta.page).toBe(2);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  describe('getByResource', () => {
    it('should retrieve room reservations by resource ID', async () => {
      nock(BASE_URL)
        .get('/room-reservations/by-resource/room_deluxe')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([buildReservation()])));

      const result = await client.roomReservations.getByResource('room_deluxe');

      expect(result.data[0].resourceId).toBe('room_deluxe');
    });
  });

  describe('getByCheckInRange', () => {
    it('should send the range as start and end', async () => {
      nock(BASE_URL)
        .get('/room-reservations/by-check-in-range')
        .query({ start: CHECK_IN.toString(), end: CHECK_OUT.toString() })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([buildReservation()])));

      const result = await client.roomReservations.getByCheckInRange(CHECK_IN, CHECK_OUT);

      expect(result.data).toHaveLength(1);
    });

    it('should get reservations by check-in range with pagination', async () => {
      nock(BASE_URL)
        .get('/room-reservations/by-check-in-range')
        .query({ start: CHECK_IN.toString(), end: CHECK_OUT.toString(), page: '2', pageSize: '15' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 2, 15)));

      const result = await client.roomReservations.getByCheckInRange(CHECK_IN, CHECK_OUT, {
        page: 2,
        pageSize: 15,
      });

      expect(result.meta.page).toBe(2);
    });
  });

  describe('update', () => {
    it('should update a room reservation', async () => {
      const updateData: UpdateRoomReservation = {
        id: 'rres_123',
        personsNumber: 3,
        notes: 'Extra bed requested',
      };

      nock(BASE_URL)
        .patch('/room-reservations/rres_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ personsNumber: 3, notes: 'Extra bed requested' })));

      const result = await client.roomReservations.update('rres_123', updateData);

      expect(result.personsNumber).toBe(3);
      expect(result.notes).toBe('Extra bed requested');
    });

    it('should update reservation status', async () => {
      const updateData: UpdateRoomReservation = {
        id: 'rres_123',
        status: ReservationStatus.ARRIVED,
      };

      nock(BASE_URL)
        .patch('/room-reservations/rres_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ status: ReservationStatus.ARRIVED })));

      const result = await client.roomReservations.update('rres_123', updateData);

      expect(result.status).toBe(ReservationStatus.ARRIVED);
    });

  });

  describe('cancel', () => {
    it('should send the cancellation reason as cancelReason', async () => {
      nock(BASE_URL)
        .post('/room-reservations/rres_123/cancel', { cancelReason: 'Change of travel plans' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ status: ReservationStatus.CANCELLED })));

      const result = await client.roomReservations.cancel('rres_123', 'Change of travel plans');

      expect(result.status).toBe(ReservationStatus.CANCELLED);
    });

    it('should send an empty body when no reason is given', async () => {
      nock(BASE_URL)
        .post('/room-reservations/rres_456/cancel', {})
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildReservation({ id: 'rres_456', status: ReservationStatus.CANCELLED })));

      const result = await client.roomReservations.cancel('rres_456');

      expect(result.status).toBe(ReservationStatus.CANCELLED);
    });
  });

  describe('delete', () => {
    it('should delete a room reservation', async () => {
      nock(BASE_URL)
        .delete('/room-reservations/rres_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(true));

      const result = await client.roomReservations.delete('rres_123');

      expect(result).toBe(true);
    });

    it('should throw API error when room reservation not found', async () => {
      nock(BASE_URL)
        .delete('/room-reservations/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Room reservation not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(client.roomReservations.delete('invalid_id')).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list room reservations', async () => {
      nock(BASE_URL)
        .get('/room-reservations')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([
          buildReservation(),
          buildReservation({ id: 'rres_2', paymentStatus: PaymentStatus.PAID }),
        ])));

      const result = await client.roomReservations.list();

      expect(result.data).toHaveLength(2);
      expect(result.data[1].paymentStatus).toBe(PaymentStatus.PAID);
    });

    it('should list room reservations with custom pagination', async () => {
      nock(BASE_URL)
        .get('/room-reservations')
        .query({ page: '4', pageSize: '25' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(buildPage([], 4, 25)));

      const result = await client.roomReservations.list({ page: 4, pageSize: 25 });

      expect(result.meta.page).toBe(4);
    });
  });

  describe('getAvailableSlots', () => {
    it('should query room slots for a check-in date', async () => {
      const slotResponse: RoomReservationSlotQueryResponse = {
        resourceType: ResourceType.ROOM,
        checkInDate: '2026-01-01',
        checkOutDate: '2026-01-03',
        nights: 2,
        generatedAt: 1767200000,
        slots: [
          {
            resourceId: 'room_deluxe',
            checkInDate: '2026-01-01',
            checkOutDate: '2026-01-03',
            nights: 2,
            occupancy: 2,
            roomsAvailable: 4,
            ratePerNight: RATE_PER_NIGHT,
            totalWithTax: 286,
            isAvailable: true,
          },
        ],
      };

      nock(BASE_URL)
        .get('/room-reservations/available-slots')
        .query({
          resourceType: ResourceType.ROOM,
          localDate: '2026-01-01',
          maxResults: '5',
          nights: '2',
          occupancy: '2',
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(slotResponse));

      const result = await client.roomReservations.getAvailableSlots({
        resourceType: ResourceType.ROOM,
        localDate: '2026-01-01',
        maxResults: 5,
        nights: 2,
        occupancy: 2,
      });

      expect(result.nights).toBe(2);
      expect(result.slots[0].roomsAvailable).toBe(4);
    });
  });
});
