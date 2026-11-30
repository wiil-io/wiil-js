/**
 * @fileoverview Tests for Products resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  ProductCategory,
  BusinessProduct,
  CreateBusinessProduct,
  UpdateBusinessProduct,
  ProductDisplay,
  PaginatedResultType,
  StockStatus,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

describe('ProductsResource', () => {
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

  describe('Product Categories', () => {
    describe('createCategory', () => {
      it('should create a new product category', async () => {
        const input = {
          name: 'Electronics',
          description: 'Electronic devices and accessories',
          isDefault: false,
        };

        const mockResponse: ProductCategory = {
          id: 'category_123',
          name: 'Electronics',
          description: 'Electronic devices and accessories',
          isDefault: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .post('/product-management/categories', input)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.createCategory(input);

        expect(result.id).toBe('category_123');
        expect(result.name).toBe('Electronics');
      });

      it('should create a default category', async () => {
        const input = {
          name: 'Uncategorized',
          isDefault: true,
        };

        const mockResponse: ProductCategory = {
          id: 'category_default',
          name: 'Uncategorized',
          isDefault: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .post('/product-management/categories', input)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.createCategory(input);

        expect(result.name).toBe('Uncategorized');
        expect(result.isDefault).toBe(true);
      });
    });

    describe('getCategory', () => {
      it('should retrieve a product category by ID', async () => {
        const mockResponse: ProductCategory = {
          id: 'category_123',
          name: 'Clothing',
          description: 'Apparel and fashion items',
          isDefault: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .get('/product-management/categories/category_123')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.getCategory('category_123');

        expect(result.id).toBe('category_123');
        expect(result.name).toBe('Clothing');
      });

      it('should throw API error when category not found', async () => {
        nock(BASE_URL)
          .get('/product-management/categories/invalid_id')
          .reply(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Product category not found' },
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        await expect(
          client.products.getCategory('invalid_id')
        ).rejects.toThrow(WiilAPIError);
      });
    });

    describe('listCategories', () => {
      it('should list product categories with pagination', async () => {
        const mockCategories: ProductCategory[] = [
          {
            id: 'category_1',
            name: 'Electronics',
            description: 'Electronic devices',
            isDefault: false,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: 'category_2',
            name: 'Clothing',
            description: 'Apparel items',
            isDefault: false,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ];

        const mockResponse: PaginatedResultType<ProductCategory> = {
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
          .get('/product-management/categories')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.listCategories();

        expect(result.data).toHaveLength(2);
        expect(result.meta.totalCount).toBe(2);
      });

      it('should list categories with custom pagination parameters', async () => {
        const mockResponse: PaginatedResultType<ProductCategory> = {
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
          .get('/product-management/categories')
          .query({ page: '2', pageSize: '10' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.listCategories({
          page: 2,
          pageSize: 10,
        });

        expect(result.meta.page).toBe(2);
        expect(result.meta.pageSize).toBe(10);
        expect(result.meta.hasNextPage).toBe(true);
      });
    });

    describe('updateCategory', () => {
      it('should update a product category', async () => {
        const updateData = {
          id: 'category_123',
          name: 'Updated Electronics',
          description: 'Modern electronic devices and gadgets',
        };

        const mockResponse: ProductCategory = {
          id: 'category_123',
          name: 'Updated Electronics',
          description: 'Modern electronic devices and gadgets',
          isDefault: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .patch('/product-management/categories', updateData)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.updateCategory(updateData);

        expect(result.name).toBe('Updated Electronics');
        expect(result.description).toBe('Modern electronic devices and gadgets');
      });
    });

    describe('deleteCategory', () => {
      it('should delete a product category', async () => {
        nock(BASE_URL)
          .delete('/product-management/categories/category_123')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: true,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.deleteCategory('category_123');
        expect(result).toBe(true);
      });

      it('should throw API error when category not found', async () => {
        nock(BASE_URL)
          .delete('/product-management/categories/invalid_id')
          .reply(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Product category not found' },
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        await expect(
          client.products.deleteCategory('invalid_id')
        ).rejects.toThrow(WiilAPIError);
      });
    });
  });

  describe('Products', () => {
    describe('create', () => {
      it('should create a new product with variants and axis bindings', async () => {
        const input: CreateBusinessProduct = {
          name: 'Wireless Mouse',
          description: 'Ergonomic wireless mouse with 6 buttons',
          price: 29.99,
          categoryId: 'category_electronics',
          brand: 'TechBrand',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: true,
          isActive: true,
          axisBindings: [{ axisId: 'axis_color', displayOrder: 0 }],
          variants: [
            {
              axisValues: { axis_color: 'value_black' },
              sku: 'WM-2024-BLK',
              barcode: '123456789012',
              stockQuantity: 150,
              lowStockThreshold: 20,
              weight: 0.25,
              dimensions: {
                length: 4.5,
                width: 2.8,
                height: 1.6,
                unit: 'inches',
              },
              isActive: true,
              isDefault: true,
            },
          ],
        };

        const mockResponse: ProductDisplay = {
          id: 'product_123',
          name: 'Wireless Mouse',
          description: 'Ergonomic wireless mouse with 6 buttons',
          price: 29.99,
          categoryId: 'category_electronics',
          brand: 'TechBrand',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: true,
          isActive: true,
          variants: [
            {
              id: 'variant_123',
              productId: 'product_123',
              axisValues: { axis_color: 'value_black' },
              sku: 'WM-2024-BLK',
              barcode: '123456789012',
              stockQuantity: 150,
              lowStockThreshold: 20,
              weight: 0.25,
              dimensions: {
                length: 4.5,
                width: 2.8,
                height: 1.6,
                unit: 'inches',
              },
              isActive: true,
              isDefault: true,
              stockStatus: StockStatus.IN_STOCK,
            },
          ],
          priceRange: { min: 29.99, max: 29.99 },
          isVariantSelectable: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .post('/product-management/products', input)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.create(input);

        expect(result.id).toBe('product_123');
        expect(result.name).toBe('Wireless Mouse');
        expect(result.price).toBe(29.99);
        expect(result.trackInventory).toBe(true);
        expect(result.variants).toHaveLength(1);
        expect(result.variants[0].sku).toBe('WM-2024-BLK');
        expect(result.variants[0].stockQuantity).toBe(150);
        expect(result.variants[0].dimensions?.length).toBe(4.5);
        expect(result.variants[0].stockStatus).toBe(StockStatus.IN_STOCK);
      });

      it('should create a product with minimal details', async () => {
        const input: CreateBusinessProduct = {
          name: 'Basic Item',
          price: 9.99,
          categoryId: 'category_default',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: false,
          isActive: true,
          variants: [
            {
              axisValues: {},
              isActive: true,
              isDefault: true,
            },
          ],
        };

        const mockResponse: ProductDisplay = {
          id: 'product_456',
          name: 'Basic Item',
          price: 9.99,
          categoryId: 'category_default',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: false,
          isActive: true,
          variants: [
            {
              id: 'variant_456',
              productId: 'product_456',
              axisValues: {},
              isActive: true,
              isDefault: true,
              stockStatus: StockStatus.IN_STOCK,
            },
          ],
          isVariantSelectable: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .post('/product-management/products', input)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.create(input);

        expect(result.id).toBe('product_456');
        expect(result.trackInventory).toBe(false);
        expect(result.variants[0].isDefault).toBe(true);
      });

      it('should throw validation error when no variant is provided', async () => {
        const input: CreateBusinessProduct = {
          name: 'No Variants',
          price: 9.99,
          categoryId: 'category_default',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: false,
          isActive: true,
          variants: [],
        };

        await expect(
          client.products.create(input)
        ).rejects.toThrow(WiilValidationError);
      });
    });

    describe('get', () => {
      it('should retrieve a product by ID', async () => {
        const mockResponse: BusinessProduct = {
          id: 'product_123',
          name: 'Laptop Computer',
          description: '15-inch laptop with 16GB RAM',
          price: 1299.99,
          skuPattern: 'LT-{size}',
          categoryId: 'category_electronics',
          brand: 'CompBrand',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .get('/product-management/products/product_123')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.get('product_123');

        expect(result.id).toBe('product_123');
        expect(result.name).toBe('Laptop Computer');
        expect(result.price).toBe(1299.99);
      });

      it('should throw API error when product not found', async () => {
        nock(BASE_URL)
          .get('/product-management/products/invalid_id')
          .reply(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Product not found' },
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        await expect(
          client.products.get('invalid_id')
        ).rejects.toThrow(WiilAPIError);
      });
    });

    describe('getBySku', () => {
      it('should retrieve a product by variant SKU', async () => {
        const mockResponse: BusinessProduct = {
          id: 'product_123',
          name: 'Keyboard',
          description: 'Mechanical keyboard',
          price: 89.99,
          categoryId: 'category_electronics',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .get('/product-management/products/by-sku/KB-2024-MEC')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.getBySku('KB-2024-MEC');

        expect(result.id).toBe('product_123');
        expect(result.name).toBe('Keyboard');
      });

      it('should encode the SKU as a single path segment', async () => {
        const mockResponse: BusinessProduct = {
          id: 'product_123',
          name: 'Keyboard',
          price: 89.99,
          categoryId: 'category_electronics',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: false,
          isActive: true,
        };

        nock(BASE_URL)
          .get('/product-management/products/by-sku/KB%2F2024%20MEC')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.getBySku('KB/2024 MEC');

        expect(result.id).toBe('product_123');
      });
    });

    describe('getByBarcode', () => {
      it('should retrieve a product by variant barcode', async () => {
        const mockResponse: BusinessProduct = {
          id: 'product_456',
          name: 'Monitor',
          description: '27-inch 4K monitor',
          price: 399.99,
          categoryId: 'category_electronics',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .get('/product-management/products/by-barcode/987654321098')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.getByBarcode('987654321098');

        expect(result.id).toBe('product_456');
        expect(result.name).toBe('Monitor');
      });
    });

    describe('list', () => {
      it('should list products with pagination', async () => {
        const mockProducts: BusinessProduct[] = [
          {
            id: 'product_1',
            name: 'Product A',
            price: 49.99,
            categoryId: 'category_1',
            isAlcoholic: false,
            requiresAmount: false,
            trackInventory: false,
            isActive: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: 'product_2',
            name: 'Product B',
            price: 79.99,
            categoryId: 'category_1',
            isAlcoholic: false,
            requiresAmount: false,
            trackInventory: true,
            isActive: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ];

        const mockResponse: PaginatedResultType<BusinessProduct> = {
          data: mockProducts,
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
          .get('/product-management/products')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.list();

        expect(result.data).toHaveLength(2);
        expect(result.meta.totalCount).toBe(2);
        expect(result.data[0].name).toBe('Product A');
      });

      it('should list products with includeDeleted parameter', async () => {
        const mockResponse: PaginatedResultType<BusinessProduct> = {
          data: [],
          meta: {
            page: 1,
            pageSize: 20,
            totalCount: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };

        nock(BASE_URL)
          .get('/product-management/products')
          .query({ page: '1', pageSize: '20', includeDeleted: 'true' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.list({
          page: 1,
          pageSize: 20,
          includeDeleted: true,
        });

        expect(result.data).toHaveLength(0);
      });
    });

    describe('getByCategory', () => {
      it('should retrieve products by category ID', async () => {
        const mockProducts: BusinessProduct[] = [
          {
            id: 'product_1',
            name: 'Mouse',
            price: 29.99,
            categoryId: 'category_electronics',
            isAlcoholic: false,
            requiresAmount: false,
            trackInventory: true,
            isActive: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: 'product_2',
            name: 'Keyboard',
            price: 89.99,
            categoryId: 'category_electronics',
            isAlcoholic: false,
            requiresAmount: false,
            trackInventory: true,
            isActive: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ];

        const mockResponse: PaginatedResultType<BusinessProduct> = {
          data: mockProducts,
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
          .get('/product-management/products/by-category/category_electronics')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.getByCategory('category_electronics');

        expect(result.data).toHaveLength(2);
        expect(result.data.every(product => product.categoryId === 'category_electronics')).toBe(true);
      });

      it('should get products by category with pagination', async () => {
        const mockResponse: PaginatedResultType<BusinessProduct> = {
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
          .get('/product-management/products/by-category/category_clothing')
          .query({ page: '2', pageSize: '15' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.getByCategory('category_clothing', {
          page: 2,
          pageSize: 15,
        });

        expect(result.meta.page).toBe(2);
        expect(result.meta.pageSize).toBe(15);
      });
    });

    describe('search', () => {
      it('should search products by query', async () => {
        const mockProducts: BusinessProduct[] = [
          {
            id: 'product_1',
            name: 'Wireless Mouse',
            description: 'Ergonomic wireless mouse',
            price: 29.99,
            categoryId: 'category_electronics',
            isAlcoholic: false,
            requiresAmount: false,
            trackInventory: true,
            isActive: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: 'product_2',
            name: 'Wireless Keyboard',
            description: 'Compact wireless keyboard',
            price: 59.99,
            categoryId: 'category_electronics',
            isAlcoholic: false,
            requiresAmount: false,
            trackInventory: true,
            isActive: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ];

        const mockResponse: PaginatedResultType<BusinessProduct> = {
          data: mockProducts,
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
          .get('/product-management/products/search')
          .query({ query: 'wireless' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.search('wireless');

        expect(result.data).toHaveLength(2);
        expect(result.data[0].name).toContain('Wireless');
        expect(result.data[1].name).toContain('Wireless');
      });

      it('should search products with pagination', async () => {
        const mockResponse: PaginatedResultType<BusinessProduct> = {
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
          .get('/product-management/products/search')
          .query({ query: 'laptop', page: '2', pageSize: '10' })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.search('laptop', {
          page: 2,
          pageSize: 10,
        });

        expect(result.meta.page).toBe(2);
        expect(result.meta.hasNextPage).toBe(true);
      });
    });

    describe('update', () => {
      it('should update a product', async () => {
        const updateData: UpdateBusinessProduct = {
          id: 'product_123',
          name: 'Premium Wireless Mouse',
          price: 34.99,
          isActive: true,
        };

        const mockResponse: BusinessProduct = {
          id: 'product_123',
          name: 'Premium Wireless Mouse',
          description: 'Ergonomic wireless mouse with 6 buttons',
          price: 34.99,
          categoryId: 'category_electronics',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: true,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .patch('/product-management/products', updateData)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.update(updateData);

        expect(result.name).toBe('Premium Wireless Mouse');
        expect(result.price).toBe(34.99);
      });

      it('should send only the fields being changed', async () => {
        const updateData: UpdateBusinessProduct = {
          id: 'product_456',
          requiresAmount: true,
          taxRuleIds: ['tax_rule_1'],
        };

        const mockResponse: BusinessProduct = {
          id: 'product_456',
          name: 'Custom Engraving',
          price: 0,
          categoryId: 'category_1',
          isAlcoholic: false,
          requiresAmount: true,
          taxRuleIds: ['tax_rule_1'],
          trackInventory: false,
          isActive: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        nock(BASE_URL)
          .patch('/product-management/products', updateData)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.update(updateData);

        expect(result.requiresAmount).toBe(true);
        expect(result.taxRuleIds).toEqual(['tax_rule_1']);
      });
    });

    describe('updateStatus', () => {
      it('should set the active status of a product', async () => {
        const mockResponse: BusinessProduct = {
          id: 'product_123',
          name: 'Wireless Mouse',
          price: 29.99,
          categoryId: 'category_electronics',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: true,
          isActive: false,
        };

        nock(BASE_URL)
          .patch('/product-management/products/product_123/status', { isActive: false })
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.updateStatus('product_123', false);

        expect(result.isActive).toBe(false);
      });
    });

    describe('delete', () => {
      it('should delete a product', async () => {
        nock(BASE_URL)
          .delete('/product-management/products/product_123')
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: true,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.delete('product_123');
        expect(result).toBe(true);
      });

      it('should throw API error when product not found', async () => {
        nock(BASE_URL)
          .delete('/product-management/products/invalid_id')
          .reply(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Product not found' },
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        await expect(
          client.products.delete('invalid_id')
        ).rejects.toThrow(WiilAPIError);
      });
    });

    describe('createBatch', () => {
      it('should create multiple products in batch', async () => {
        const batchData: CreateBusinessProduct[] = [
          {
            name: 'T-Shirt',
            price: 19.99,
            categoryId: 'category_clothing',
            isAlcoholic: false,
            requiresAmount: false,
            trackInventory: false,
            isActive: true,
            variants: [{ axisValues: {}, isActive: true, isDefault: true }],
          },
        ];

        const mockResponse: PaginatedResultType<ProductDisplay> = {
          data: [
            {
              id: 'product_tshirt',
              name: 'T-Shirt',
              price: 19.99,
              categoryId: 'category_clothing',
              isAlcoholic: false,
              requiresAmount: false,
              trackInventory: false,
              isActive: true,
              variants: [
                {
                  id: 'variant_tshirt',
                  productId: 'product_tshirt',
                  axisValues: {},
                  isActive: true,
                  isDefault: true,
                  stockStatus: StockStatus.IN_STOCK,
                },
              ],
              isVariantSelectable: false,
            },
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
          .post('/product-management/products/batch', batchData)
          .matchHeader('X-Wiil-Api-Key', API_KEY)
          .reply(200, {
            success: true,
            data: mockResponse,
            metadata: { timestamp: Date.now(), version: 'v1' },
          });

        const result = await client.products.createBatch(batchData);

        expect(result.data).toHaveLength(1);
        expect(result.data[0].variants[0].id).toBe('variant_tshirt');
      });

      it('should throw validation error when batch size exceeds limit', async () => {
        const oversizedBatch: CreateBusinessProduct[] = Array.from({ length: 101 }, (_, i) => ({
          name: `Product ${i}`,
          price: 1,
          categoryId: 'category_1',
          isAlcoholic: false,
          requiresAmount: false,
          trackInventory: false,
          isActive: true,
          variants: [{ axisValues: {}, isActive: true, isDefault: true }],
        }));

        await expect(
          client.products.createBatch(oversizedBatch)
        ).rejects.toThrow(WiilValidationError);
      });
    });
  });
});
