/**
 * @fileoverview Resource Instances resource for managing physical reservation units.
 * @module resources/resource-instances
 */

import {
  ResourceInstance,
  CreateResourceInstance,
  CreateResourceInstanceSchema,
  UpdateResourceInstance,
  UpdateResourceInstanceSchema,
  ResourceInstanceStatus,
  PaginatedResultType,
  PaginationRequest,
} from 'wiil-core-js';
import { HttpClient } from '../../../../client/HttpClient';

/**
 * Resource class for managing resource instances in the WIIL Platform.
 *
 * @remarks
 * Provides methods for creating, retrieving, updating, deleting, and listing
 * resource instances. Resource instances represent physical reservable units
 * such as specific tables, rooms, or rental equipment with operational status
 * tracking and availability management.
 * All methods require proper authentication via API key.
 */
export class ResourceInstancesResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/resource-instances';

  /**
   * Creates a new ResourceInstancesResource instance.
   *
   * @param http - HTTP client for API communication
   *
   * @internal
   */
  constructor(http: HttpClient) {
    this.http = http;
  }

  /**
   * Creates a new resource instance.
   *
   * @param data - Resource instance data
   * @returns Promise resolving to the created instance
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async create(data: CreateResourceInstance): Promise<ResourceInstance> {
    return this.http.post<CreateResourceInstance, ResourceInstance>(
      this.resource_path,
      data,
      CreateResourceInstanceSchema
    );
  }

  /**
   * Retrieves a resource instance by ID.
   *
   * @param id - Resource instance ID
   * @returns Promise resolving to the instance
   *
   * @throws {@link WiilAPIError} - When the instance is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async get(id: string): Promise<ResourceInstance> {
    return this.http.get<ResourceInstance>(`${this.resource_path}/${id}`);
  }

  /**
   * Retrieves resource instances by parent resource ID.
   *
   * @param resourceId - Parent resource ID
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of instances
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async getByResource(
    resourceId: string,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ResourceInstance>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-resource/${resourceId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ResourceInstance>>(path);
  }

  /**
   * Retrieves resource instances by operational status.
   *
   * @param status - Operational status filter
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of instances
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async getByStatus(
    status: ResourceInstanceStatus,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ResourceInstance>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-status/${status}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ResourceInstance>>(path);
  }

  /**
   * Retrieves available instances of a reservation resource.
   *
   * @param resourceId - Parent reservation resource ID
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of available instances
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async getAvailable(
    resourceId: string,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ResourceInstance>> {
    const queryParams = new URLSearchParams();
    queryParams.append('resourceId', resourceId);

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/available?${queryParams.toString()}`;

    return this.http.get<PaginatedResultType<ResourceInstance>>(path);
  }

  /**
   * Updates an existing resource instance.
   *
   * @param id - Resource instance ID
   * @param data - Instance update data
   * @returns Promise resolving to the updated instance
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the instance is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async update(id: string, data: UpdateResourceInstance): Promise<ResourceInstance> {
    return this.http.patch<UpdateResourceInstance, ResourceInstance>(
      `${this.resource_path}/${id}`,
      data,
      UpdateResourceInstanceSchema
    );
  }

  /**
   * Updates the operational status of a resource instance.
   *
   * @remarks
   * Sends a partial update carrying only the status. A resource instance whose
   * status is not `available` must have `isAvailable` set to false; use
   * {@link ResourceInstancesResource.update} to change both together.
   *
   * @param id - Resource instance ID
   * @param status - New operational status
   * @returns Promise resolving to the updated instance
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the instance is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async updateStatus(id: string, status: ResourceInstanceStatus): Promise<ResourceInstance> {
    return this.update(id, { id, status });
  }

  /**
   * Deletes a resource instance.
   *
   * @param id - Resource instance ID
   * @returns Promise resolving to boolean indicating deletion success
   *
   * @throws {@link WiilAPIError} - When the instance is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async delete(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/${id}`);
  }

  /**
   * Lists resource instances with optional pagination.
   *
   * @param params - Pagination parameters
   * @returns Promise resolving to paginated list of instances
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async list(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ResourceInstance>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ResourceInstance>>(path);
  }
}
