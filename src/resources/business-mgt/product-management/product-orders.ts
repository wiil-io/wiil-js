/**
 * @fileoverview Product Orders resource for managing customer product orders.
 * @module resources/product-orders
 */

import {
  ProductOrder,
  CreateProductOrder,
  CreateProductOrderSchema,
  UpdateProductOrder,
  UpdateProductOrderSchema,
  UpdateProductOrderStatus,
  UpdateProductOrderStatusSchema,
  OrderStatus,
  PaginatedResultType,
  PaginationRequest,
} from 'wiil-core-js';
import { HttpClient } from '../../../client/HttpClient';

/**
 * Resource class for managing product orders in the WIIL Platform.
 */
export class ProductOrdersResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/product-orders';

  constructor(http: HttpClient) {
    this.http = http;
  }

  public async create(data: CreateProductOrder): Promise<ProductOrder> {
    return this.http.post<CreateProductOrder, ProductOrder>(
      this.resource_path,
      data,
      CreateProductOrderSchema
    );
  }

  public async get(id: string): Promise<ProductOrder> {
    return this.http.get<ProductOrder>(`${this.resource_path}/${id}`);
  }

  public async getByCustomer(
    customerId: string,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ProductOrder>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-customer/${customerId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ProductOrder>>(path);
  }

  /**
   * Retrieves product orders with the given status.
   */
  public async getByStatus(
    status: OrderStatus,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ProductOrder>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-status/${status}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ProductOrder>>(path);
  }

  public async update(data: UpdateProductOrder): Promise<ProductOrder> {
    return this.http.patch<UpdateProductOrder, ProductOrder>(
      this.resource_path,
      data,
      UpdateProductOrderSchema
    );
  }

  /**
   * Transitions a product order to a new status.
   *
   * @param data - Status update; `data.id` identifies the order
   */
  public async updateStatus(data: UpdateProductOrderStatus): Promise<ProductOrder> {
    return this.http.patch<UpdateProductOrderStatus, ProductOrder>(
      `${this.resource_path}/${data.id}/status`,
      data,
      UpdateProductOrderStatusSchema
    );
  }

  public async cancel(id: string, data: { cancelReason: string }): Promise<ProductOrder> {
    return this.http.post<{ cancelReason: string }, ProductOrder>(
      `${this.resource_path}/${id}/cancel`,
      data
    );
  }

  public async delete(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/${id}`);
  }

  public async list(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ProductOrder>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ProductOrder>>(path);
  }
}
