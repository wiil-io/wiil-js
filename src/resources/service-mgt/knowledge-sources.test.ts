/**
 * @fileoverview Tests for Knowledge Sources resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../client/WiilClient';
import {
  CreateBusinessWebsiteKnowledgeSource,
  KnowledgeSource,
  PaginatedResultType,
  KnowledgeTypes,
  KnowledgeBaseProcessingStatus,
  StorageTier,
} from 'wiil-core-js';
import { CreateBusinessWebsiteKnowledgeSourceSchema } from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

describe('KnowledgeSourcesResource', () => {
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

  describe('get', () => {
    it('should retrieve a knowledge source by ID', async () => {
      const mockResponse: KnowledgeSource = {
        id: 'ks_123',
        name: 'Product Documentation',
        sourceType: KnowledgeTypes.DOCUMENT,
        request_success: true,
        processingStatus: KnowledgeBaseProcessingStatus.COMPLETED,
        storage_tier: StorageTier.FIRESTORE,
        access_count: 42,
        is_compressed: false,
        metadata: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      nock(BASE_URL)
        .get('/knowledge-sources/ks_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.knowledgeSources.get('ks_123');

      expect(result.id).toBe('ks_123');
      expect(result.name).toBe('Product Documentation');
      expect(result.sourceType).toBe(KnowledgeTypes.DOCUMENT);
    });

    it('should throw API error when knowledge source not found', async () => {
      nock(BASE_URL)
        .get('/knowledge-sources/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Knowledge source not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.knowledgeSources.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list knowledge sources with pagination', async () => {
      const mockSources: KnowledgeSource[] = [
        {
          id: 'ks_1',
          name: 'Source 1',
          sourceType: KnowledgeTypes.DOCUMENT,
          request_success: true,
          processingStatus: KnowledgeBaseProcessingStatus.COMPLETED,
          storage_tier: StorageTier.FIRESTORE,
          access_count: 10,
          is_compressed: false,
          metadata: {},
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        {
          id: 'ks_2',
          name: 'Source 2',
          sourceType: KnowledgeTypes.URL,
          request_success: true,
          processingStatus: KnowledgeBaseProcessingStatus.COMPLETED,
          storage_tier: StorageTier.CLOUD_STORAGE_STANDARD,
          access_count: 5,
          is_compressed: true,
          compression_ratio: 0.6,
          metadata: {},
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ];

      const mockResponse: PaginatedResultType<KnowledgeSource> = {
        data: mockSources,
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
        .get('/knowledge-sources')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.knowledgeSources.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
      expect(result.meta.page).toBe(1);
    });
  });

  describe('createText', () => {
    const content = 'Our store is open Monday through Friday from 9am to 6pm. '.repeat(20);

    it('should create a text knowledge source with the merge strategy', async () => {
      const input = {
        name: 'Store Hours',
        content,
        metadata: { category: 'hours' },
        merge_strategy: 'merge' as const,
      };

      const mockResponse: KnowledgeSource = {
        id: 'ks_text',
        name: 'Store Hours',
        sourceType: KnowledgeTypes.CORPUS,
        request_success: true,
        processingStatus: KnowledgeBaseProcessingStatus.PENDING,
        storage_tier: StorageTier.FIRESTORE,
        access_count: 0,
        is_compressed: false,
        metadata: { category: 'hours' },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      nock(BASE_URL)
        .post('/knowledge-sources/text', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.knowledgeSources.createText(input);

      expect(result.id).toBe('ks_text');
      expect(result.sourceType).toBe(KnowledgeTypes.CORPUS);
      expect(result.processingStatus).toBe(KnowledgeBaseProcessingStatus.PENDING);
    });

    it('should send the overwrite merge strategy when requested', async () => {
      const input = {
        content,
        merge_strategy: 'overwrite' as const,
      };

      nock(BASE_URL)
        .post('/knowledge-sources/text', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: {
            id: 'ks_text',
            name: 'Generated name',
            sourceType: KnowledgeTypes.CORPUS,
            request_success: true,
            processingStatus: KnowledgeBaseProcessingStatus.PENDING,
            storage_tier: StorageTier.FIRESTORE,
            access_count: 0,
            is_compressed: false,
            metadata: {},
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.knowledgeSources.createText(input);

      expect(result.id).toBe('ks_text');
    });

    it('should throw validation error when content is shorter than 1000 characters', async () => {
      await expect(
        client.knowledgeSources.createText({ content: 'Too short', merge_strategy: 'merge' })
      ).rejects.toThrow(WiilValidationError);
    });

    it('should throw validation error for an unknown merge strategy', async () => {
      await expect(
        client.knowledgeSources.createText({
          content,
          merge_strategy: 'append' as unknown as 'merge',
        })
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('createBusinessWebsite', () => {
    it('should create a knowledge source by crawling a business website', async () => {
      const input: CreateBusinessWebsiteKnowledgeSource = {
        name: 'Company Website',
        sourceType: KnowledgeTypes.BUSINESS_WEBSITE,
        websiteUrl: 'https://example.com',
      };

      nock(BASE_URL)
        .post('/knowledge-sources/business-website', CreateBusinessWebsiteKnowledgeSourceSchema.parse(input))
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(201, {
          success: true,
          data: {
            id: 'ks_website',
            name: 'Company Website',
            sourceType: KnowledgeTypes.BUSINESS_WEBSITE,
            request_success: true,
            processingStatus: KnowledgeBaseProcessingStatus.PENDING,
            storage_tier: StorageTier.FIRESTORE,
            access_count: 0,
            is_compressed: false,
            metadata: {},
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.knowledgeSources.createBusinessWebsite(input);

      expect(result.id).toBe('ks_website');
      expect(result.sourceType).toBe(KnowledgeTypes.BUSINESS_WEBSITE);
      expect(nock.isDone()).toBe(true);
    });
  });
});
