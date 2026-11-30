/**
 * @fileoverview Tests for Appointment Field Configs resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import { BusinessIntegrationProvider, BusinessSupportServices } from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';
const TIMESTAMP = 1735689600;

/**
 * Builds an appointment field config shaped like the API response.
 */
function buildConfig(overrides: Record<string, unknown> = {}) {
  return {
    id: 'afc_123',
    fields: [],
    groups: [],
    reuseDetails: false,
    ensureEmail: false,
    ensurePhone: false,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

describe('AppointmentFieldConfigsResource', () => {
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
    it('should create an appointment field config with basic fields', async () => {
      const input = {
        fields: [
          { fieldKey: 'allergies', fieldType: 'text', label: 'Allergies' },
          { fieldKey: 'notes', fieldType: 'textarea', label: 'Special Notes' },
        ],
        groups: [],
        reuseDetails: true,
        ensureEmail: true,
        ensurePhone: true,
      };

      const mockResponse = buildConfig({ ...input });

      nock(BASE_URL)
        .post('/appointment-field-configs', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.create(input);

      expect(result.id).toBe('afc_123');
      expect(result.fields).toHaveLength(2);
      expect(result.reuseDetails).toBe(true);
      expect(result.ensureEmail).toBe(true);
      expect(result.ensurePhone).toBe(true);
    });

    it('should create a field config with groups', async () => {
      const input = {
        fields: [
          { fieldKey: 'medical_history', fieldType: 'textarea', label: 'Medical History', groupKey: 'medical' },
          { fieldKey: 'allergies', fieldType: 'text', label: 'Allergies', groupKey: 'medical' },
          { fieldKey: 'hair_length', fieldType: 'select', label: 'Hair Length', groupKey: 'preferences' },
        ],
        groups: [
          { groupKey: 'medical', label: 'Medical Information' },
          { groupKey: 'preferences', label: 'Style Preferences' },
        ],
        reuseDetails: false,
        ensureEmail: false,
        ensurePhone: false,
      };

      const mockResponse = buildConfig({ id: 'afc_456', ...input });

      nock(BASE_URL)
        .post('/appointment-field-configs', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.create(input);

      expect(result.fields).toHaveLength(3);
      expect(result.groups).toHaveLength(2);
      expect(result.groups[0].label).toBe('Medical Information');
    });

    it('should create a field config with select field options and validation', async () => {
      const input = {
        fields: [
          {
            fieldKey: 'hair_length',
            fieldType: 'select',
            label: 'Hair Length',
            validation: { required: true },
            options: [
              { value: 'short', label: 'Short' },
              { value: 'medium', label: 'Medium' },
              { value: 'long', label: 'Long' },
            ],
          },
        ],
        groups: [],
        reuseDetails: true,
        ensureEmail: false,
        ensurePhone: false,
      };

      const mockResponse = buildConfig({ id: 'afc_789', ...input });

      nock(BASE_URL)
        .post('/appointment-field-configs', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.create(input);

      expect(result.fields[0].options).toHaveLength(3);
      expect(result.fields[0].fieldKey).toBe('hair_length');
      expect(result.fields[0].validation?.required).toBe(true);
    });

    it('should create a field config scoped to a support service with channel mappings', async () => {
      const input = {
        fields: [],
        groups: [],
        reuseDetails: false,
        ensureEmail: true,
        ensurePhone: false,
        supportService: BusinessSupportServices.APPOINTMENT_MANAGEMENT,
        channelMappings: [
          {
            businessIntegrationConfigurationId: 'bic_1',
            businessIntegrationProvider: BusinessIntegrationProvider.ZOHO_BOOKINGS,
            externalFieldConfigId: 'zb_form_1',
          },
        ],
      };

      const mockResponse = buildConfig({ id: 'afc_scoped', ...input });

      nock(BASE_URL)
        .post('/appointment-field-configs', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.create(input);

      expect(result.supportService).toBe(BusinessSupportServices.APPOINTMENT_MANAGEMENT);
      expect(result.channelMappings![0].externalFieldConfigId).toBe('zb_form_1');
    });

    it('should create a minimal field config', async () => {
      const input = {
        fields: [],
        groups: [],
        reuseDetails: false,
        ensureEmail: false,
        ensurePhone: false,
      };

      const mockResponse = buildConfig({ id: 'afc_minimal' });

      nock(BASE_URL)
        .post('/appointment-field-configs', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.create(input);

      expect(result.fields).toHaveLength(0);
      expect(result.groups).toHaveLength(0);
    });

    it('should throw validation error for an invalid field key', async () => {
      const input = {
        fields: [{ fieldKey: 'HairLength', fieldType: 'text', label: 'Hair Length' }],
        groups: [],
        reuseDetails: false,
        ensureEmail: false,
        ensurePhone: false,
      };

      await expect(
        client.appointmentFieldConfigs.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve an appointment field config by ID', async () => {
      const mockResponse = buildConfig({
        fields: [{ fieldKey: 'allergies', fieldType: 'text', label: 'Allergies' }],
        reuseDetails: true,
        ensureEmail: true,
      });

      nock(BASE_URL)
        .get('/appointment-field-configs/afc_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.get('afc_123');

      expect(result.id).toBe('afc_123');
      expect(result.reuseDetails).toBe(true);
      expect(result.fields).toHaveLength(1);
    });

    it('should throw API error when config not found', async () => {
      nock(BASE_URL)
        .get('/appointment-field-configs/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Appointment field config not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.appointmentFieldConfigs.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('update', () => {
    it('should update field config fields', async () => {
      const input = {
        id: 'afc_123',
        fields: [
          { fieldKey: 'allergies', fieldType: 'text', label: 'Known Allergies', validation: { required: true } },
        ],
      };

      const mockResponse = buildConfig({
        fields: input.fields,
        reuseDetails: true,
        ensureEmail: true,
      });

      nock(BASE_URL)
        .patch('/appointment-field-configs/afc_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.update(input);

      expect(result.fields[0].label).toBe('Known Allergies');
      expect(result.fields[0].validation?.required).toBe(true);
    });

    it('should update ensure settings', async () => {
      const input = {
        id: 'afc_456',
        ensureEmail: false,
        ensurePhone: true,
      };

      const mockResponse = buildConfig({ id: 'afc_456', ensurePhone: true });

      nock(BASE_URL)
        .patch('/appointment-field-configs/afc_456', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.update(input);

      expect(result.ensureEmail).toBe(false);
      expect(result.ensurePhone).toBe(true);
    });

    it('should update reuse details setting', async () => {
      const input = {
        id: 'afc_789',
        reuseDetails: true,
      };

      const mockResponse = buildConfig({
        id: 'afc_789',
        fields: [{ fieldKey: 'notes', fieldType: 'text', label: 'Notes' }],
        reuseDetails: true,
      });

      nock(BASE_URL)
        .patch('/appointment-field-configs/afc_789', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.update(input);

      expect(result.reuseDetails).toBe(true);
    });

    it('should update groups', async () => {
      const input = {
        id: 'afc_999',
        groups: [
          { groupKey: 'contact', label: 'Contact Information' },
          { groupKey: 'medical', label: 'Medical Details' },
        ],
      };

      const mockResponse = buildConfig({ id: 'afc_999', groups: input.groups });

      nock(BASE_URL)
        .patch('/appointment-field-configs/afc_999', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.update(input);

      expect(result.groups).toHaveLength(2);
      expect(result.groups[0].groupKey).toBe('contact');
    });
  });

  describe('delete', () => {
    it('should delete an appointment field config', async () => {
      nock(BASE_URL)
        .delete('/appointment-field-configs/afc_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.delete('afc_123');
      expect(result).toBe(true);
    });

    it('should throw API error when config not found', async () => {
      nock(BASE_URL)
        .delete('/appointment-field-configs/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Appointment field config not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.appointmentFieldConfigs.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list appointment field configs with pagination', async () => {
      const mockResponse = {
        data: [
          buildConfig({ id: 'afc_1', reuseDetails: true }),
          buildConfig({ id: 'afc_2', ensureEmail: true }),
        ],
        meta: {
          page: 1,
          pageSize: 20,
          totalCount: 2,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };

      nock(BASE_URL)
        .get('/appointment-field-configs')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
    });

    it('should list configs with custom pagination parameters', async () => {
      const mockResponse = {
        data: [],
        meta: {
          page: 2,
          pageSize: 15,
          totalCount: 30,
          totalPages: 2,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      };

      nock(BASE_URL)
        .get('/appointment-field-configs')
        .query({ page: '2', pageSize: '15' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.appointmentFieldConfigs.list({
        page: 2,
        pageSize: 15,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.pageSize).toBe(15);
    });
  });
});
