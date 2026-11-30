import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import nock from 'nock';
import {
  RoomReservationOccupantRole,
} from 'wiil-core-js';
import { WiilClient } from '../../../client/WiilClient';

const BASE_URL = 'https://api.wiil.io/v1';

const apiResponse = (data: unknown) => ({
  success: true,
  data,
  timestamp: '2026-12-01T00:00:00.000Z',
});

describe('Room reservation occupants', () => {
  let client: WiilClient;

  beforeEach(() => {
    client = new WiilClient({ apiKey: 'test-api-key', baseUrl: BASE_URL });
  });

  afterEach(() => {
    nock.cleanAll();
  });

  it('gets and replaces occupants for a reservation', async () => {
    nock(BASE_URL)
      .get('/room-reservations/reservation_1/occupants')
      .reply(200, apiResponse([
        {
          id: 'occupant_1',
          reservationId: 'reservation_1',
          customerId: 'customer_1',
          role: RoomReservationOccupantRole.PRIMARY,
        },
      ]));
    nock(BASE_URL)
      .put('/room-reservations/reservation_1/occupants', [
        { customerId: 'customer_1', role: RoomReservationOccupantRole.PRIMARY },
        { customerId: 'customer_2', role: RoomReservationOccupantRole.ADDITIONAL },
      ])
      .reply(200, apiResponse([
        {
          id: 'occupant_1',
          reservationId: 'reservation_1',
          customerId: 'customer_1',
          role: RoomReservationOccupantRole.PRIMARY,
        },
        {
          id: 'occupant_2',
          reservationId: 'reservation_1',
          customerId: 'customer_2',
          role: RoomReservationOccupantRole.ADDITIONAL,
        },
      ]));

    const current = await client.roomReservations.getOccupants('reservation_1');
    const replaced = await client.roomReservations.replaceOccupants(
      'reservation_1',
      [
        { customerId: 'customer_1', role: RoomReservationOccupantRole.PRIMARY },
        { customerId: 'customer_2' },
      ],
    );

    expect(current[0].role).toBe(RoomReservationOccupantRole.PRIMARY);
    expect(replaced).toHaveLength(2);
    expect(replaced[1].role).toBe(RoomReservationOccupantRole.ADDITIONAL);
  });

  it('gets paginated occupant history for a customer', async () => {
    nock(BASE_URL)
      .get('/room-reservation-occupants/by-customer/customer_1')
      .query({ page: '2', pageSize: '5', includeDeleted: 'true' })
      .reply(200, apiResponse({
        data: [
          {
            id: 'occupant_1',
            reservationId: 'reservation_1',
            customerId: 'customer_1',
            role: RoomReservationOccupantRole.PRIMARY,
          },
        ],
        meta: {
          page: 2,
          pageSize: 5,
          totalCount: 6,
          totalPages: 2,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      }));

    const result = await client.roomReservationOccupants.getByCustomer(
      'customer_1',
      { page: 2, pageSize: 5, includeDeleted: true },
    );

    expect(result.data[0].reservationId).toBe('reservation_1');
    expect(result.meta.page).toBe(2);
  });
});
