/**
 * @fileoverview Tests for Modifiers resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  ModifierGroup,
  ModifierOption,
  ItemModifierBinding,
  CreateModifierGroup,
  CreateModifierOption,
  CreateItemModifierBinding,
  UpdateModifierGroup,
  UpdateModifierOption,
  UpdateItemModifierBinding,
  PaginatedResultType,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

/** Builds a modifier option as the API returns it. */
function buildOption(overrides: Partial<ModifierOption> = {}): ModifierOption {
  return {
    id: 'option_123',
    modifierGroupId: 'group_123',
    name: 'Large',
    priceDelta: 0,
    isDefault: false,
    displayOrder: 0,
    isActive: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

/** Builds a modifier group as the API returns it. */
function buildGroup(overrides: Partial<ModifierGroup> = {}): ModifierGroup {
  return {
    id: 'group_123',
    name: 'Size',
    options: [buildOption()],
    minSelection: 0,
    isRequired: false,
    displayOrder: 0,
    isActive: true,
    trackStock: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

/** Builds an item modifier binding as the API returns it. */
function buildBinding(overrides: Partial<ItemModifierBinding> = {}): ItemModifierBinding {
  return {
    id: 'binding_123',
    menuItemId: 'item_123',
    modifierGroupId: 'group_123',
    displayOrder: 0,
    isActive: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

const emptyPage = <T>(): PaginatedResultType<T> => ({
  data: [],
  meta: {
    page: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  },
});

const pageOf = <T>(data: T[]): PaginatedResultType<T> => ({
  data,
  meta: {
    page: 1,
    pageSize: 20,
    totalCount: data.length,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
});

describe('ModifiersResource', () => {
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

  // =============== Modifier Group Tests ===============

  describe('createGroup', () => {
    it('should create a new modifier group', async () => {
      const input: CreateModifierGroup = {
        name: 'Size',
        description: 'Choose your drink size',
        isRequired: true,
        minSelection: 1,
        maxSelection: 1,
        displayOrder: 0,
        isActive: true,
        trackStock: false,
        options: [
          { name: 'Small', priceDelta: 0, isDefault: true, displayOrder: 0, isActive: true },
          { name: 'Medium', priceDelta: 0.50, isDefault: false, displayOrder: 1, isActive: true },
          { name: 'Large', priceDelta: 1.00, isDefault: false, displayOrder: 2, isActive: true },
        ],
      };

      const mockResponse = buildGroup({
        name: 'Size',
        description: 'Choose your drink size',
        isRequired: true,
        minSelection: 1,
        maxSelection: 1,
        options: [
          buildOption({ id: 'option_1', name: 'Small', priceDelta: 0, isDefault: true, displayOrder: 0 }),
          buildOption({ id: 'option_2', name: 'Medium', priceDelta: 0.50, displayOrder: 1 }),
          buildOption({ id: 'option_3', name: 'Large', priceDelta: 1.00, displayOrder: 2 }),
        ],
      });

      nock(BASE_URL)
        .post('/modifiers/groups', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.createGroup(input);

      expect(result.id).toBe('group_123');
      expect(result.name).toBe('Size');
      expect(result.isRequired).toBe(true);
      expect(result.options).toHaveLength(3);
    });

    it('should throw validation error when maxSelection exceeds the number of options', async () => {
      const input: CreateModifierGroup = {
        name: 'Size',
        isRequired: true,
        minSelection: 1,
        maxSelection: 3,
        displayOrder: 0,
        isActive: true,
        trackStock: false,
        options: [
          { name: 'Small', priceDelta: 0, isDefault: true, displayOrder: 0, isActive: true },
        ],
      };

      await expect(
        client.modifiers.createGroup(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('getGroup', () => {
    it('should retrieve a modifier group by ID', async () => {
      const mockResponse = buildGroup({
        name: 'Toppings',
        description: 'Choose your toppings',
        isRequired: false,
        minSelection: 0,
        maxSelection: 5,
        options: [buildOption({ name: 'Mushrooms', priceDelta: 0.75 })],
      });

      nock(BASE_URL)
        .get('/modifiers/groups/group_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.getGroup('group_123');

      expect(result.id).toBe('group_123');
      expect(result.name).toBe('Toppings');
      expect(result.isRequired).toBe(false);
    });

    it('should throw API error when modifier group not found', async () => {
      nock(BASE_URL)
        .get('/modifiers/groups/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Modifier group not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.modifiers.getGroup('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('listGroups', () => {
    it('should list modifier groups with pagination', async () => {
      const mockResponse = pageOf([
        buildGroup({ id: 'group_1', name: 'Size', isRequired: true, minSelection: 1, maxSelection: 1 }),
        buildGroup({ id: 'group_2', name: 'Extras', isRequired: false, minSelection: 0, maxSelection: 10 }),
      ]);

      nock(BASE_URL)
        .get('/modifiers/groups')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.listGroups();

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('Size');
      expect(result.data[1].name).toBe('Extras');
    });

    it('should list modifier groups with custom pagination parameters', async () => {
      nock(BASE_URL)
        .get('/modifiers/groups')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: emptyPage<ModifierGroup>(),
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.listGroups({ page: 2, pageSize: 10 });

      expect(result.data).toHaveLength(0);
    });
  });

  describe('updateGroup', () => {
    it('should update a modifier group', async () => {
      const updateData: UpdateModifierGroup = {
        id: 'group_123',
        name: 'Drink Size',
        maxSelection: 1,
      };

      const mockResponse = buildGroup({
        name: 'Drink Size',
        isRequired: true,
        minSelection: 1,
        maxSelection: 1,
      });

      nock(BASE_URL)
        .patch('/modifiers/groups/group_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.updateGroup('group_123', updateData);

      expect(result.name).toBe('Drink Size');
    });
  });

  describe('deleteGroup', () => {
    it('should delete a modifier group', async () => {
      nock(BASE_URL)
        .delete('/modifiers/groups/group_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.deleteGroup('group_123');
      expect(result).toBe(true);
    });
  });

  describe('createGroupBatch', () => {
    it('should create multiple modifier groups in batch', async () => {
      const inputData: CreateModifierGroup[] = [
        {
          name: 'Size',
          isRequired: true,
          minSelection: 1,
          maxSelection: 1,
          displayOrder: 0,
          isActive: true,
          trackStock: false,
          options: [
            { name: 'Small', priceDelta: 0, isDefault: true, displayOrder: 0, isActive: true },
            { name: 'Large', priceDelta: 1.00, isDefault: false, displayOrder: 1, isActive: true },
          ],
        },
        {
          name: 'Extras',
          isRequired: false,
          minSelection: 0,
          maxSelection: 1,
          displayOrder: 1,
          isActive: true,
          trackStock: false,
          options: [
            { name: 'Extra Cheese', priceDelta: 0.50, isDefault: false, displayOrder: 0, isActive: true },
          ],
        },
      ];

      const mockResponse: PaginatedResultType<ModifierGroup> = {
        data: [
          buildGroup({
            id: 'group_1',
            name: 'Size',
            isRequired: true,
            minSelection: 1,
            maxSelection: 1,
            options: [
              buildOption({ id: 'opt_1', modifierGroupId: 'group_1', name: 'Small', priceDelta: 0, isDefault: true }),
              buildOption({ id: 'opt_2', modifierGroupId: 'group_1', name: 'Large', priceDelta: 1.00, displayOrder: 1 }),
            ],
          }),
          buildGroup({
            id: 'group_2',
            name: 'Extras',
            maxSelection: 1,
            displayOrder: 1,
            options: [
              buildOption({ id: 'opt_3', modifierGroupId: 'group_2', name: 'Extra Cheese', priceDelta: 0.50 }),
            ],
          }),
        ],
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
        .post('/modifiers/groups/batch', inputData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.createGroupBatch(inputData);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('Size');
      expect(result.data[1].name).toBe('Extras');
    });
  });

  // =============== Modifier Option Tests ===============

  describe('createOption', () => {
    it('should create a new modifier option', async () => {
      const input: CreateModifierOption = {
        modifierGroupId: 'group_123',
        name: 'Large',
        priceDelta: 1.50,
        isDefault: false,
        displayOrder: 3,
        isActive: true,
      };

      const mockResponse = buildOption({ name: 'Large', priceDelta: 1.50, displayOrder: 3 });

      nock(BASE_URL)
        .post('/modifiers/options', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.createOption(input);

      expect(result.id).toBe('option_123');
      expect(result.name).toBe('Large');
      expect(result.priceDelta).toBe(1.50);
    });
  });

  describe('getOption', () => {
    it('should retrieve a modifier option by ID', async () => {
      const mockResponse = buildOption({ name: 'Medium', priceDelta: 0.75, displayOrder: 2, isDefault: true });

      nock(BASE_URL)
        .get('/modifiers/options/option_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.getOption('option_123');

      expect(result.id).toBe('option_123');
      expect(result.name).toBe('Medium');
      expect(result.isDefault).toBe(true);
    });
  });

  describe('getOptionsByGroup', () => {
    it('should retrieve options by modifier group ID', async () => {
      const mockResponse = pageOf([
        buildOption({ id: 'option_1', name: 'Small', priceDelta: 0, displayOrder: 1 }),
        buildOption({ id: 'option_2', name: 'Medium', priceDelta: 0.50, displayOrder: 2 }),
      ]);

      nock(BASE_URL)
        .get('/modifiers/options/by-group/group_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.getOptionsByGroup('group_123');

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('Small');
      expect(result.data[1].name).toBe('Medium');
    });
  });

  describe('listOptions', () => {
    it('should list modifier options with pagination', async () => {
      nock(BASE_URL)
        .get('/modifiers/options')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: emptyPage<ModifierOption>(),
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.listOptions();

      expect(result.data).toHaveLength(0);
    });
  });

  describe('updateOption', () => {
    it('should update a modifier option', async () => {
      const updateData: UpdateModifierOption = {
        id: 'option_123',
        name: 'Extra Large',
        priceDelta: 2.00,
      };

      const mockResponse = buildOption({ name: 'Extra Large', priceDelta: 2.00, displayOrder: 4 });

      nock(BASE_URL)
        .patch('/modifiers/options/option_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.updateOption('option_123', updateData);

      expect(result.name).toBe('Extra Large');
      expect(result.priceDelta).toBe(2.00);
    });
  });

  describe('deleteOption', () => {
    it('should delete a modifier option', async () => {
      nock(BASE_URL)
        .delete('/modifiers/options/option_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.deleteOption('option_123');
      expect(result).toBe(true);
    });
  });

  describe('createOptionBatch', () => {
    it('should create multiple modifier options in batch', async () => {
      const inputData: CreateModifierOption[] = [
        { modifierGroupId: 'group_1', name: 'Small', priceDelta: 0, displayOrder: 1, isDefault: false, isActive: true },
        { modifierGroupId: 'group_1', name: 'Large', priceDelta: 1.00, displayOrder: 2, isDefault: false, isActive: true },
      ];

      const mockResponse = pageOf([
        buildOption({ id: 'option_1', modifierGroupId: 'group_1', name: 'Small', priceDelta: 0, displayOrder: 1 }),
        buildOption({ id: 'option_2', modifierGroupId: 'group_1', name: 'Large', priceDelta: 1.00, displayOrder: 2 }),
      ]);

      nock(BASE_URL)
        .post('/modifiers/options/batch', inputData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.createOptionBatch(inputData);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].name).toBe('Small');
      expect(result.data[1].name).toBe('Large');
    });
  });

  // =============== Item Modifier Binding Tests ===============

  describe('createBinding', () => {
    it('should create a new item modifier binding', async () => {
      const input: CreateItemModifierBinding = {
        menuItemId: 'item_123',
        modifierGroupId: 'group_123',
        isRequiredOverride: true,
        excludedOptionIds: ['option_9'],
        optionOverrides: [{ modifierOptionId: 'option_1', priceDeltaOverride: 0.25 }],
        displayOrder: 1,
        isActive: true,
      };

      const mockResponse = buildBinding({
        isRequiredOverride: true,
        excludedOptionIds: ['option_9'],
        optionOverrides: [{ modifierOptionId: 'option_1', priceDeltaOverride: 0.25 }],
        displayOrder: 1,
      });

      nock(BASE_URL)
        .post('/modifiers/bindings', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.createBinding(input);

      expect(result.id).toBe('binding_123');
      expect(result.menuItemId).toBe('item_123');
      expect(result.modifierGroupId).toBe('group_123');
      expect(result.optionOverrides?.[0].priceDeltaOverride).toBe(0.25);
    });
  });

  describe('getBinding', () => {
    it('should retrieve a binding by ID', async () => {
      const mockResponse = buildBinding({ displayOrder: 1 });

      nock(BASE_URL)
        .get('/modifiers/bindings/binding_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.getBinding('binding_123');

      expect(result.id).toBe('binding_123');
      expect(result.menuItemId).toBe('item_123');
    });
  });

  describe('getBindingsByMenuItem', () => {
    it('should retrieve bindings by menu item ID', async () => {
      const mockResponse = pageOf([
        buildBinding({ id: 'binding_1', modifierGroupId: 'group_1', displayOrder: 1 }),
        buildBinding({ id: 'binding_2', modifierGroupId: 'group_2', displayOrder: 2 }),
      ]);

      nock(BASE_URL)
        .get('/modifiers/bindings/by-menu-item/item_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.getBindingsByMenuItem('item_123');

      expect(result.data).toHaveLength(2);
      expect(result.data[0].modifierGroupId).toBe('group_1');
      expect(result.data[1].modifierGroupId).toBe('group_2');
    });
  });

  describe('getBindingsByMenuSet', () => {
    it('should retrieve bindings by menu set ID', async () => {
      const mockResponse = pageOf([
        buildBinding({ id: 'binding_1', menuItemId: undefined, menuSetId: 'set_456', displayOrder: 1 }),
      ]);

      nock(BASE_URL)
        .get('/modifiers/bindings/by-menu-set/set_456')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.getBindingsByMenuSet('set_456');

      expect(result.data).toHaveLength(1);
      expect(result.data[0].menuSetId).toBe('set_456');
      expect(result.data[0].menuItemId).toBeUndefined();
    });
  });

  describe('listBindings', () => {
    it('should list bindings with pagination', async () => {
      nock(BASE_URL)
        .get('/modifiers/bindings')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: emptyPage<ItemModifierBinding>(),
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.listBindings();

      expect(result.data).toHaveLength(0);
    });
  });

  describe('updateBinding', () => {
    it('should update a binding', async () => {
      const updateData: UpdateItemModifierBinding = {
        id: 'binding_123',
        displayOrder: 5,
      };

      const mockResponse = buildBinding({ displayOrder: 5 });

      nock(BASE_URL)
        .patch('/modifiers/bindings/binding_123', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.updateBinding('binding_123', updateData);

      expect(result.displayOrder).toBe(5);
    });
  });

  describe('deleteBinding', () => {
    it('should delete a binding', async () => {
      nock(BASE_URL)
        .delete('/modifiers/bindings/binding_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.deleteBinding('binding_123');
      expect(result).toBe(true);
    });
  });

  describe('createBindingBatch', () => {
    it('should create multiple bindings in batch', async () => {
      const inputData: CreateItemModifierBinding[] = [
        { menuItemId: 'item_1', modifierGroupId: 'group_1', displayOrder: 1, isActive: true },
        { menuItemId: 'item_1', modifierGroupId: 'group_2', displayOrder: 2, isActive: true },
      ];

      const mockResponse = pageOf([
        buildBinding({ id: 'binding_1', menuItemId: 'item_1', modifierGroupId: 'group_1', displayOrder: 1 }),
        buildBinding({ id: 'binding_2', menuItemId: 'item_1', modifierGroupId: 'group_2', displayOrder: 2 }),
      ]);

      nock(BASE_URL)
        .post('/modifiers/bindings/batch', inputData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.modifiers.createBindingBatch(inputData);

      expect(result.data).toHaveLength(2);
      expect(result.data[0].modifierGroupId).toBe('group_1');
      expect(result.data[1].modifierGroupId).toBe('group_2');
    });
  });
});
