/**
 * @fileoverview Tests for Menu Item Variants resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import { MenuItemVariant, CreateMenuItemVariant, PaginatedResultType } from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

describe('MenuItemVariantsResource', () => {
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
    it('should create a new menu item variant', async () => {
      const input = {
        menuItemId: 'item_123',
        name: 'Large',
        price: 5.99,
        isAvailable: true,
        isActive: true,
        isDefault: false,
      };

      const mockResponse: MenuItemVariant = {
        id: 'variant_123',
        menuItemId: 'item_123',
        name: 'Large',
        price: 5.99,
        isAvailable: true,
        isActive: true,
        isDefault: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      nock(BASE_URL)
        .post('/menu-management/variants', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.create(input);

      expect(result.id).toBe('variant_123');
      expect(result.name).toBe('Large');
      expect(result.price).toBe(5.99);
      expect(result.isDefault).toBe(false);
    });

    it('should create a default variant', async () => {
      const input = {
        menuItemId: 'item_456',
        name: 'Regular',
        price: 3.99,
        isAvailable: true,
        isActive: true,
        isDefault: true,
      };

      const mockResponse: MenuItemVariant = {
        id: 'variant_456',
        menuItemId: 'item_456',
        name: 'Regular',
        price: 3.99,
        isAvailable: true,
        isActive: true,
        isDefault: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      nock(BASE_URL)
        .post('/menu-management/variants', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.create(input);

      expect(result.id).toBe('variant_456');
      expect(result.isDefault).toBe(true);
    });
  });

  describe('get', () => {
    it('should retrieve a menu item variant by ID', async () => {
      const mockResponse: MenuItemVariant = {
        id: 'variant_123',
        menuItemId: 'item_123',
        name: 'Medium',
        price: 4.49,
        isAvailable: true,
        isActive: true,
        isDefault: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      nock(BASE_URL)
        .get('/menu-management/variants/variant_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.get('variant_123');

      expect(result.id).toBe('variant_123');
      expect(result.name).toBe('Medium');
      expect(result.price).toBe(4.49);
    });

    it('should throw API error when variant not found', async () => {
      nock(BASE_URL)
        .get('/menu-management/variants/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Menu item variant not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.menuItemVariants.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getDefault', () => {
    it('should retrieve the default variant for a menu item', async () => {
      const mockResponse: MenuItemVariant = {
        id: 'variant_default',
        menuItemId: 'item_123',
        name: 'Regular',
        price: 3.49,
        isAvailable: true,
        isActive: true,
        isDefault: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      nock(BASE_URL)
        .get('/menu-management/variants/default/item_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.getDefault('item_123');

      expect(result?.isDefault).toBe(true);
      expect(result?.name).toBe('Regular');
    });

    it('should return null when no default variant exists', async () => {
      nock(BASE_URL)
        .get('/menu-management/variants/default/item_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: null,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.getDefault('item_123');
      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a menu item variant', async () => {
      const updateData = {
        id: 'variant_123',
        name: 'Extra Large',
        price: 6.99,
      };

      const mockResponse: MenuItemVariant = {
        id: 'variant_123',
        menuItemId: 'item_123',
        name: 'Extra Large',
        price: 6.99,
        isAvailable: true,
        isActive: true,
        isDefault: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      nock(BASE_URL)
        .patch('/menu-management/variants/variant_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.update('variant_123', updateData);

      expect(result.name).toBe('Extra Large');
      expect(result.price).toBe(6.99);
    });

    it('should update isDefault status', async () => {
      const updateData = {
        id: 'variant_123',
        isDefault: true,
      };

      const mockResponse: MenuItemVariant = {
        id: 'variant_123',
        menuItemId: 'item_123',
        name: 'Large',
        price: 5.99,
        isAvailable: true,
        isActive: true,
        isDefault: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      nock(BASE_URL)
        .patch('/menu-management/variants/variant_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.update('variant_123', updateData);

      expect(result.isDefault).toBe(true);
    });
  });

  describe('delete', () => {
    it('should delete a menu item variant', async () => {
      nock(BASE_URL)
        .delete('/menu-management/variants/variant_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.delete('variant_123');
      expect(result).toBe(true);
    });

    it('should throw API error when variant not found', async () => {
      nock(BASE_URL)
        .delete('/menu-management/variants/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Menu item variant not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.menuItemVariants.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('createBatch', () => {
    it('should create multiple menu item variants in batch', async () => {
      const inputData = [
        { menuItemId: 'item_1', name: 'Small', price: 2.99, isAvailable: true, isActive: true, isDefault: false },
        { menuItemId: 'item_1', name: 'Medium', price: 3.99, isAvailable: true, isActive: true, isDefault: true },
        { menuItemId: 'item_1', name: 'Large', price: 4.99, isAvailable: true, isActive: true, isDefault: false },
      ];

      const mockVariants: MenuItemVariant[] = [
        {
          id: 'variant_1',
          menuItemId: 'item_1',
          name: 'Small',
          price: 2.99,
          isAvailable: true,
          isActive: true,
          isDefault: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        {
          id: 'variant_2',
          menuItemId: 'item_1',
          name: 'Medium',
          price: 3.99,
          isAvailable: true,
          isActive: true,
          isDefault: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        {
          id: 'variant_3',
          menuItemId: 'item_1',
          name: 'Large',
          price: 4.99,
          isAvailable: true,
          isActive: true,
          isDefault: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ];

      const mockResponse: PaginatedResultType<MenuItemVariant> = {
        data: mockVariants,
        meta: {
          page: 1,
          pageSize: 3,
          totalCount: 3,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };

      nock(BASE_URL)
        .post('/menu-management/variants/batch', inputData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuItemVariants.createBatch(inputData);

      expect(result.data).toHaveLength(3);
      expect(result.data[0].name).toBe('Small');
      expect(result.data[1].name).toBe('Medium');
      expect(result.data[2].name).toBe('Large');
    });

    it('should throw validation error when an item has no price', async () => {
      const inputData = [
        { menuItemId: 'item_1', name: 'Small', isAvailable: true, isActive: true, isDefault: false },
      ] as unknown as CreateMenuItemVariant[];

      await expect(
        client.menuItemVariants.createBatch(inputData)
      ).rejects.toThrow(WiilValidationError);
    });

    it('should throw validation error when batch size exceeds limit', async () => {
      const oversizedBatch = Array.from({ length: 101 }, (_, i) => ({
        menuItemId: 'item_1',
        name: `Variant ${i}`,
        price: 1.99,
        isAvailable: true,
        isActive: true,
        isDefault: false,
      }));

      await expect(
        client.menuItemVariants.createBatch(oversizedBatch)
      ).rejects.toThrow(WiilValidationError);
    });
  });
});
