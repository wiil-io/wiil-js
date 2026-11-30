/**
 * @fileoverview Tests for Product Orders resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  ProductOrder,
  ProductOrderItem,
  CreateProductOrder,
  UpdateProductOrder,
  UpdateProductOrderStatus,
  OrderPricing,
  PaginatedResultType,
  OrderStatus,
  PaymentStatus,
} from 'wiil-core-js';
import { WiilAPIError, WiilValidationError } from '../../../errors/WiilError';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

/** Builds an order pricing breakdown with every defaulted field resolved. */
function buildPricing(overrides: Partial<OrderPricing> = {}): OrderPricing {
  return {
    subtotal: 0,
    appliedPricingRules: [],
    totalPricingAdjustmentAmount: 0,
    appliedDiscounts: [],
    totalDiscountAmount: 0,
    appliedTaxes: [],
    totalTaxAmount: 0,
    tax: 0,
    tip: 0,
    shippingAmount: 0,
    discount: 0,
    total: 0,
    currency: 'USD',
    ...overrides,
  };
}

/** Builds a product order item as the API returns it. */
function buildOrderItem(overrides: Partial<ProductOrderItem> = {}): ProductOrderItem {
  return {
    id: 'item_1',
    productOrderId: 'order_123',
    productId: 'prod_123',
    variantId: 'variant_123',
    itemName: 'Smart Watch',
    sku: null,
    quantity: 1,
    unitPrice: 299.99,
    totalPrice: 299.99,
    requiresAmount: false,
    priceEntryId: null,
    warrantyInfo: null,
    status: OrderStatus.PENDING,
    notes: null,
    ...overrides,
  };
}

/** Builds a product order as the API returns it. */
function buildOrder(overrides: Partial<ProductOrder> = {}): ProductOrder {
  return {
    id: 'order_123',
    paymentLinkRequested: false,
    terminalId: null,
    operatorId: null,
    orderNumber: 'ORD-2024-001',
    status: OrderStatus.PENDING,
    items: [buildOrderItem()],
    priceListId: null,
    customerId: 'cust_456',
    pricing: buildPricing({ subtotal: 100, tax: 8, shippingAmount: 10, total: 118 }),
    paymentStatus: PaymentStatus.PENDING,
    paymentMethod: null,
    paymentReference: null,
    orderDate: Date.now(),
    requestedDeliveryDate: null,
    shippedDate: null,
    deliveredDate: null,
    shippingMethod: null,
    trackingNumber: null,
    shippingCarrier: null,
    shippingQuoteId: null,
    cancelReason: null,
    notes: null,
    serviceConversationConfigId: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

describe('ProductOrdersResource', () => {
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
    it('should create a new product order with shipping', async () => {
      const orderDate = Date.now();
      const requestedDeliveryDate = orderDate + 7 * 24 * 60 * 60 * 1000;
      const pricing = buildPricing({
        subtotal: 179.97,
        tax: 14.40,
        shippingAmount: 9.99,
        total: 204.36,
      });

      const input: CreateProductOrder = {
        paymentLinkRequested: true,
        terminalId: null,
        operatorId: null,
        status: OrderStatus.PENDING,
        items: [
          {
            productId: 'prod_123',
            variantId: 'variant_black',
            itemName: 'Wireless Headphones',
            sku: 'WH-2024-BLK',
            quantity: 2,
            unitPrice: 79.99,
            totalPrice: 159.98,
            priceEntryId: null,
            warrantyInfo: '1-year manufacturer warranty',
            status: OrderStatus.PENDING,
            notes: null,
          },
          {
            productId: 'prod_456',
            variantId: 'variant_clear',
            itemName: 'Phone Case',
            sku: 'PC-2024-CLR',
            quantity: 1,
            unitPrice: 19.99,
            totalPrice: 19.99,
            priceEntryId: null,
            warrantyInfo: null,
            status: OrderStatus.PENDING,
            notes: null,
          },
        ],
        priceListId: null,
        customerId: 'cust_789',
        pricing,
        paymentStatus: PaymentStatus.PENDING,
        paymentMethod: 'credit_card',
        paymentReference: null,
        billingAddress: {
          street: '123 Billing Ave',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
        },
        orderDate,
        requestedDeliveryDate,
        shippingAddress: {
          street: '456 Delivery St',
          city: 'Brooklyn',
          state: 'NY',
          postalCode: '11201',
          country: 'US',
          deliveryInstructions: 'Leave at front door',
        },
        shippingMethod: 'Standard',
        trackingNumber: null,
        shippingCarrier: null,
        notes: null,
      };

      const mockResponse = buildOrder({
        paymentLinkRequested: true,
        items: [
          buildOrderItem({
            id: 'item_1',
            productId: 'prod_123',
            variantId: 'variant_black',
            itemName: 'Wireless Headphones',
            sku: 'WH-2024-BLK',
            quantity: 2,
            unitPrice: 79.99,
            totalPrice: 159.98,
            warrantyInfo: '1-year manufacturer warranty',
          }),
          buildOrderItem({
            id: 'item_2',
            productId: 'prod_456',
            variantId: 'variant_clear',
            itemName: 'Phone Case',
            sku: 'PC-2024-CLR',
            quantity: 1,
            unitPrice: 19.99,
            totalPrice: 19.99,
          }),
        ],
        customerId: 'cust_789',
        customer: {
          name: 'John Doe',
          phone: '+12125551234',
          email: 'john@example.com',
        },
        pricing,
        paymentMethod: 'credit_card',
        billingAddress: input.billingAddress,
        orderDate,
        requestedDeliveryDate,
        shippingAddress: input.shippingAddress,
        shippingMethod: 'Standard',
      });

      nock(BASE_URL)
        .post('/product-orders', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.create(input);

      expect(result.id).toBe('order_123');
      expect(result.orderNumber).toBe('ORD-2024-001');
      expect(result.paymentLinkRequested).toBe(true);
      expect(result.items).toHaveLength(2);
      expect(result.items[0].itemName).toBe('Wireless Headphones');
      expect(result.items[0].variantId).toBe('variant_black');
      expect(result.items[0].quantity).toBe(2);
      expect(result.items[0].requiresAmount).toBe(false);
      expect(result.pricing.total).toBe(204.36);
      expect(result.shippingMethod).toBe('Standard');
    });

    it('should create a paid product order with tracking information', async () => {
      const orderDate = Date.now();
      const pricing = buildPricing({
        subtotal: 1299.99,
        tax: 104.00,
        discount: 100.00,
        total: 1303.99,
      });

      const input: CreateProductOrder = {
        paymentLinkRequested: false,
        terminalId: null,
        operatorId: null,
        status: OrderStatus.PREPARING,
        items: [
          {
            productId: 'prod_999',
            variantId: 'variant_15in_16gb',
            itemName: 'Laptop Computer',
            sku: 'LT-2024-15',
            quantity: 1,
            unitPrice: 1299.99,
            totalPrice: 1299.99,
            priceEntryId: null,
            warrantyInfo: '3-year extended warranty',
            status: OrderStatus.PREPARING,
            notes: null,
          },
        ],
        priceListId: null,
        customerId: 'cust_456',
        pricing,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: 'paypal',
        paymentReference: 'PP-2024-XYZ789',
        orderDate,
        requestedDeliveryDate: null,
        shippingAddress: {
          street: '789 Tech Blvd',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94102',
          country: 'US',
        },
        shippingMethod: 'Express',
        trackingNumber: '1Z999AA1234567890',
        shippingCarrier: 'UPS',
        notes: null,
      };

      const mockResponse = buildOrder({
        id: 'order_999',
        orderNumber: 'ORD-2024-999',
        status: OrderStatus.PREPARING,
        items: [
          buildOrderItem({
            id: 'item_999',
            productOrderId: 'order_999',
            productId: 'prod_999',
            variantId: 'variant_15in_16gb',
            itemName: 'Laptop Computer',
            sku: 'LT-2024-15',
            unitPrice: 1299.99,
            totalPrice: 1299.99,
            warrantyInfo: '3-year extended warranty',
            status: OrderStatus.PREPARING,
          }),
        ],
        pricing,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: 'paypal',
        paymentReference: 'PP-2024-XYZ789',
        amountPaid: 1303.99,
        orderDate,
        shippingAddress: input.shippingAddress,
        shippingMethod: 'Express',
        trackingNumber: '1Z999AA1234567890',
        shippingCarrier: 'UPS',
      });

      nock(BASE_URL)
        .post('/product-orders', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.create(input);

      expect(result.trackingNumber).toBe('1Z999AA1234567890');
      expect(result.shippingCarrier).toBe('UPS');
      expect(result.paymentReference).toBe('PP-2024-XYZ789');
      expect(result.amountPaid).toBe(1303.99);
    });

    it('should throw validation error when an item has no variant', async () => {
      const input = {
        paymentLinkRequested: false,
        status: OrderStatus.PENDING,
        items: [
          {
            productId: 'prod_123',
            itemName: 'Wireless Headphones',
            quantity: 1,
            unitPrice: 79.99,
            totalPrice: 79.99,
          },
        ],
        customerId: 'cust_789',
        pricing: buildPricing({ subtotal: 79.99, total: 79.99 }),
        paymentStatus: PaymentStatus.PENDING,
        orderDate: Date.now(),
      } as unknown as CreateProductOrder;

      await expect(
        client.productOrders.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a product order by ID', async () => {
      const mockResponse = buildOrder({
        status: OrderStatus.OUT_FOR_DELIVERY,
        items: [buildOrderItem({ itemName: 'Smart Watch', status: OrderStatus.OUT_FOR_DELIVERY })],
        pricing: buildPricing({ subtotal: 299.99, tax: 24.00, shippingAmount: 5.99, total: 329.98 }),
        paymentStatus: PaymentStatus.PAID,
        shippedDate: Date.now(),
        shippingAddress: {
          street: '123 Main St',
          city: 'Boston',
          state: 'MA',
          postalCode: '02101',
          country: 'US',
        },
      });

      nock(BASE_URL)
        .get('/product-orders/order_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.get('order_123');

      expect(result.id).toBe('order_123');
      expect(result.status).toBe(OrderStatus.OUT_FOR_DELIVERY);
      expect(result.shippedDate).toBeDefined();
      expect(result.items[0].itemName).toBe('Smart Watch');
    });

    it('should throw API error when order not found', async () => {
      nock(BASE_URL)
        .get('/product-orders/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Product order not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.productOrders.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByCustomer', () => {
    it('should retrieve product orders by customer ID', async () => {
      const mockOrders: ProductOrder[] = [
        buildOrder({
          id: 'order_1',
          orderNumber: 'ORD-001',
          status: OrderStatus.COMPLETED,
          items: [buildOrderItem({ id: 'item_1', productOrderId: 'order_1', itemName: 'Product A', unitPrice: 50, totalPrice: 50 })],
          paymentStatus: PaymentStatus.PAID,
          deliveredDate: Date.now(),
        }),
        buildOrder({
          id: 'order_2',
          orderNumber: 'ORD-002',
          status: OrderStatus.PENDING,
          items: [buildOrderItem({ id: 'item_2', productOrderId: 'order_2', itemName: 'Product B', unitPrice: 75, totalPrice: 75 })],
        }),
      ];

      const mockResponse: PaginatedResultType<ProductOrder> = {
        data: mockOrders,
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
        .get('/product-orders/by-customer/cust_456')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.getByCustomer('cust_456');

      expect(result.data).toHaveLength(2);
      expect(result.data.every(order => order.customerId === 'cust_456')).toBe(true);
      expect(result.data[0].status).toBe(OrderStatus.COMPLETED);
    });

    it('should get customer orders with pagination', async () => {
      const mockResponse: PaginatedResultType<ProductOrder> = {
        data: [],
        meta: {
          page: 2,
          pageSize: 10,
          totalCount: 15,
          totalPages: 2,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      };

      nock(BASE_URL)
        .get('/product-orders/by-customer/cust_789')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.getByCustomer('cust_789', {
        page: 2,
        pageSize: 10,
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  describe('getByStatus', () => {
    it('should retrieve product orders by status', async () => {
      const mockResponse: PaginatedResultType<ProductOrder> = {
        data: [buildOrder({ status: OrderStatus.SHIPPED })],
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
        .get('/product-orders/by-status/shipped')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.getByStatus(OrderStatus.SHIPPED);

      expect(result.data).toHaveLength(1);
      expect(result.data[0].status).toBe(OrderStatus.SHIPPED);
    });

    it('should retrieve product orders by status with pagination', async () => {
      const mockResponse: PaginatedResultType<ProductOrder> = {
        data: [],
        meta: {
          page: 3,
          pageSize: 5,
          totalCount: 12,
          totalPages: 3,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      };

      nock(BASE_URL)
        .get('/product-orders/by-status/pending')
        .query({ page: '3', pageSize: '5' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.getByStatus(OrderStatus.PENDING, {
        page: 3,
        pageSize: 5,
      });

      expect(result.meta.page).toBe(3);
    });
  });

  describe('update', () => {
    it('should update a product order', async () => {
      const updateData: UpdateProductOrder = {
        id: 'order_123',
        status: OrderStatus.PREPARING,
        shippingCarrier: 'FedEx',
        trackingNumber: '1234567890',
        notes: 'Rush order - process immediately',
      };

      const mockResponse = buildOrder({
        status: OrderStatus.PREPARING,
        items: [buildOrderItem({ status: OrderStatus.PREPARING })],
        paymentStatus: PaymentStatus.PAID,
        shippingCarrier: 'FedEx',
        trackingNumber: '1234567890',
        notes: 'Rush order - process immediately',
      });

      nock(BASE_URL)
        .patch('/product-orders', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.update(updateData);

      expect(result.status).toBe(OrderStatus.PREPARING);
      expect(result.shippingCarrier).toBe('FedEx');
      expect(result.trackingNumber).toBe('1234567890');
      expect(result.notes).toBe('Rush order - process immediately');
    });

    it('should replace items with existing and new items', async () => {
      const updateData: UpdateProductOrder = {
        id: 'order_123',
        items: [
          {
            id: 'item_1',
            productOrderId: 'order_123',
            productId: 'prod_123',
            variantId: 'variant_123',
            itemName: 'Smart Watch',
            sku: null,
            quantity: 2,
            unitPrice: 299.99,
            totalPrice: 599.98,
            priceEntryId: null,
            warrantyInfo: null,
            status: OrderStatus.PENDING,
            notes: null,
          },
          {
            productId: 'prod_789',
            variantId: 'variant_789',
            itemName: 'Watch Strap',
            sku: null,
            quantity: 1,
            unitPrice: 24.99,
            totalPrice: 24.99,
            priceEntryId: null,
            warrantyInfo: null,
            status: OrderStatus.PENDING,
            notes: null,
          },
        ],
      };

      const mockResponse = buildOrder({
        items: [
          buildOrderItem({ quantity: 2, totalPrice: 599.98 }),
          buildOrderItem({
            id: 'item_2',
            productId: 'prod_789',
            variantId: 'variant_789',
            itemName: 'Watch Strap',
            unitPrice: 24.99,
            totalPrice: 24.99,
          }),
        ],
      });

      nock(BASE_URL)
        .patch('/product-orders', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.update(updateData);

      expect(result.items).toHaveLength(2);
      expect(result.items[0].quantity).toBe(2);
      expect(result.items[1].itemName).toBe('Watch Strap');
    });
  });

  describe('updateStatus', () => {
    it('should update order status', async () => {
      const statusUpdate: UpdateProductOrderStatus = {
        id: 'order_123',
        status: OrderStatus.SHIPPED,
        shippedDate: Date.now(),
        trackingNumber: '1Z999AA1234567890',
      };

      const mockResponse = buildOrder({
        status: OrderStatus.SHIPPED,
        items: [buildOrderItem({ status: OrderStatus.SHIPPED })],
        paymentStatus: PaymentStatus.PAID,
        shippedDate: statusUpdate.shippedDate,
        trackingNumber: '1Z999AA1234567890',
      });

      nock(BASE_URL)
        .patch('/product-orders/order_123/status', statusUpdate)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.updateStatus(statusUpdate);

      expect(result.status).toBe(OrderStatus.SHIPPED);
      expect(result.shippedDate).toBe(statusUpdate.shippedDate);
      expect(result.trackingNumber).toBe('1Z999AA1234567890');
    });

    it('should throw validation error for an unknown status', async () => {
      const statusUpdate = { id: 'order_123', status: 'lost' } as unknown as UpdateProductOrderStatus;

      await expect(
        client.productOrders.updateStatus(statusUpdate)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('cancel', () => {
    it('should cancel an order with reason', async () => {
      const mockResponse = buildOrder({
        status: OrderStatus.CANCELLED,
        items: [buildOrderItem({ status: OrderStatus.CANCELLED })],
        paymentStatus: PaymentStatus.REFUNDED,
        cancelReason: 'Customer requested cancellation',
      });

      nock(BASE_URL)
        .post('/product-orders/order_123/cancel', { cancelReason: 'Customer requested cancellation' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.cancel('order_123', { cancelReason: 'Customer requested cancellation' });

      expect(result.status).toBe(OrderStatus.CANCELLED);
      expect(result.cancelReason).toBe('Customer requested cancellation');
      expect(result.paymentStatus).toBe(PaymentStatus.REFUNDED);
    });
  });

  describe('delete', () => {
    it('should delete a product order', async () => {
      nock(BASE_URL)
        .delete('/product-orders/order_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.delete('order_123');
      expect(result).toBe(true);
    });

    it('should throw API error when order not found', async () => {
      nock(BASE_URL)
        .delete('/product-orders/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Product order not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.productOrders.delete('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('list', () => {
    it('should list product orders with pagination', async () => {
      const mockOrders: ProductOrder[] = [
        buildOrder({ id: 'order_1', orderNumber: 'ORD-2024-001', status: OrderStatus.COMPLETED, paymentStatus: PaymentStatus.PAID }),
        buildOrder({ id: 'order_2', orderNumber: 'ORD-2024-002', status: OrderStatus.OUT_FOR_DELIVERY, paymentStatus: PaymentStatus.PAID }),
      ];

      const mockResponse: PaginatedResultType<ProductOrder> = {
        data: mockOrders,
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
        .get('/product-orders')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.list();

      expect(result.data).toHaveLength(2);
      expect(result.meta.totalCount).toBe(2);
      expect(result.data[0].orderNumber).toBe('ORD-2024-001');
      expect(result.data[1].orderNumber).toBe('ORD-2024-002');
    });

    it('should list orders with custom pagination parameters', async () => {
      const mockResponse: PaginatedResultType<ProductOrder> = {
        data: [],
        meta: {
          page: 3,
          pageSize: 25,
          totalCount: 75,
          totalPages: 3,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      };

      nock(BASE_URL)
        .get('/product-orders')
        .query({ page: '3', pageSize: '25' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.productOrders.list({
        page: 3,
        pageSize: 25,
      });

      expect(result.meta.page).toBe(3);
      expect(result.meta.pageSize).toBe(25);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });
});
