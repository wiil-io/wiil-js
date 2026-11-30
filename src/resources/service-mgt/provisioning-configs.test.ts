/**
 * @fileoverview Tests for Provisioning Configurations resource (read-only provisioning chains).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../client/WiilClient';
import { ProvisioningConfigChain, PaginatedResultType } from 'wiil-core-js';
import { WiilAPIError } from '../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

const createChain = (overrides: Partial<ProvisioningConfigChain> = {}): ProvisioningConfigChain => ({
  id: 'chain_123',
  chainName: 'support-voice-chain',
  description: 'Deepgram STT, support agent, ElevenLabs TTS',
  sttConfig: {
    modelId: 'model_stt_1',
    defaultLanguage: 'en-US',
  },
  agentConfigurationId: 'agent_123',
  ttsConfig: {
    modelId: 'model_tts_1',
    voiceId: 'adam',
    isCustomVoice: false,
    defaultLanguage: 'en-US',
    voiceSettings: { stability: 0.75 },
  },
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...overrides,
});

describe('ProvisioningConfigurationsResource', () => {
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

  it('should be read-only', () => {
    for (const method of ['create', 'update', 'delete']) {
      expect(method in client.provisioningConfigs).toBe(false);
    }
  });

  describe('get', () => {
    it('should retrieve a provisioning chain by ID', async () => {
      const mockResponse = createChain();

      nock(BASE_URL)
        .get('/provisioning-configurations/chain_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.provisioningConfigs.get('chain_123');

      expect(result.id).toBe('chain_123');
      expect(result.chainName).toBe('support-voice-chain');
      expect(result.agentConfigurationId).toBe('agent_123');
      expect(result.sttConfig.modelId).toBe('model_stt_1');
      expect(result.ttsConfig.voiceId).toBe('adam');
    });

    it('should throw API error when configuration not found', async () => {
      nock(BASE_URL)
        .get('/provisioning-configurations/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Provisioning configuration not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.provisioningConfigs.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByChainName', () => {
    it('should retrieve a provisioning chain by chain name', async () => {
      const mockResponse = createChain();

      nock(BASE_URL)
        .get('/provisioning-configurations/by-chain-name/support-voice-chain')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.provisioningConfigs.getByChainName('support-voice-chain');

      expect(result.id).toBe('chain_123');
      expect(result.chainName).toBe('support-voice-chain');
    });

    it('should URL-encode the chain name', async () => {
      const mockResponse = createChain({ chainName: 'Support Voice/Chain' });

      nock(BASE_URL)
        .get('/provisioning-configurations/by-chain-name/Support%20Voice%2FChain')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.provisioningConfigs.getByChainName('Support Voice/Chain');

      expect(result.chainName).toBe('Support Voice/Chain');
    });
  });

  describe('list', () => {
    it('should list provisioning chains with pagination', async () => {
      const mockResponse: PaginatedResultType<ProvisioningConfigChain> = {
        data: [createChain({ id: 'chain_1' }), createChain({ id: 'chain_2', chainName: 'sales-voice-chain' })],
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
        .get('/provisioning-configurations/provisioning')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.provisioningConfigs.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
      expect(result.data[1].chainName).toBe('sales-voice-chain');
    });

    it('should pass custom pagination parameters', async () => {
      const mockResponse: PaginatedResultType<ProvisioningConfigChain> = {
        data: [],
        meta: {
          page: 2,
          pageSize: 10,
          totalCount: 12,
          totalPages: 2,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      };

      nock(BASE_URL)
        .get('/provisioning-configurations/provisioning')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.provisioningConfigs.list({ page: 2, pageSize: 10 });

      expect(result.meta.page).toBe(2);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });
});
