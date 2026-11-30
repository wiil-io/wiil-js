/**
 * @fileoverview Tests for Service Location Configurations resource.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

function buildConfig(overrides: Record<string, unknown> = {}) {
  return {
    id: 'slc_123',
    serviceId: 'service_123',
    locationId: 'location_123',
    isAvailable: true,
    isBookable: true,
    priceOverride: null,
    durationOverride: null,
    bufferTimeOverride: null,
    assignedStaffIds: [],
    primaryStaffId: null,
    displayOrderOverride: null,
    availableFrom: null,
    availableUntil: null,
    ...overrides,
  };
}

describe('ServiceLocationConfigsResource', () => {
  let client: WiilClient;

  beforeEach(() => {
    client = new WiilClient({ apiKey: API_KEY, baseUrl: BASE_URL });
  });

  afterEach(() => {
    nock.cleanAll();
  });

  it('lists location configs for a service with pagination', async () => {
    nock(BASE_URL)
      .get('/business-services/service_123/location-configs')
      .query({ page: '2', pageSize: '10' })
      .reply(200, {
        success: true,
        data: {
          data: [buildConfig()],
          meta: {
            page: 2,
            pageSize: 10,
            totalCount: 1,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: true,
          },
        },
        metadata: { timestamp: Date.now(), version: 'v1' },
      });

    const result = await client.serviceLocationConfigs.list('service_123', {
      page: 2,
      pageSize: 10,
    });

    expect(result.data[0].id).toBe('slc_123');
    expect(result.meta.page).toBe(2);
    expect(nock.isDone()).toBe(true);
  });

  it('gets a location config by service and config ID', async () => {
    nock(BASE_URL)
      .get('/business-services/service_123/location-configs/slc_123')
      .reply(200, {
        success: true,
        data: buildConfig(),
        metadata: { timestamp: Date.now(), version: 'v1' },
      });

    const result = await client.serviceLocationConfigs.get('service_123', 'slc_123');

    expect(result.locationId).toBe('location_123');
    expect(nock.isDone()).toBe(true);
  });

  it('creates a location config and supplies schema defaults', async () => {
    nock(BASE_URL)
      .post('/business-services/service_123/location-configs', {
        serviceId: 'service_123',
        locationId: 'location_123',
        isAvailable: true,
        isBookable: true,
        priceOverride: null,
        durationOverride: null,
        bufferTimeOverride: null,
        assignedStaffIds: [],
        primaryStaffId: null,
        displayOrderOverride: null,
        availableFrom: null,
        availableUntil: null,
      })
      .reply(201, {
        success: true,
        data: buildConfig(),
        metadata: { timestamp: Date.now(), version: 'v1' },
      });

    const result = await client.serviceLocationConfigs.create('service_123', {
      locationId: 'location_123',
    });

    expect(result.id).toBe('slc_123');
    expect(nock.isDone()).toBe(true);
  });

  it('updates a location config without injecting omitted defaults', async () => {
    nock(BASE_URL)
      .patch('/business-services/service_123/location-configs/slc_123', {
        id: 'slc_123',
        isAvailable: false,
      })
      .reply(200, {
        success: true,
        data: buildConfig({ isAvailable: false }),
        metadata: { timestamp: Date.now(), version: 'v1' },
      });

    const result = await client.serviceLocationConfigs.update('service_123', {
      id: 'slc_123',
      isAvailable: false,
    });

    expect(result.isAvailable).toBe(false);
    expect(nock.isDone()).toBe(true);
  });

  it('deletes a location config', async () => {
    nock(BASE_URL)
      .delete('/business-services/service_123/location-configs/slc_123')
      .reply(200, {
        success: true,
        data: true,
        metadata: { timestamp: Date.now(), version: 'v1' },
      });

    await expect(
      client.serviceLocationConfigs.delete('service_123', 'slc_123')
    ).resolves.toBe(true);
    expect(nock.isDone()).toBe(true);
  });
});
