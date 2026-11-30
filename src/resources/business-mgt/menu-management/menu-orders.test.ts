/**
 * @fileoverview Tests for Menu Orders resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../../client/WiilClient';
import {
  MenuOrder,
  MenuOrderItem,
  CreateMenuOrder,
  UpdateMenuOrder,
  UpdateMenuOrderStatus,
  OrderPricing,
  PaginatedResultType,
  MenuOrderType,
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

/** Builds a menu order line as the API returns it. */
function buildOrderItem(overrides: Partial<MenuOrderItem> = {}): MenuOrderItem {
  return {
    id: 'orderitem_1',
    menuOrderId: 'order_123',
    menuItemId: 'item_123',
    variantId: 'variant_123',
    itemName: 'Burger',
    quantity: 1,
    unitPrice: 10.99,
    totalPrice: 10.99,
    specialInstructions: null,
    customizations: null,
    status: OrderStatus.PENDING,
    preparationTime: null,
    notes: null,
    requiresAmount: false,
    ...overrides,
  };
}

/** Builds a menu order as the API returns it. */
function buildOrder(overrides: Partial<MenuOrder> = {}): MenuOrder {
  return {
    id: 'order_123',
    paymentLinkRequested: false,
    terminalId: null,
    operatorId: null,
    orderNumber: '#1234',
    type: MenuOrderType.TAKEOUT,
    status: OrderStatus.PENDING,
    items: [buildOrderItem()],
    customerId: 'cust_123',
    customer: null,
    pricing: buildPricing({ subtotal: 10.99, tax: 1.10, total: 12.09 }),
    paymentStatus: PaymentStatus.PENDING,
    paymentMethod: null,
    paymentReference: null,
    orderDate: Date.now(),
    requestedTime: null,
    estimatedReadyTime: null,
    actualReadyTime: null,
    specialInstructions: null,
    allergies: null,
    tableNumber: null,
    cancelReason: null,
    notes: null,
    serviceConversationConfigId: null,
    deliveryAddress: null,
    shippingQuoteId: null,
    deliveryTrackingUrl: null,
    tip: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

describe('MenuOrdersResource', () => {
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
    it('should create a new menu order', async () => {
      const orderDate = Date.now();
      const requestedTime = orderDate + 3600000;
      const pricing = buildPricing({ subtotal: 25.98, tax: 2.60, tip: 5.00, total: 33.58 });

      const input: CreateMenuOrder = {
        paymentLinkRequested: true,
        terminalId: null,
        operatorId: null,
        type: MenuOrderType.TAKEOUT,
        status: OrderStatus.PENDING,
        items: [
          {
            menuItemId: 'item_123',
            variantId: 'variant_123',
            itemName: 'Cheeseburger',
            quantity: 2,
            unitPrice: 12.99,
            totalPrice: 25.98,
            specialInstructions: 'No onions',
            customizations: [
              {
                name: 'Extra Cheese',
                value: 'Yes',
                additionalCost: 1.50,
              },
            ],
            status: OrderStatus.PENDING,
            preparationTime: 15,
            notes: null,
          },
        ],
        customerId: 'cust_456',
        customer: null,
        pricing,
        paymentStatus: PaymentStatus.PENDING,
        paymentMethod: 'credit_card',
        paymentReference: null,
        orderDate,
        requestedTime,
        estimatedReadyTime: null,
        specialInstructions: 'Call upon arrival',
        allergies: null,
        tableNumber: null,
        cancelReason: null,
        notes: null,
        deliveryAddress: null,
        tip: 5.00,
      };

      const mockResponse = buildOrder({
        paymentLinkRequested: true,
        items: [
          buildOrderItem({
            menuItemId: 'item_123',
            variantId: 'variant_123',
            itemName: 'Cheeseburger',
            quantity: 2,
            unitPrice: 12.99,
            totalPrice: 25.98,
            specialInstructions: 'No onions',
            customizations: [
              {
                name: 'Extra Cheese',
                value: 'Yes',
                additionalCost: 1.50,
              },
            ],
            preparationTime: 15,
          }),
        ],
        customerId: 'cust_456',
        pricing,
        paymentMethod: 'credit_card',
        orderDate,
        requestedTime,
        estimatedReadyTime: orderDate + 1800000,
        specialInstructions: 'Call upon arrival',
        serviceConversationConfigId: 'config_789',
        tip: 5.00,
      });

      nock(BASE_URL)
        .post('/menu-orders', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.create(input);

      expect(result.id).toBe('order_123');
      expect(result.orderNumber).toBe('#1234');
      expect(result.type).toBe(MenuOrderType.TAKEOUT);
      expect(result.paymentLinkRequested).toBe(true);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].itemName).toBe('Cheeseburger');
      expect(result.items[0].requiresAmount).toBe(false);
    });

    it('should create a delivery order with address', async () => {
      const orderDate = Date.now();
      const pricing = buildPricing({ subtotal: 18.99, tax: 1.90, shippingAmount: 4.99, total: 25.88 });
      const deliveryAddress = {
        street: '123 Main St',
        street2: 'Apt 4B',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
        deliveryInstructions: 'Ring doorbell',
        coordinates: null,
      };

      const input: CreateMenuOrder = {
        paymentLinkRequested: false,
        terminalId: null,
        operatorId: null,
        type: MenuOrderType.DELIVERY,
        status: OrderStatus.PENDING,
        items: [
          {
            menuItemId: 'item_456',
            variantId: 'variant_456',
            itemName: 'Pizza',
            quantity: 1,
            unitPrice: 18.99,
            totalPrice: 18.99,
            specialInstructions: null,
            customizations: null,
            status: OrderStatus.PENDING,
            preparationTime: null,
            notes: null,
          },
        ],
        customerId: 'cust_789',
        customer: null,
        pricing,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: null,
        paymentReference: null,
        orderDate,
        requestedTime: null,
        estimatedReadyTime: null,
        specialInstructions: null,
        allergies: null,
        tableNumber: null,
        cancelReason: null,
        notes: null,
        deliveryAddress,
        tip: null,
      };

      const mockResponse = buildOrder({
        id: 'order_456',
        orderNumber: '#1235',
        type: MenuOrderType.DELIVERY,
        items: [
          buildOrderItem({
            id: 'orderitem_2',
            menuOrderId: 'order_456',
            menuItemId: 'item_456',
            variantId: 'variant_456',
            itemName: 'Pizza',
            unitPrice: 18.99,
            totalPrice: 18.99,
          }),
        ],
        customerId: 'cust_789',
        pricing,
        paymentStatus: PaymentStatus.PAID,
        orderDate,
        deliveryAddress,
      });

      nock(BASE_URL)
        .post('/menu-orders', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.create(input);

      expect(result.type).toBe(MenuOrderType.DELIVERY);
      expect(result.deliveryAddress).toBeDefined();
      expect(result.deliveryAddress?.street).toBe('123 Main St');
    });

    it('should throw validation error when the order has no items', async () => {
      const input = {
        type: MenuOrderType.TAKEOUT,
        items: [],
        customerId: 'cust_456',
        pricing: buildPricing(),
        orderDate: Date.now(),
      } as unknown as CreateMenuOrder;

      await expect(
        client.menuOrders.create(input)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve a menu order by ID', async () => {
      const mockResponse = buildOrder({
        type: MenuOrderType.DINE_IN,
        status: OrderStatus.PREPARING,
        items: [buildOrderItem({ itemName: 'Steak', unitPrice: 32.99, totalPrice: 32.99, status: OrderStatus.PREPARING })],
        pricing: buildPricing({ subtotal: 32.99, tax: 3.30, total: 36.29 }),
        tableNumber: 'T-15',
      });

      nock(BASE_URL)
        .get('/menu-orders/order_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.get('order_123');

      expect(result.id).toBe('order_123');
      expect(result.type).toBe(MenuOrderType.DINE_IN);
      expect(result.tableNumber).toBe('T-15');
    });

    it('should throw API error when menu order not found', async () => {
      nock(BASE_URL)
        .get('/menu-orders/invalid_id')
        .reply(404, {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Menu order not found' },
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      await expect(
        client.menuOrders.get('invalid_id')
      ).rejects.toThrow(WiilAPIError);
    });
  });

  describe('getByCustomer', () => {
    it('should retrieve menu orders by customer ID', async () => {
      const mockResponse: PaginatedResultType<MenuOrder> = {
        data: [
          buildOrder({
            status: OrderStatus.COMPLETED,
            items: [buildOrderItem({ status: OrderStatus.COMPLETED })],
            paymentStatus: PaymentStatus.PAID,
          }),
        ],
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
        .get('/menu-orders/by-customer/cust_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.getByCustomer('cust_123');

      expect(result.data).toHaveLength(1);
      expect(result.data[0].customerId).toBe('cust_123');
    });
  });

  describe('getByStatus', () => {
    it('should retrieve menu orders by status with pagination', async () => {
      const mockResponse: PaginatedResultType<MenuOrder> = {
        data: [buildOrder({ status: OrderStatus.READY })],
        meta: {
          page: 2,
          pageSize: 10,
          totalCount: 11,
          totalPages: 2,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      };

      nock(BASE_URL)
        .get('/menu-orders/by-status/ready')
        .query({ page: '2', pageSize: '10' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.getByStatus(OrderStatus.READY, { page: 2, pageSize: 10 });

      expect(result.data[0].status).toBe(OrderStatus.READY);
      expect(result.meta.page).toBe(2);
    });
  });

  describe('update', () => {
    it('should update a menu order', async () => {
      const updateData: UpdateMenuOrder = {
        id: 'order_123',
        status: OrderStatus.READY,
        estimatedReadyTime: Date.now() + 600000,
      };

      const mockResponse = buildOrder({
        status: OrderStatus.READY,
        items: [buildOrderItem({ status: OrderStatus.READY })],
        paymentStatus: PaymentStatus.PAID,
        estimatedReadyTime: updateData.estimatedReadyTime,
      });

      nock(BASE_URL)
        .patch('/menu-orders', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.update(updateData);

      expect(result.status).toBe(OrderStatus.READY);
      expect(result.estimatedReadyTime).toBeDefined();
    });

    it('should replace the order lines, changing lines with an id and adding lines without one', async () => {
      const updateData: UpdateMenuOrder = {
        id: 'order_123',
        items: [
          {
            id: 'orderitem_1',
            menuItemId: 'item_123',
            variantId: 'variant_123',
            itemName: 'Burger',
            quantity: 2,
            unitPrice: 10.99,
            totalPrice: 21.98,
          },
          {
            menuItemId: 'item_fries',
            variantId: 'variant_fries_large',
            itemName: 'Fries',
            quantity: 1,
            unitPrice: 4.49,
            totalPrice: 4.49,
            specialInstructions: 'Extra crispy',
          },
        ],
      };

      const mockResponse = buildOrder({
        items: [
          buildOrderItem({ quantity: 2, totalPrice: 21.98 }),
          buildOrderItem({
            id: 'orderitem_2',
            menuItemId: 'item_fries',
            variantId: 'variant_fries_large',
            itemName: 'Fries',
            unitPrice: 4.49,
            totalPrice: 4.49,
            specialInstructions: 'Extra crispy',
          }),
        ],
      });

      nock(BASE_URL)
        .patch('/menu-orders', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.update(updateData);

      expect(result.items).toHaveLength(2);
      expect(result.items[0].quantity).toBe(2);
      expect(result.items[1].itemName).toBe('Fries');
    });

    it('should throw validation error when an order line is listed twice', async () => {
      const line = {
        id: 'orderitem_1',
        menuItemId: 'item_123',
        variantId: 'variant_123',
        itemName: 'Burger',
        quantity: 1,
        unitPrice: 10.99,
        totalPrice: 10.99,
      };
      const updateData: UpdateMenuOrder = {
        id: 'order_123',
        items: [line, { ...line, quantity: 2, totalPrice: 21.98 }],
      };

      await expect(
        client.menuOrders.update(updateData)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('updateStatus', () => {
    it('should update menu order status', async () => {
      const statusUpdate: UpdateMenuOrderStatus = {
        id: 'order_123',
        status: OrderStatus.PREPARING,
        estimatedReadyTime: Date.now() + 900000,
      };

      const mockResponse = buildOrder({
        type: MenuOrderType.DINE_IN,
        status: OrderStatus.PREPARING,
        items: [buildOrderItem({ status: OrderStatus.PREPARING })],
        estimatedReadyTime: statusUpdate.estimatedReadyTime,
      });

      nock(BASE_URL)
        .patch('/menu-orders/order_123/status', statusUpdate)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.updateStatus(statusUpdate);

      expect(result.status).toBe(OrderStatus.PREPARING);
      expect(result.estimatedReadyTime).toBe(statusUpdate.estimatedReadyTime);
    });

    it('should throw validation error for an unknown status', async () => {
      const statusUpdate = { id: 'order_123', status: 'plated' } as unknown as UpdateMenuOrderStatus;

      await expect(
        client.menuOrders.updateStatus(statusUpdate)
      ).rejects.toThrow(WiilValidationError);
    });
  });

  describe('cancel', () => {
    it('should cancel a menu order', async () => {
      const mockResponse = buildOrder({
        type: MenuOrderType.DELIVERY,
        status: OrderStatus.CANCELLED,
        items: [buildOrderItem({ status: OrderStatus.CANCELLED })],
        paymentStatus: PaymentStatus.REFUNDED,
        cancelReason: 'Customer requested cancellation',
      });

      nock(BASE_URL)
        .post('/menu-orders/order_123/cancel', { cancelReason: 'Customer requested cancellation' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.cancel('order_123', { cancelReason: 'Customer requested cancellation' });

      expect(result.status).toBe(OrderStatus.CANCELLED);
      expect(result.cancelReason).toBe('Customer requested cancellation');
    });
  });

  describe('delete', () => {
    it('should delete a menu order', async () => {
      nock(BASE_URL)
        .delete('/menu-orders/order_123')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: true,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.delete('order_123');
      expect(result).toBe(true);
    });
  });

  describe('list', () => {
    it('should list menu orders with pagination', async () => {
      const mockResponse: PaginatedResultType<MenuOrder> = {
        data: [
          buildOrder({
            type: MenuOrderType.DINE_IN,
            status: OrderStatus.COMPLETED,
            items: [buildOrderItem({ status: OrderStatus.COMPLETED })],
            paymentStatus: PaymentStatus.PAID,
          }),
        ],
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
        .get('/menu-orders')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, {
          success: true,
          data: mockResponse,
          metadata: { timestamp: Date.now(), version: 'v1' },
        });

      const result = await client.menuOrders.list();

      expect(result.data).toHaveLength(1);
      expect(result.meta.totalCount).toBe(1);
    });
  });
});
