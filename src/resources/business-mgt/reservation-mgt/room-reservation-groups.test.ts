import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';

const BASE_URL = 'https://api.wiil.io/v1';

const apiResponse = (data: unknown) => ({
  success: true,
  data,
  timestamp: '2026-12-01T00:00:00.000Z',
});

describe('RoomReservationGroupsResource', () => {
  let client: WiilClient;

  beforeEach(() => {
    client = new WiilClient({ apiKey: 'test-api-key', baseUrl: BASE_URL });
  });

  afterEach(() => {
    nock.cleanAll();
  });

  it('creates a group and returns the public model', async () => {
    nock(BASE_URL)
      .post('/room-reservation-groups', { notes: 'Family booking' })
      .reply(200, apiResponse({
        id: 'group_1',
        notes: 'Family booking',
      }));

    const group = await client.roomReservationGroups.create({
      notes: 'Family booking',
    });

    expect(group.id).toBe('group_1');
    expect(group).not.toHaveProperty('organizationId');
  });

  it('gets and updates a group', async () => {
    nock(BASE_URL)
      .get('/room-reservation-groups/group_1')
      .reply(200, apiResponse({ id: 'group_1', notes: 'Original' }));
    nock(BASE_URL)
      .patch('/room-reservation-groups/group_1', {
        id: 'group_1',
        notes: 'Updated',
      })
      .reply(200, apiResponse({ id: 'group_1', notes: 'Updated' }));

    const existing = await client.roomReservationGroups.get('group_1');
    const updated = await client.roomReservationGroups.update({
      id: 'group_1',
      notes: 'Updated',
    });

    expect(existing.notes).toBe('Original');
    expect(updated.notes).toBe('Updated');
  });

  it('gets group members', async () => {
    nock(BASE_URL)
      .get('/room-reservation-groups/group_1/members')
      .reply(200, apiResponse([
        {
          id: 'member_1',
          groupId: 'group_1',
          reservationId: 'reservation_1',
        },
      ]));

    const members = await client.roomReservationGroups.getMembers('group_1');

    expect(members[0].reservationId).toBe('reservation_1');
  });

  it('replaces group members', async () => {
    nock(BASE_URL)
      .put('/room-reservation-groups/group_1/members', ['reservation_1'])
      .reply(200, apiResponse([
        {
          id: 'member_1',
          groupId: 'group_1',
          reservationId: 'reservation_1',
        },
      ]));

    const members = await client.roomReservationGroups.replaceMembers(
      'group_1',
      ['reservation_1']
    );

    expect(members[0].reservationId).toBe('reservation_1');
    expect(members[0]).not.toHaveProperty('organizationId');
  });
});
