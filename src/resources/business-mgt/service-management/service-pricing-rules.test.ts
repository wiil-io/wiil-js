/**
 * @fileoverview Tests for Service Pricing Rules resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  ServicePricingRule,
  ServicePricingRuleCondition,
  CreateServicePricingRule,
  UpdateServicePricingRule,
  PaginatedResultType,
  PricingRuleAdjustmentType,
  PricingRuleApplyLevel,
  PricingChannel,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';
const TIMESTAMP = 1735689600;
const DAY = 24 * 60 * 60;

const ALL_SERVICES_CONDITION: ServicePricingRuleCondition = {
  daysOfWeek: [],
  allServices: true,
  serviceIdsAny: [],
  serviceIdsAll: [],
  channel: PricingChannel.ALL,
};

/**
 * Builds a service pricing rule create payload with the schema defaults made explicit.
 */
function buildCreateInput(overrides: Partial<CreateServicePricingRule> = {}): CreateServicePricingRule {
  return {
    name: 'Weekend Special',
    applyLevel: PricingRuleApplyLevel.ORDER,
    isStackable: true,
    priority: 0,
    condition: ALL_SERVICES_CONDITION,
    action: {
      adjustmentType: PricingRuleAdjustmentType.PERCENTAGE,
      adjustmentValue: 15,
      currency: 'USD',
    },
    isActive: true,
    ...overrides,
  };
}

/**
 * Builds a service pricing rule shaped like the API response.
 */
function buildRule(overrides: Partial<ServicePricingRule> = {}): ServicePricingRule {
  return {
    id: 'rule_123',
    ...buildCreateInput(),
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

function buildPage(
  data: ServicePricingRule[],
  meta: Partial<PaginatedResultType<ServicePricingRule>['meta']> = {}
): PaginatedResultType<ServicePricingRule> {
  return {
    data,
    meta: {
      page: 1,
      pageSize: 20,
      totalCount: data.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      ...meta,
    },
  };
}

describe('ServicePricingRulesResource', () => {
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
    it('should create a service pricing rule with basic details', async () => {
      const input = buildCreateInput({
        condition: { ...ALL_SERVICES_CONDITION, daysOfWeek: [0, 6] },
      });

      const mockResponse = buildRule({ condition: input.condition });

      nock(BASE_URL)
        .post('/service-pricing-rules', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.create(input);

      expect(result.id).toBe('rule_123');
      expect(result.name).toBe('Weekend Special');
      expect(result.action.adjustmentType).toBe(PricingRuleAdjustmentType.PERCENTAGE);
      expect(result.action.adjustmentValue).toBe(15);
    });

    it('should create a pricing rule with time-based conditions', async () => {
      const input = buildCreateInput({
        name: 'Happy Hour',
        applyLevel: PricingRuleApplyLevel.ITEM,
        condition: {
          ...ALL_SERVICES_CONDITION,
          daysOfWeek: [1, 2, 3, 4, 5],
          startMinute: 960,
          endMinute: 1080,
        },
        action: {
          adjustmentType: PricingRuleAdjustmentType.PERCENTAGE,
          adjustmentValue: 20,
          currency: 'USD',
        },
        priority: 10,
        isStackable: false,
      });

      const mockResponse = buildRule({ id: 'rule_456', ...input });

      nock(BASE_URL)
        .post('/service-pricing-rules', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.create(input);

      expect(result.applyLevel).toBe(PricingRuleApplyLevel.ITEM);
      expect(result.condition.startMinute).toBe(960);
      expect(result.condition.endMinute).toBe(1080);
      expect(result.priority).toBe(10);
      expect(result.isStackable).toBe(false);
    });

    it('should create a pricing rule with fixed adjustment', async () => {
      const input = buildCreateInput({
        name: 'Flat Discount',
        condition: { ...ALL_SERVICES_CONDITION, channel: PricingChannel.DIRECT },
        action: {
          adjustmentType: PricingRuleAdjustmentType.FIXED,
          adjustmentValue: 10.00,
          currency: 'USD',
          maxAdjustmentAmount: 25,
        },
      });

      const mockResponse = buildRule({ id: 'rule_789', ...input });

      nock(BASE_URL)
        .post('/service-pricing-rules', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.create(input);

      expect(result.action.adjustmentType).toBe(PricingRuleAdjustmentType.FIXED);
      expect(result.action.maxAdjustmentAmount).toBe(25);
      expect(result.condition.channel).toBe(PricingChannel.DIRECT);
    });

    it('should create a pricing rule with service-specific targeting', async () => {
      const input = buildCreateInput({
        name: 'Premium Service Discount',
        locationId: 'loc_123',
        condition: {
          ...ALL_SERVICES_CONDITION,
          allServices: false,
          serviceIdsAny: ['svc_123', 'svc_456'],
        },
        action: {
          adjustmentType: PricingRuleAdjustmentType.PERCENTAGE,
          adjustmentValue: 10,
          currency: 'USD',
        },
      });

      const mockResponse = buildRule({ id: 'rule_service', ...input });

      nock(BASE_URL)
        .post('/service-pricing-rules', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.create(input);

      expect(result.locationId).toBe('loc_123');
      expect(result.condition.allServices).toBe(false);
      expect(result.condition.serviceIdsAny).toHaveLength(2);
    });

    it('should create a pricing rule with effective dates in Unix seconds', async () => {
      const effectiveFrom = TIMESTAMP;
      const effectiveTo = TIMESTAMP + 30 * DAY;

      const input = buildCreateInput({
        name: 'Summer Promo',
        action: {
          adjustmentType: PricingRuleAdjustmentType.PERCENTAGE,
          adjustmentValue: 25,
          currency: 'USD',
        },
        effectiveFrom,
        effectiveTo,
      });

      const mockResponse = buildRule({ id: 'rule_summer', ...input });

      nock(BASE_URL)
        .post('/service-pricing-rules', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.create(input);

      expect(result.effectiveFrom).toBe(effectiveFrom);
      expect(result.effectiveTo).toBe(effectiveTo);
    });

    it('should throw validation error for a negative adjustment value', async () => {
      const input = buildCreateInput({
        action: {
          adjustmentType: PricingRuleAdjustmentType.PERCENTAGE,
          adjustmentValue: -15,
          currency: 'USD',
        },
      });

      await expect(
        client.servicePricingRules.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a service pricing rule by ID', async () => {
      const mockResponse = buildRule({
        priority: 5,
        condition: { ...ALL_SERVICES_CONDITION, daysOfWeek: [0, 6] },
      });

      nock(BASE_URL)
        .get('/service-pricing-rules/rule_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.get('rule_123');

      expect(result.id).toBe('rule_123');
      expect(result.name).toBe('Weekend Special');
      expect(result.priority).toBe(5);
    });

    it('should throw API error when rule not found', async () => {
      nock(BASE_URL)
        .get('/service-pricing-rules/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Service pricing rule not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.servicePricingRules.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('update', () => {
    it('should update a pricing rule name and priority', async () => {
      const input: UpdateServicePricingRule = {
        id: 'rule_123',
        name: 'Extended Happy Hour',
        priority: 15,
      };

      const mockResponse = buildRule({ name: 'Extended Happy Hour', priority: 15 });

      nock(BASE_URL)
        .patch('/service-pricing-rules/rule_123', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.update(input);

      expect(result.name).toBe('Extended Happy Hour');
      expect(result.priority).toBe(15);
    });

    it('should update adjustment value', async () => {
      const input: UpdateServicePricingRule = {
        id: 'rule_456',
        action: {
          adjustmentType: PricingRuleAdjustmentType.PERCENTAGE,
          adjustmentValue: 30,
          currency: 'USD',
        },
      };

      const mockResponse = buildRule({ id: 'rule_456', name: 'Summer Sale', action: input.action });

      nock(BASE_URL)
        .patch('/service-pricing-rules/rule_456', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.update(input);

      expect(result.action.adjustmentValue).toBe(30);
    });

    it('should update effective end date in Unix seconds', async () => {
      const input: UpdateServicePricingRule = {
        id: 'rule_summer',
        effectiveTo: TIMESTAMP + 60 * DAY,
      };

      const mockResponse = buildRule({
        id: 'rule_summer',
        effectiveFrom: TIMESTAMP,
        effectiveTo: TIMESTAMP + 60 * DAY,
      });

      nock(BASE_URL)
        .patch('/service-pricing-rules/rule_summer', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.update(input);

      expect(result.effectiveTo).toBe(TIMESTAMP + 60 * DAY);
    });

    it('should deactivate a pricing rule', async () => {
      const input: UpdateServicePricingRule = {
        id: 'rule_789',
        isActive: false,
      };

      const mockResponse = buildRule({ id: 'rule_789', name: 'Old Promo', isActive: false });

      nock(BASE_URL)
        .patch('/service-pricing-rules/rule_789', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.update(input);

      expect(result.isActive).toBe(false);
    });
  });

  describe('delete', () => {
    it('should delete a service pricing rule', async () => {
      nock(BASE_URL)
        .delete('/service-pricing-rules/rule_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.delete('rule_123');
      expect(result).toBe(true);
    });

    it('should throw API error when rule not found', async () => {
      nock(BASE_URL)
        .delete('/service-pricing-rules/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Service pricing rule not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.servicePricingRules.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list service pricing rules with pagination', async () => {
      const mockResponse = buildPage([
        buildRule({ id: 'rule_1', name: 'Weekend Special' }),
        buildRule({
          id: 'rule_2',
          name: 'Flat Discount',
          action: { adjustmentType: PricingRuleAdjustmentType.FIXED, adjustmentValue: 5, currency: 'USD' },
        }),
      ]);

      nock(BASE_URL)
        .get('/service-pricing-rules')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
      expect(result.data[0].name).toBe('Weekend Special');
      expect(result.data[1].action.adjustmentType).toBe(PricingRuleAdjustmentType.FIXED);
    });

    it('should list rules with custom pagination parameters', async () => {
      const mockResponse = buildPage([], {
        page: 2,
        pageSize: 10,
        totalCount: 25,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      });

      nock(BASE_URL)
        .get('/service-pricing-rules')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.list({
        page: 2,
        pageSize: 10,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.pageSize).toBe(10);
      expect(result.meta.hasNextPage).toBe(true);
    });
  });

  describe('createBatch', () => {
    it('should create multiple pricing rules in batch', async () => {
      const input: CreateServicePricingRule[] = [
        buildCreateInput({
          name: 'Monday Special',
          condition: { ...ALL_SERVICES_CONDITION, daysOfWeek: [1] },
        }),
        buildCreateInput({
          name: 'Tuesday Special',
          condition: { ...ALL_SERVICES_CONDITION, daysOfWeek: [2] },
        }),
      ];

      const mockResponse = buildPage(
        [
          buildRule({ id: 'rule_1', ...input[0] }),
          buildRule({ id: 'rule_2', ...input[1] }),
        ],
        { pageSize: 2 }
      );

      nock(BASE_URL)
        .post('/service-pricing-rules/batch', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.servicePricingRules.createBatch(input);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('Monday Special');
      expect(result.data[1].name).toBe('Tuesday Special');
    });

    it('should throw validation error when batch exceeds limit', async () => {
      const input: CreateServicePricingRule[] = Array(51).fill(buildCreateInput());

      await expect(
        client.servicePricingRules.createBatch(input)
      ).rejects.toThrow('Batch size exceeds maximum limit of 50');
    });
  });
});
