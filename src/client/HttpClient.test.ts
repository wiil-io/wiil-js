/**
 * @fileoverview Tests for the request body HttpClient sends after validation.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from './WiilClient';
import { CreateCustomer, CreateProject } from 'wiil-core-js';
import { WiilValidationError } from '../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

describe('HttpClient request body', () => {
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

  it('sends the validated payload: unknown and server-managed fields dropped, defaults applied', async () => {
    const input = { name: 'Staging', isDefault: true, unknownField: 'ignored' } as unknown as CreateProject;

    const scope = nock(BASE_URL)
      .post('/projects', (body) => JSON.stringify(body) === JSON.stringify({ name: 'Staging', serviceStatus: 'active' }))
      .reply(200, { success: true, data: { id: 'proj_1', name: 'Staging' } });

    await client.projects.create(input);

    expect(scope.isDone()).toBe(true);
  });

  it('sends normalized values', async () => {
    const input = { phone_number: '12125551234', firstname: 'Ada' } as CreateCustomer;

    const scope = nock(BASE_URL)
      .post('/customers', (body) => body.phone_number === '+12125551234' && body.firstname === 'Ada')
      .reply(200, { success: true, data: { id: 'cust_1' } });

    await client.customers.create(input);

    expect(scope.isDone()).toBe(true);
  });

  it('sends nothing when validation fails', async () => {
    const scope = nock(BASE_URL).post('/customers').reply(200, { success: true, data: {} });

    await expect(client.customers.create({ phone_number: 'not-a-phone' } as CreateCustomer)).rejects.toThrow(WiilValidationError);

    expect(scope.isDone()).toBe(false);
  });
});
