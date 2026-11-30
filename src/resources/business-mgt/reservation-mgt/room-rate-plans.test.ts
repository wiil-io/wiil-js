import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

const apiResponse = (data: unknown) => ({
  success: true,
  data,
  timestamp: '2026-11-29T00:00:00.000Z',
});

describe('RoomRatePlansResource', () => {
  let client: WiilClient;

  beforeEach(() => {
    client = new WiilClient({ apiKey: API_KEY, baseUrl: BASE_URL });
  });

  afterEach(() => {
    nock.cleanAll();
  });

  it('creates a room rate plan', async () => {
    nock(BASE_URL)
      .post('/room-rate-plans')
      .reply(200, apiResponse({
        id: 'rp_1',
        code: 'BAR',
        name: 'Best Available Rate',
        currency: 'USD',
        status: 'active',
      }));

    const plan = await client.roomRatePlans.create({
      code: 'BAR',
      name: 'Best Available Rate',
      currency: 'USD',
    });

    expect(plan.id).toBe('rp_1');
  });

  it('replaces plan resources and rate calendar entries', async () => {
    nock(BASE_URL)
      .put('/room-rate-plans/rp_1/resources')
      .reply(200, apiResponse([
        { id: 'binding_1', ratePlanId: 'rp_1', resourceId: 'room_1' },
      ]));
    nock(BASE_URL)
      .put('/room-rate-plans/rp_1/calendar')
      .query({ start: '2026-12-01', end: '2026-12-02' })
      .reply(200, apiResponse([
        {
          id: 'rc_1',
          ratePlanId: 'rp_1',
          resourceId: 'room_1',
          stayDate: '2026-12-01',
          currency: 'USD',
          occupancyRates: [{ occupancy: 2, amountBeforeTax: 150 }],
        },
      ]));

    const bindings = await client.roomRatePlans.replaceResources('rp_1', [
      { resourceId: 'room_1' },
    ]);
    const calendar = await client.roomRatePlans.replaceCalendar(
      'rp_1',
      '2026-12-01',
      '2026-12-02',
      [{
        resourceId: 'room_1',
        stayDate: '2026-12-01',
        currency: 'USD',
        occupancyRates: [{ occupancy: 2, amountBeforeTax: 150 }],
      }]
    );

    expect(bindings[0].resourceId).toBe('room_1');
    expect(calendar[0].stayDate).toBe('2026-12-01');
  });
});
