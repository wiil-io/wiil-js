import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';

const BASE_URL = 'https://api.wiil.io/v1';

const apiResponse = (data: unknown) => ({
  success: true,
  data,
  timestamp: '2026-12-01T00:00:00.000Z',
});

const reservation = {
  id: 'reservation_1',
  resourceId: 'resource_1',
  customerId: 'customer_1',
  personsNumber: 2,
  time: 1,
  duration: 60,
  status: 'seated',
};

describe('SeatingResource', () => {
  let client: WiilClient;

  beforeEach(() => {
    client = new WiilClient({ apiKey: 'test-api-key', baseUrl: BASE_URL });
  });

  afterEach(() => {
    nock.cleanAll();
  });

  it('seats a reservation and opens its tab', async () => {
    nock(BASE_URL)
      .post('/seating/seat', {
        party: { reservationId: 'reservation_1' },
        tablePlacementIds: ['table_1'],
      })
      .reply(201, apiResponse({
        reservation,
        tab: {
          id: 'tab_1',
          tableId: 'table_1',
          tableNumber: '1',
          status: 'open',
          serviceMode: 'dine_in',
          guestCount: 2,
          serverId: null,
          reservationId: 'reservation_1',
          openedAt: 1,
        },
        tablePlacementIds: ['table_1'],
      }));

    const result = await client.seating.seat({
      party: { reservationId: 'reservation_1' },
      tablePlacementIds: ['table_1'],
    });

    expect(result.reservation.id).toBe('reservation_1');
    expect(result.tab.id).toBe('tab_1');
    expect(result.reservation).not.toHaveProperty('organizationId');
  });

  it('joins and clears the waitlist and changes reservation status', async () => {
    nock(BASE_URL)
      .post('/seating/waitlist', {
        locationId: 'location_1',
        partySize: 2,
      })
      .reply(201, apiResponse(reservation));
    nock(BASE_URL)
      .delete('/seating/waitlist/reservation_1')
      .reply(200, apiResponse(reservation));
    nock(BASE_URL)
      .post('/table-reservations/reservation_1/arrive', {})
      .reply(200, apiResponse(reservation));
    nock(BASE_URL)
      .post('/table-reservations/reservation_1/no-show', {})
      .reply(200, apiResponse(reservation));

    const waitlisted = await client.seating.joinWaitlist({
      locationId: 'location_1',
      partySize: 2,
    });
    const cleared = await client.seating.clearWaitlisted('reservation_1');
    const arrived = await client.seating.arrive('reservation_1');
    const noShow = await client.seating.noShow('reservation_1');

    expect(waitlisted.id).toBe('reservation_1');
    expect(cleared.id).toBe('reservation_1');
    expect(arrived.id).toBe('reservation_1');
    expect(noShow.id).toBe('reservation_1');
  });

  it('manages table service state and retrieves the floor', async () => {
    nock(BASE_URL)
      .post('/seating/tables/table_1/out-of-service', { reason: 'Repair' })
      .reply(200, apiResponse({
        id: 'status_1',
        locationId: 'location_1',
        tablePlacementId: 'table_1',
        state: 'out_of_service',
        since: 1,
        reason: 'Repair',
      }));
    nock(BASE_URL)
      .post('/seating/tables/table_1/restore', {})
      .reply(200, apiResponse({ restored: true }));
    nock(BASE_URL)
      .get('/seating/floor?locationId=location_1&floorPlanId=floor_1')
      .reply(200, apiResponse({
        locationId: 'location_1',
        floorPlanId: 'floor_1',
        tableHoldMinutes: 45,
        waitlistEnabled: true,
        sections: [],
        arriving: [],
        waiting: [],
      }));

    const status = await client.seating.setOutOfService('table_1', {
      reason: 'Repair',
    });
    const restored = await client.seating.restore('table_1');
    const floor = await client.seating.getFloor('location_1', 'floor_1');

    expect(status.state).toBe('out_of_service');
    expect(restored.restored).toBe(true);
    expect(floor.floorPlanId).toBe('floor_1');
  });
});
