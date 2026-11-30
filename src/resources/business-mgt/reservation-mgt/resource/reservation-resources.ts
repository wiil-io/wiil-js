/**
 * @fileoverview Reservation Resources resource for managing reservation resources.
 * @module resources/reservation-resources
 */

import {
  Resource,
  CreateResource,
  CreateResourceSchema,
  CreateResourceCatalogBootstrapPlan,
  CreateResourceCatalogBootstrapPlanSchema,
  ResourceCatalogBootstrapResult,
  UpdateResource,
  UpdateResourceSchema,
  ResourceType,
  PaginatedResultType,
  PaginationRequest,
  RoomInventoryCalendar,
  ReplaceRoomInventoryCalendar,
  ReplaceRoomInventoryCalendarSchema,
} from 'wiil-core-js';
import { HttpClient } from '../../../../client/HttpClient';
import { WiilValidationError } from '../../../../errors/WiilError';

const BATCH_LIMIT = 50;

/**
 * Resource class for managing reservation resources in the WIIL Platform.
 *
 * @remarks
 * Provides methods for creating, retrieving, updating, deleting, and listing
 * reservation resources. Reservation resources represent bookable tables, rooms,
 * and rentals. Each resource type has its own capacity and pricing mode: tables use
 * `range` capacity with `none` pricing, rooms use `occupancy` capacity with
 * `dayOfWeek` pricing, and rentals use `single` capacity with `rentalHourly` or
 * `rentalFixed` pricing. Supports filtering by resource type. All methods require
 * proper authentication via API key.
 *
 * @example
 * ```typescript
 * const client = new WiilClient({ apiKey: 'your-api-key' });
 *
 * // Create a new reservation resource
 * const resource = await client.reservationResources.create({
 *   resourceType: ResourceType.TABLE,
 *   name: 'Table 5',
 *   description: 'Window-side table for 4 guests',
 *   capacityConfig: { kind: 'range', min: 2, max: 4 },
 *   pricing: { kind: 'none' },
 *   isAvailable: true,
 *   amenities: [],
 *   checklistTemplate: [],
 *   instances: []
 * });
 *
 * // Get a resource by ID
 * const resource = await client.reservationResources.get('resource_123');
 *
 * // Get resources by type
 * const tables = await client.reservationResources.getByType(ResourceType.TABLE, {
 *   page: 1,
 *   pageSize: 20
 * });
 *
 * // Update a resource
 * const updated = await client.reservationResources.update({
 *   id: 'resource_123',
 *   resourceType: ResourceType.TABLE,
 *   capacityConfig: { kind: 'range', min: 2, max: 6 },
 *   description: 'Expanded table for 6 guests'
 * });
 *
 * // List all resources
 * const resources = await client.reservationResources.list({
 *   page: 1,
 *   pageSize: 20
 * });
 *
 * // Delete a resource
 * const deleted = await client.reservationResources.delete('resource_123');
 * ```
 */
export class ReservationResourcesResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/reservation-resources';

  /**
   * Creates a new ReservationResourcesResource instance.
   *
   * @param http - HTTP client for API communication
   *
   * @internal
   */
  constructor(http: HttpClient) {
    this.http = http;
  }

  public async bootstrap(
    plan: CreateResourceCatalogBootstrapPlan
  ): Promise<ResourceCatalogBootstrapResult> {
    const parsed = CreateResourceCatalogBootstrapPlanSchema.parse(plan);
    return this.http.post<
      CreateResourceCatalogBootstrapPlan,
      ResourceCatalogBootstrapResult
    >(`${this.resource_path}/bootstrap`, parsed, CreateResourceCatalogBootstrapPlanSchema);
  }

  /**
   * Creates a new reservation resource.
   *
   * @param data - Reservation resource data
   * @returns Promise resolving to the created reservation resource
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * // Non-table resources require at least one instance
   * const resource = await client.reservationResources.create({
   *   resourceType: ResourceType.RENTAL,
   *   name: 'Kayak',
   *   capacityConfig: { kind: 'single', value: 1 },
   *   pricing: {
   *     kind: 'rentalHourly',
   *     currency: 'USD',
   *     pricePerHour: 25,
   *     minimumDurationMinutes: 60,
   *     incrementMinutes: 30
   *   },
   *   depositStrategy: ServiceDepositStrategy.FIXED,
   *   depositValue: 100,
   *   taxRuleIds: ['tax_rule_123'],
   *   isAvailable: true,
   *   amenities: [],
   *   checklistTemplate: [],
   *   instances: [{ name: 'Kayak #1', status: ResourceInstanceStatus.AVAILABLE, isAvailable: true }]
   * });
   * console.log('Created resource:', resource.id);
   * ```
   */
  public async create(data: CreateResource): Promise<Resource> {
    return this.http.post<CreateResource, Resource>(
      this.resource_path,
      data,
      CreateResourceSchema
    );
  }

  /**
   * Retrieves a reservation resource by ID.
   *
   * @param id - Reservation resource ID
   * @returns Promise resolving to the reservation resource
   *
   * @throws {@link WiilAPIError} - When the resource is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const resource = await client.reservationResources.get('resource_123');
   * console.log('Resource:', resource.name);
   * console.log('Type:', resource.resourceType);
   * console.log('Capacity:', resource.capacity);
   * ```
   */
  public async get(id: string): Promise<Resource> {
    return this.http.get<Resource>(`${this.resource_path}/${id}`);
  }

  /**
   * Retrieves reservation resources by type.
   *
   * @param type - Resource type
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of resources
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const tables = await client.reservationResources.getByType(ResourceType.TABLE, {
   *   page: 1,
   *   pageSize: 50
   * });
   *
   * console.log(`Found ${tables.meta.totalCount} tables`);
   * tables.data.forEach(table => {
   *   console.log(`- ${table.name}`);
   * });
   * ```
   */
  public async getByType(
    type: ResourceType,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<Resource>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-type/${type}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<Resource>>(path);
  }

  /**
   * Updates an existing reservation resource.
   *
   * @param data - Reservation resource update data (must include id)
   * @returns Promise resolving to the updated reservation resource
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the resource is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * // Send resourceType with capacityConfig or pricing so the mode rules apply
   * const updated = await client.reservationResources.update({
   *   id: 'resource_123',
   *   resourceType: ResourceType.RENTAL,
   *   name: 'Kayak (Premium)',
   *   depositStrategy: ServiceDepositStrategy.PERCENTAGE,
   *   depositValue: 20,
   *   taxRuleIds: ['tax_rule_123']
   * });
   * console.log('Updated resource:', updated.name);
   * ```
   */
  public async update(data: UpdateResource): Promise<Resource> {
    return this.http.patch<UpdateResource, Resource>(
      this.resource_path,
      data,
      UpdateResourceSchema
    );
  }

  /**
   * Deletes a reservation resource.
   *
   * @param id - Reservation resource ID
   * @returns Promise resolving to boolean indicating deletion success
   *
   * @throws {@link WiilAPIError} - When the resource is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @remarks
   * This operation is irreversible. Ensure you have proper authorization
   * before deleting a resource. Existing reservations using this resource may be affected.
   *
   * @example
   * ```typescript
   * const deleted = await client.reservationResources.delete('resource_123');
   * if (deleted) {
   *   console.log('Resource deleted successfully');
   * }
   * ```
   */
  public async delete(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/${id}`);
  }

  /**
   * Lists reservation resources with optional pagination.
   *
   * @param params - Pagination parameters
   * @returns Promise resolving to paginated list of reservation resources
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * // List first page with default page size
   * const result = await client.reservationResources.list();
   *
   * // List with custom pagination
   * const page2 = await client.reservationResources.list({
   *   page: 2,
   *   pageSize: 50
   * });
   *
   * console.log(`Found ${page2.meta.totalCount} resources`);
   * console.log(`Page ${page2.meta.page} of ${page2.meta.totalPages}`);
   * page2.data.forEach(resource => {
   *   console.log(`- ${resource.name} (${resource.resourceType})`);
   * });
   * ```
   */
  public async list(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<Resource>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<Resource>>(path);
  }

  /**
   * Creates multiple reservation resources in a single batch request.
   *
   * @param data - Array of reservation resource data (maximum 50 items)
   * @returns Promise resolving to paginated result of created reservation resources
   *
   * @throws {@link WiilValidationError} - When input validation fails or batch limit exceeded
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const resources = await client.reservationResources.createBatch([
   *   { resourceType: ResourceType.TABLE, name: 'Table 1', capacityConfig: { kind: 'range', min: 1, max: 4 }, ... },
   *   { resourceType: ResourceType.TABLE, name: 'Table 2', capacityConfig: { kind: 'range', min: 2, max: 6 }, ... }
   * ]);
   * console.log(`Created ${resources.data.length} resources`);
   * ```
   */
  public async createBatch(
    data: CreateResource[]
  ): Promise<PaginatedResultType<Resource>> {
    if (data.length > BATCH_LIMIT) {
      throw new WiilValidationError(
        `Batch size exceeds maximum limit of ${BATCH_LIMIT}`,
        [{ path: ['data'], message: `Array length ${data.length} exceeds maximum of ${BATCH_LIMIT}` }]
      );
    }

    for (let i = 0; i < data.length; i++) {
      const validation = CreateResourceSchema.safeParse(data[i]);
      if (!validation.success) {
        throw new WiilValidationError(
          `Validation failed for item at index ${i}`,
          validation.error.issues
        );
      }
    }

    return this.http.post<CreateResource[], PaginatedResultType<Resource>>(
      `${this.resource_path}/batch`,
      data
    );
  }

  public async getInventoryCalendar(
    resourceId: string,
    start: string,
    end: string
  ): Promise<PaginatedResultType<RoomInventoryCalendar>> {
    const query = new URLSearchParams({ start, end }).toString();
    return this.http.get<PaginatedResultType<RoomInventoryCalendar>>(
      `${this.resource_path}/${resourceId}/inventory-calendar?${query}`
    );
  }

  public async replaceInventoryCalendar(
    resourceId: string,
    start: string,
    end: string,
    entries: ReplaceRoomInventoryCalendar
  ): Promise<RoomInventoryCalendar[]> {
    const parsed = ReplaceRoomInventoryCalendarSchema.parse(entries);
    return this.http.put<ReplaceRoomInventoryCalendar, RoomInventoryCalendar[]>(
      `${this.resource_path}/${resourceId}/inventory-calendar?${new URLSearchParams({ start, end }).toString()}`,
      parsed,
      ReplaceRoomInventoryCalendarSchema
    );
  }
}
