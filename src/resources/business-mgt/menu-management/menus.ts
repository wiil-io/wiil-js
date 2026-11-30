/**
 * @fileoverview Menus resource for managing menu categories and items.
 * @module resources/menus
 */

import {
  MenuCategory,
  CreateMenuCategory,
  CreateMenuCategorySchema,
  UpdateMenuCategory,
  UpdateMenuCategorySchema,
  BusinessMenuItem,
  CreateBusinessMenuItem,
  CreateBusinessMenuItemSchema,
  UpdateBusinessMenuItem,
  UpdateBusinessMenuItemSchema,
  MenuItemCatalog,
  PaginatedResultType,
  PaginationRequest,
} from 'wiil-core-js';
import { HttpClient } from '../../../client/HttpClient';
import { WiilValidationError } from '../../../errors/WiilError';

const CATEGORY_BATCH_LIMIT = 50;
const ITEM_BATCH_LIMIT = 100;

/**
 * Resource class for managing menus in the WIIL Platform.
 *
 * @remarks
 * Provides comprehensive methods for managing menu categories and menu items.
 * Supports batch operations and filtering. All methods require proper
 * authentication via API key.
 */
export class MenusResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/menu-management';

  /**
   * Creates a new MenusResource instance.
   *
   * @param http - HTTP client for API communication
   *
   * @internal
   */
  constructor(http: HttpClient) {
    this.http = http;
  }

  // =============== Menu Category Methods ===============

  /**
   * Creates a new menu category.
   */
  public async createCategory(data: CreateMenuCategory): Promise<MenuCategory> {
    return this.http.post<CreateMenuCategory, MenuCategory>(
      `${this.resource_path}/categories`,
      data,
      CreateMenuCategorySchema
    );
  }

  /**
   * Retrieves a menu category by ID.
   */
  public async getCategory(id: string): Promise<MenuCategory> {
    return this.http.get<MenuCategory>(`${this.resource_path}/categories/${id}`);
  }

  /**
   * Lists all menu categories with optional pagination.
   */
  public async listCategories(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<MenuCategory>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/categories${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<MenuCategory>>(path);
  }

  /**
   * Updates a menu category.
   */
  public async updateCategory(data: UpdateMenuCategory): Promise<MenuCategory> {
    return this.http.patch<UpdateMenuCategory, MenuCategory>(
      `${this.resource_path}/categories`,
      data,
      UpdateMenuCategorySchema
    );
  }

  /**
   * Deletes a menu category.
   */
  public async deleteCategory(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/categories/${id}`);
  }

  /**
   * Sets the display order for a menu category.
   */
  public async setCategoryDisplayOrder(id: string, displayOrder: number): Promise<MenuCategory> {
    return this.http.patch<{ displayOrder: number }, MenuCategory>(
      `${this.resource_path}/categories/${id}/display-order`,
      { displayOrder }
    );
  }

  /**
   * Sets the display order of menu items within a category.
   *
   * @param categoryId - Category ID
   * @param itemOrders - Each menu item ID with its new display order
   */
  public async reorderItems(
    categoryId: string,
    itemOrders: Array<{ itemId: string; displayOrder: number }>
  ): Promise<boolean> {
    return this.http.post<{ itemOrders: Array<{ itemId: string; displayOrder: number }> }, boolean>(
      `${this.resource_path}/categories/${categoryId}/reorder-items`,
      { itemOrders }
    );
  }

  // =============== Menu Item Methods ===============

  /**
   * Creates a new menu item.
   */
  public async createItem(data: CreateBusinessMenuItem): Promise<MenuItemCatalog> {
    return this.http.post<CreateBusinessMenuItem, MenuItemCatalog>(
      `${this.resource_path}/items`,
      data,
      CreateBusinessMenuItemSchema
    );
  }

  /**
   * Retrieves a menu item by ID.
   */
  public async getItem(id: string): Promise<MenuItemCatalog> {
    return this.http.get<MenuItemCatalog>(`${this.resource_path}/items/${id}`);
  }

  /**
   * Lists menu items with pagination.
   */
  public async listItems(
    params?: Partial<PaginationRequest & { includeDeleted?: boolean }>
  ): Promise<PaginatedResultType<MenuItemCatalog>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
    if (params?.includeDeleted !== undefined) queryParams.append('includeDeleted', params.includeDeleted.toString());

    const path = `${this.resource_path}/items${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<MenuItemCatalog>>(path);
  }

  /**
   * Retrieves menu items by category with optional pagination.
   */
  public async getItemsByCategory(
    categoryId: string,
    params?: Partial<PaginationRequest & { includeUnavailable?: boolean }>
  ): Promise<PaginatedResultType<MenuItemCatalog>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
    if (params?.includeUnavailable !== undefined) queryParams.append('includeUnavailable', params.includeUnavailable.toString());

    const path = `${this.resource_path}/items/by-category/${categoryId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<MenuItemCatalog>>(path);
  }

  /**
   * Retrieves popular menu items with optional pagination.
   */
  public async getPopularItems(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<MenuItemCatalog>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/items/popular${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<MenuItemCatalog>>(path);
  }

  /**
   * Updates a menu item.
   */
  public async updateItem(data: UpdateBusinessMenuItem): Promise<MenuItemCatalog> {
    return this.http.patch<UpdateBusinessMenuItem, MenuItemCatalog>(
      `${this.resource_path}/items`,
      data,
      UpdateBusinessMenuItemSchema
    );
  }

  /**
   * Deletes a menu item.
   */
  public async deleteItem(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/items/${id}`);
  }

  /**
   * Sets the active status of a menu item.
   */
  public async toggleItemActive(id: string, isActive: boolean): Promise<MenuItemCatalog> {
    return this.http.patch<{ isActive: boolean }, MenuItemCatalog>(
      `${this.resource_path}/items/${id}/toggle-active`,
      { isActive }
    );
  }

  /**
   * Sets the availability status of a menu item.
   */
  public async toggleItemAvailability(id: string, isAvailable: boolean): Promise<MenuItemCatalog> {
    return this.http.patch<{ isAvailable: boolean }, MenuItemCatalog>(
      `${this.resource_path}/items/${id}/toggle-availability`,
      { isAvailable }
    );
  }

  /**
   * Sets the display order for a menu item.
   */
  public async setItemDisplayOrder(id: string, displayOrder: number): Promise<MenuItemCatalog> {
    return this.http.patch<{ displayOrder: number }, MenuItemCatalog>(
      `${this.resource_path}/items/${id}/display-order`,
      { displayOrder }
    );
  }

  /**
   * Updates availability for multiple menu items in bulk.
   *
   * @returns Promise resolving to the updated menu items
   */
  public async updateItemsAvailabilityBulk(
    data: { itemIds: string[]; isAvailable: boolean }
  ): Promise<PaginatedResultType<BusinessMenuItem>> {
    return this.http.patch<{ itemIds: string[]; isAvailable: boolean }, PaginatedResultType<BusinessMenuItem>>(
      `${this.resource_path}/items/availability/bulk`,
      data
    );
  }

  /**
   * Creates multiple menu categories in a single batch request.
   *
   * @param data - Array of menu category data (maximum 50 items)
   * @returns Promise resolving to paginated result of created menu categories
   *
   * @throws {@link WiilValidationError} - When input validation fails or batch limit exceeded
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async createCategoryBatch(
    data: CreateMenuCategory[]
  ): Promise<PaginatedResultType<MenuCategory>> {
    if (data.length > CATEGORY_BATCH_LIMIT) {
      throw new WiilValidationError(
        `Batch size exceeds maximum limit of ${CATEGORY_BATCH_LIMIT}`,
        [{ path: ['data'], message: `Array length ${data.length} exceeds maximum of ${CATEGORY_BATCH_LIMIT}` }]
      );
    }

    for (let i = 0; i < data.length; i++) {
      const validation = CreateMenuCategorySchema.safeParse(data[i]);
      if (!validation.success) {
        throw new WiilValidationError(
          `Validation failed for item at index ${i}`,
          validation.error.issues
        );
      }
    }

    return this.http.post<CreateMenuCategory[], PaginatedResultType<MenuCategory>>(
      `${this.resource_path}/categories/batch`,
      data
    );
  }

  /**
   * Creates multiple menu items in a single batch request.
   *
   * @param data - Array of menu item data (maximum 100 items)
   * @returns Promise resolving to paginated result of created menu items
   *
   * @throws {@link WiilValidationError} - When input validation fails or batch limit exceeded
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async createItemBatch(
    data: CreateBusinessMenuItem[]
  ): Promise<PaginatedResultType<MenuItemCatalog>> {
    if (data.length > ITEM_BATCH_LIMIT) {
      throw new WiilValidationError(
        `Batch size exceeds maximum limit of ${ITEM_BATCH_LIMIT}`,
        [{ path: ['data'], message: `Array length ${data.length} exceeds maximum of ${ITEM_BATCH_LIMIT}` }]
      );
    }

    for (let i = 0; i < data.length; i++) {
      const validation = CreateBusinessMenuItemSchema.safeParse(data[i]);
      if (!validation.success) {
        throw new WiilValidationError(
          `Validation failed for item at index ${i}`,
          validation.error.issues
        );
      }
    }

    return this.http.post<CreateBusinessMenuItem[], PaginatedResultType<MenuItemCatalog>>(
      `${this.resource_path}/items/batch`,
      data
    );
  }
}
