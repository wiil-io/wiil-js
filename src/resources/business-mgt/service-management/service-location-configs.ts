/**
 * @fileoverview Service Location Configurations resource.
 * @module resources/service-location-configs
 */

import {
  CreateServiceLocationConfig,
  CreateServiceLocationConfigSchema,
  PaginatedResultType,
  PaginationRequest,
  ServiceLocationConfig,
  UpdateServiceLocationConfig,
  UpdateServiceLocationConfigSchema,
} from 'wiil-core-js';
import { HttpClient } from '../../../client/HttpClient';

export type CreateServiceLocationConfigInput = Omit<CreateServiceLocationConfig, 'serviceId'>;

export class ServiceLocationConfigsResource {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  public async list(
    serviceId: string,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ServiceLocationConfig>> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
    const query = queryParams.toString();
    const path = `/business-services/${serviceId}/location-configs${query ? `?${query}` : ''}`;
    return this.http.get<PaginatedResultType<ServiceLocationConfig>>(path);
  }

  public async get(serviceId: string, id: string): Promise<ServiceLocationConfig> {
    return this.http.get<ServiceLocationConfig>(
      `/business-services/${serviceId}/location-configs/${id}`
    );
  }

  public async create(
    serviceId: string,
    data: CreateServiceLocationConfigInput
  ): Promise<ServiceLocationConfig> {
    const payload = CreateServiceLocationConfigSchema.parse({
      ...data,
      serviceId,
    });
    return this.http.post<CreateServiceLocationConfig, ServiceLocationConfig>(
      `/business-services/${serviceId}/location-configs`,
      payload,
      CreateServiceLocationConfigSchema
    );
  }

  public async update(
    serviceId: string,
    data: UpdateServiceLocationConfig
  ): Promise<ServiceLocationConfig> {
    const { id, ...body } = data;
    const payload = UpdateServiceLocationConfigSchema.parse({
      ...body,
      id,
    });
    return this.http.patch<UpdateServiceLocationConfig, ServiceLocationConfig>(
      `/business-services/${serviceId}/location-configs/${id}`,
      payload,
      UpdateServiceLocationConfigSchema
    );
  }

  public async delete(serviceId: string, id: string): Promise<boolean> {
    return this.http.delete<boolean>(
      `/business-services/${serviceId}/location-configs/${id}`
    );
  }
}
