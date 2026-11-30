/**
 * @fileoverview Tests for Menus resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  MenuCategory,
  BusinessMenuItem,
  CreateBusinessMenuItem,
  UpdateBusinessMenuItem,
  MenuItemCatalog,
  MenuItemVariant,
  PaginatedResultType,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

/** Builds a menu item variant as the API returns it. */
function buildVariant(overrides: Partial<MenuItemVariant> = {}): MenuItemVariant {
  return {
    id: 'variant_123',
    menuItemId: 'item_123',
    name: 'Regular',
    price: 12.99,
    isAvailable: true,
    isActive: true,
    isDefault: false,
    ...overrides,
  };
}

/** Builds a menu item catalog view as the API returns it. */
function buildMenuItemCatalog(overrides: Partial<MenuItemCatalog> = {}): MenuItemCatalog {
  return {
    id: 'item_123',
    name: 'Cheeseburger',
    modifierGroupIds: [],
    categoryId: 'category_main',
    isAlcoholic: false,
    requiresAmount: false,
    isAvailable: true,
    isActive: true,
    trackStock: false,
    variants: [buildVariant({ isDefault: true })],
    isVariantSelectable: false,
    modifierGroups: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

describe('MenusResource', () => {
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

  describe('Menu Categories', () => {
    describe('createCategory', () => {
      it('should create a new menu category', async () => {
        const input = {
          name: 'Appetizers',
          description: 'Delicious starters to begin your meal',
          displayOrder: 1,
          isDefault: false,
        };

        const mockResponse: MenuCategory = {
          id: 'category_123',
          name: 'Appetizers',
          description: 'Delicious starters to begin your meal',
          displayOrder: 1,
          isDefault: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .post('/menu-management/categories', input)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.createCategory(input);

        expect(result.id).toBe('category_123');
        expect(result.name).toBe('Appetizers');
        expect(result.displayOrder).toBe(1);
      });

      it('should create a default category', async () => {
        const input = {
          name: 'Uncategorized',
          isDefault: true,
        };

        const mockResponse: MenuCategory = {
          id: 'category_default',
          name: 'Uncategorized',
          isDefault: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .post('/menu-management/categories', input)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.createCategory(input);

        expect(result.name).toBe('Uncategorized');
        expect(result.isDefault).toBe(true);
      });
    });

    describe('getCategory', () => {
      it('should retrieve a menu category by ID', async () => {
        const mockResponse: MenuCategory = {
          id: 'category_123',
          name: 'Main Course',
          description: 'Our signature dishes',
          displayOrder: 2,
          isDefault: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .get('/menu-management/categories/category_123')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.getCategory('category_123');

        expect(result.id).toBe('category_123');
        expect(result.name).toBe('Main Course');
        expect(result.displayOrder).toBe(2);
      });

      it('should throw API error when category not found', async () => {
        nock(BASE_URL)
          .get('/menu-management/categories/invalid_id')
          .reply(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Menu category not found' },
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        await expect(
          client.menus.getCategory('invalid_id')
        ).rejects.toThrow(WiilAPIError);
      });
    });

    describe('listCategories', () => {
      it('should list menu categories with pagination', async () => {
        const mockCategories: MenuCategory[] = [
          {
            id: 'category_1',
            name: 'Appetizers',
            description: 'Starters',
            displayOrder: 1,
            isDefault: false,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: 'category_2',
            name: 'Main Course',
            description: 'Entrees',
            displayOrder: 2,
            isDefault: false,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ];

        const mockResponse: PaginatedResultType<MenuCategory> = {
          data: mockCategories,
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
          .get('/menu-management/categories')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.listCategories();

        expect(result.data).toHaveLength(2);
        expect(result.meta.totalCount).toBe(2);
        expect(result.data[0].displayOrder).toBe(1);
        expect(result.data[1].displayOrder).toBe(2);
      });

      it('should list categories with custom pagination parameters', async () => {
        const mockResponse: PaginatedResultType<MenuCategory> = {
          data: [],
          meta: {
            page: 2,
            pageSize: 10,
            totalCount: 25,
            totalPages: 3,
            hasNextPage: true,
            hasPreviousPage: true,
          },
        };

        nock(BASE_URL)
          .get('/menu-management/categories')
          .query({ page: '2', pageSize: '10' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.listCategories({
          page: 2,
          pageSize: 10,
        });

        expect(result.meta.page).toBe(2);
        expect(result.meta.pageSize).toBe(10);
        expect(result.meta.hasNextPage).toBe(true);
      });
    });

    describe('updateCategory', () => {
      it('should update a menu category', async () => {
        const updateData = {
          id: 'category_123',
          name: 'Updated Appetizers',
          description: 'New and improved starters',
        };

        const mockResponse: MenuCategory = {
          id: 'category_123',
          name: 'Updated Appetizers',
          description: 'New and improved starters',
          displayOrder: 1,
          isDefault: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .patch('/menu-management/categories', updateData)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.updateCategory(updateData);

        expect(result.name).toBe('Updated Appetizers');
        expect(result.description).toBe('New and improved starters');
      });
    });

    describe('deleteCategory', () => {
      it('should delete a menu category', async () => {
        nock(BASE_URL)
          .delete('/menu-management/categories/category_123')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: true,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.deleteCategory('category_123');
        expect(result).toBe(true);
      });

      it('should throw API error when category not found', async () => {
        nock(BASE_URL)
          .delete('/menu-management/categories/invalid_id')
          .reply(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Menu category not found' },
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        await expect(
          client.menus.deleteCategory('invalid_id')
        ).rejects.toThrow(WiilAPIError);
      });
    });
  });

  describe('Menu Items', () => {
    describe('createItem', () => {
      it('should create a new menu item with its variants', async () => {
        const input: CreateBusinessMenuItem = {
          name: 'Cheeseburger',
          description: 'Angus beef with aged cheddar',
          categoryId: 'category_main',
          modifierGroupIds: ['group_toppings'],
          ingredients: ['beef', 'cheese', 'lettuce', 'tomato', 'bun'],
          allergens: ['gluten', 'dairy'],
          isAlcoholic: false,
          requiresAmount: false,
          nutritionalInfo: {
            calories: 650,
            protein: 35,
            carbs: 48,
            fat: 32,
          },
          isAvailable: true,
          preparationTime: 15,
          isActive: true,
          trackStock: false,
          displayOrder: 1,
          variants: [
            { name: 'Single', price: 12.99, isAvailable: true, isActive: true, isDefault: true },
            { name: 'Double', price: 15.99, isAvailable: true, isActive: true, isDefault: false },
          ],
        };

        const mockResponse = buildMenuItemCatalog({
          name: 'Cheeseburger',
          description: 'Angus beef with aged cheddar',
          categoryId: 'category_main',
          modifierGroupIds: ['group_toppings'],
          ingredients: ['beef', 'cheese', 'lettuce', 'tomato', 'bun'],
          allergens: ['gluten', 'dairy'],
          nutritionalInfo: {
            calories: 650,
            protein: 35,
            carbs: 48,
            fat: 32,
          },
          preparationTime: 15,
          displayOrder: 1,
          variants: [
            buildVariant({ id: 'variant_single', name: 'Single', price: 12.99, isDefault: true }),
            buildVariant({ id: 'variant_double', name: 'Double', price: 15.99 }),
          ],
          priceRange: { min: 12.99, max: 15.99 },
          modifierGroups: [
            {
              id: 'group_toppings',
              name: 'Toppings',
              displayOrder: 0,
              isActive: true,
              isRequired: false,
              minSelection: 0,
              options: [
                { id: 'option_bacon', name: 'Bacon', priceDelta: 1.5, isDefault: false, displayOrder: 0, isActive: true },
              ],
            },
          ],
        });

        nock(BASE_URL)
          .post('/menu-management/items', input)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.createItem(input);

        expect(result.id).toBe('item_123');
        expect(result.name).toBe('Cheeseburger');
        expect(result.categoryId).toBe('category_main');
        expect(result.variants).toHaveLength(2);
        expect(result.variants[0].price).toBe(12.99);
        expect(result.priceRange?.max).toBe(15.99);
        expect(result.modifierGroups[0].options[0].name).toBe('Bacon');
        expect(result.ingredients).toEqual(['beef', 'cheese', 'lettuce', 'tomato', 'bun']);
        expect(result.allergens).toEqual(['gluten', 'dairy']);
        expect(result.nutritionalInfo?.calories).toBe(650);
      });

      it('should create a menu item without category', async () => {
        const input: CreateBusinessMenuItem = {
          name: 'Special Item',
          modifierGroupIds: [],
          isAlcoholic: false,
          requiresAmount: false,
          isAvailable: true,
          isActive: true,
          trackStock: false,
          variants: [
            { name: 'Regular', price: 9.99, isAvailable: true, isActive: true, isDefault: true },
          ],
        };

        const mockResponse = buildMenuItemCatalog({
          id: 'item_456',
          name: 'Special Item',
          categoryId: 'category_default',
          variants: [buildVariant({ menuItemId: 'item_456', name: 'Regular', price: 9.99, isDefault: true })],
        });

        nock(BASE_URL)
          .post('/menu-management/items', input)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.createItem(input);

        expect(result.id).toBe('item_456');
        expect(result.categoryId).toBe('category_default');
      });

      it('should throw validation error when no variant is provided', async () => {
        const input: CreateBusinessMenuItem = {
          name: 'No Variants',
          modifierGroupIds: [],
          isAlcoholic: false,
          requiresAmount: false,
          isAvailable: true,
          isActive: true,
          trackStock: false,
          variants: [],
        };

        await expect(
          client.menus.createItem(input)
        ).rejects.toThrow(WiilValidationError);
      });
    });

    describe('getItem', () => {
      it('should retrieve a menu item by ID', async () => {
        const mockResponse = buildMenuItemCatalog({
          name: 'Caesar Salad',
          description: 'Fresh romaine with parmesan',
          categoryId: 'category_appetizers',
          variants: [buildVariant({ name: 'Regular', price: 8.99, isDefault: true })],
        });

        nock(BASE_URL)
          .get('/menu-management/items/item_123')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.getItem('item_123');

        expect(result.id).toBe('item_123');
        expect(result.name).toBe('Caesar Salad');
        expect(result.variants[0].price).toBe(8.99);
      });

      it('should throw API error when item not found', async () => {
        nock(BASE_URL)
          .get('/menu-management/items/invalid_id')
          .reply(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Menu item not found' },
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        await expect(
          client.menus.getItem('invalid_id')
        ).rejects.toThrow(WiilAPIError);
      });
    });

    describe('listItems', () => {
      it('should list menu items with pagination', async () => {
        const mockResponse: PaginatedResultType<MenuItemCatalog> = {
          data: [
            buildMenuItemCatalog({ id: 'item_1', name: 'Margherita Pizza', categoryId: 'category_pizza' }),
            buildMenuItemCatalog({ id: 'item_2', name: 'Pepperoni Pizza', categoryId: 'category_pizza' }),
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
          .get('/menu-management/items')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.listItems();

        expect(result.data).toHaveLength(2);
        expect(result.meta.totalCount).toBe(2);
        expect(result.data[0].name).toBe('Margherita Pizza');
      });

      it('should list items with custom pagination and includeDeleted', async () => {
        const mockResponse: PaginatedResultType<MenuItemCatalog> = {
          data: [],
          meta: {
            page: 3,
            pageSize: 50,
            totalCount: 150,
            totalPages: 3,
            hasNextPage: false,
            hasPreviousPage: true,
          },
        };

        nock(BASE_URL)
          .get('/menu-management/items')
          .query({ page: '3', pageSize: '50', includeDeleted: 'true' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.listItems({
          page: 3,
          pageSize: 50,
          includeDeleted: true,
        });

        expect(result.meta.page).toBe(3);
        expect(result.meta.pageSize).toBe(50);
        expect(result.meta.hasPreviousPage).toBe(true);
      });
    });

    describe('getItemsByCategory', () => {
      it('should retrieve menu items by category ID', async () => {
        const mockResponse: PaginatedResultType<MenuItemCatalog> = {
          data: [
            buildMenuItemCatalog({ id: 'item_1', name: 'Mozzarella Sticks', categoryId: 'category_appetizers' }),
            buildMenuItemCatalog({ id: 'item_2', name: 'Buffalo Wings', categoryId: 'category_appetizers' }),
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
          .get('/menu-management/items/by-category/category_appetizers')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.getItemsByCategory('category_appetizers');

        expect(result.data).toHaveLength(2);
        expect(result.data.every(item => item.categoryId === 'category_appetizers')).toBe(true);
      });

      it('should include unavailable items when requested', async () => {
        const mockResponse: PaginatedResultType<MenuItemCatalog> = {
          data: [buildMenuItemCatalog({ id: 'item_3', name: 'Seasonal Tart', categoryId: 'category_desserts', isAvailable: false })],
          meta: {
            page: 1,
            pageSize: 20,
            totalCount: 1,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };

        nock(BASE_URL)
          .get('/menu-management/items/by-category/category_desserts')
          .query({ includeUnavailable: 'true' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.getItemsByCategory('category_desserts', {
          includeUnavailable: true,
        });

        expect(result.data[0].isAvailable).toBe(false);
      });
    });

    describe('getPopularItems', () => {
      it('should retrieve popular menu items', async () => {
        const mockResponse: PaginatedResultType<MenuItemCatalog> = {
          data: [
            buildMenuItemCatalog({ id: 'item_1', name: 'House Special Burger', orderCount: 540, recentOrderCount: 120 }),
            buildMenuItemCatalog({ id: 'item_2', name: 'Signature Fries', orderCount: 410, recentOrderCount: 95 }),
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
          .get('/menu-management/items/popular')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.getPopularItems();

        expect(result.data).toHaveLength(2);
        expect(result.data[0].name).toBe('House Special Burger');
      });

      it('should cap popular items with pageSize', async () => {
        const mockResponse: PaginatedResultType<MenuItemCatalog> = {
          data: [],
          meta: {
            page: 1,
            pageSize: 5,
            totalCount: 20,
            totalPages: 4,
            hasNextPage: true,
            hasPreviousPage: false,
          },
        };

        nock(BASE_URL)
          .get('/menu-management/items/popular')
          .query({ page: '1', pageSize: '5' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.getPopularItems({
          page: 1,
          pageSize: 5,
        });

        expect(result.meta.pageSize).toBe(5);
        expect(result.meta.hasNextPage).toBe(true);
      });
    });

    describe('updateItem', () => {
      it('should update a menu item', async () => {
        const updateData: UpdateBusinessMenuItem = {
          id: 'item_123',
          name: 'Premium Cheeseburger',
          isAvailable: false,
        };

        const mockResponse = buildMenuItemCatalog({
          name: 'Premium Cheeseburger',
          description: 'Angus beef with aged cheddar',
          categoryId: 'category_main',
          isAvailable: false,
        });

        nock(BASE_URL)
          .patch('/menu-management/items', updateData)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.updateItem(updateData);

        expect(result.name).toBe('Premium Cheeseburger');
        expect(result.isAvailable).toBe(false);
      });

      it('should move an item to a category by name', async () => {
        const updateData: UpdateBusinessMenuItem = {
          id: 'item_123',
          category: 'Burgers',
          nutritionalInfo: {
            calories: 700,
            protein: 40,
            carbs: 50,
            fat: 35,
          },
        };

        const mockResponse = buildMenuItemCatalog({
          categoryId: 'category_burgers',
          nutritionalInfo: {
            calories: 700,
            protein: 40,
            carbs: 50,
            fat: 35,
          },
        });

        nock(BASE_URL)
          .patch('/menu-management/items', updateData)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.updateItem(updateData);

        expect(result.categoryId).toBe('category_burgers');
        expect(result.nutritionalInfo?.calories).toBe(700);
        expect(result.nutritionalInfo?.protein).toBe(40);
      });
    });

    describe('toggleItemActive', () => {
      it('should set the active status of a menu item', async () => {
        nock(BASE_URL)
          .patch('/menu-management/items/item_123/toggle-active', { isActive: false })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: buildMenuItemCatalog({ isActive: false }),
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.toggleItemActive('item_123', false);

        expect(result.isActive).toBe(false);
      });
    });

    describe('toggleItemAvailability', () => {
      it('should set the availability of a menu item', async () => {
        nock(BASE_URL)
          .patch('/menu-management/items/item_123/toggle-availability', { isAvailable: false })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: buildMenuItemCatalog({ isAvailable: false }),
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.toggleItemAvailability('item_123', false);

        expect(result.isAvailable).toBe(false);
      });
    });

    describe('setItemDisplayOrder', () => {
      it('should set the display order of a menu item', async () => {
        nock(BASE_URL)
          .patch('/menu-management/items/item_123/display-order', { displayOrder: 4 })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: buildMenuItemCatalog({ displayOrder: 4 }),
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.setItemDisplayOrder('item_123', 4);

        expect(result.displayOrder).toBe(4);
      });
    });

    describe('updateItemsAvailabilityBulk', () => {
      it('should update availability for several menu items', async () => {
        const body = { itemIds: ['item_1', 'item_2'], isAvailable: false };
        const updatedItems: BusinessMenuItem[] = body.itemIds.map((id) => ({
          id,
          name: `Item ${id}`,
          modifierGroupIds: [],
          categoryId: 'category_main',
          isAlcoholic: false,
          requiresAmount: false,
          isAvailable: false,
          isActive: true,
          trackStock: false,
        }));
        const mockResponse: PaginatedResultType<BusinessMenuItem> = {
          data: updatedItems,
          meta: {
            page: 1,
            pageSize: 2,
            totalCount: 2,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };

        nock(BASE_URL)
          .patch('/menu-management/items/availability/bulk', body)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.updateItemsAvailabilityBulk(body);

        expect(result.data).toHaveLength(2);
        expect(result.data.every(item => item.isAvailable === false)).toBe(true);
      });
    });

    describe('reorderItems', () => {
      it('should set the display order of items within a category', async () => {
        const itemOrders = [
          { itemId: 'item_2', displayOrder: 0 },
          { itemId: 'item_1', displayOrder: 1 },
        ];

        nock(BASE_URL)
          .post('/menu-management/categories/category_main/reorder-items', { itemOrders })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: true,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.reorderItems('category_main', itemOrders);

        expect(result).toBe(true);
      });
    });

    describe('deleteItem', () => {
      it('should delete a menu item', async () => {
        nock(BASE_URL)
          .delete('/menu-management/items/item_123')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: true,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.deleteItem('item_123');
        expect(result).toBe(true);
      });

      it('should throw API error when item not found', async () => {
        nock(BASE_URL)
          .delete('/menu-management/items/invalid_id')
          .reply(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Menu item not found' },
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        await expect(
          client.menus.deleteItem('invalid_id')
        ).rejects.toThrow(WiilAPIError);
      });
    });

    describe('createItemBatch', () => {
      it('should create multiple menu items in batch', async () => {
        const batchData: CreateBusinessMenuItem[] = [
          {
            name: 'Lemonade',
            categoryId: 'category_drinks',
            modifierGroupIds: [],
            isAlcoholic: false,
            requiresAmount: false,
            isAvailable: true,
            isActive: true,
            trackStock: false,
            variants: [{ name: 'Regular', price: 3.49, isAvailable: true, isActive: true, isDefault: true }],
          },
        ];

        const mockResponse: PaginatedResultType<MenuItemCatalog> = {
          data: [
            buildMenuItemCatalog({
              id: 'item_lemonade',
              name: 'Lemonade',
              categoryId: 'category_drinks',
              variants: [buildVariant({ menuItemId: 'item_lemonade', name: 'Regular', price: 3.49, isDefault: true })],
            }),
          ],
          meta: {
            page: 1,
            pageSize: 1,
            totalCount: 1,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };

        nock(BASE_URL)
          .post('/menu-management/items/batch', batchData)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.menus.createItemBatch(batchData);

        expect(result.data).toHaveLength(1);
        expect(result.data[0].variants[0].price).toBe(3.49);
      });

      it('should throw validation error when batch size exceeds limit', async () => {
        const oversizedBatch: CreateBusinessMenuItem[] = Array.from({ length: 101 }, (_, i) => ({
          name: `Item ${i}`,
          modifierGroupIds: [],
          isAlcoholic: false,
          requiresAmount: false,
          isAvailable: true,
          isActive: true,
          trackStock: false,
          variants: [{ name: 'Regular', price: 1, isAvailable: true, isActive: true, isDefault: true }],
        }));

        await expect(
          client.menus.createItemBatch(oversizedBatch)
        ).rejects.toThrow(WiilValidationError);
      });
    });
  });
});
