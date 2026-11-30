import {
  CreateRoomRatePlan,
  CreateRoomRatePlanSchema,
  ReplaceRoomRateCalendar,
  PaginatedResultType,
  PaginationRequest,
  RoomRateCalendar,
  RoomRatePlan,
  RoomRatePlanResourceBinding,
  RoomRatePlanResourceBindingInput,
  ReplaceRoomRatePlanResourcesSchema,
  ReplaceRoomRateCalendarSchema,
  UpdateRoomRatePlan,
  UpdateRoomRatePlanSchema,
} from 'wiil-core-js';
import { HttpClient } from '../../../client/HttpClient';

export class RoomRatePlansResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/room-rate-plans';

  constructor(http: HttpClient) {
    this.http = http;
  }

  public async create(data: CreateRoomRatePlan): Promise<RoomRatePlan> {
    return this.http.post<CreateRoomRatePlan, RoomRatePlan>(
      this.resource_path,
      data,
      CreateRoomRatePlanSchema
    );
  }

  public async get(id: string): Promise<RoomRatePlan> {
    return this.http.get<RoomRatePlan>(`${this.resource_path}/${id}`);
  }

  public async list(
    params?: Partial<PaginationRequest>,
    locationId?: string
  ): Promise<PaginatedResultType<RoomRatePlan>> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());
    if (locationId) queryParams.append('locationId', locationId);
    const query = queryParams.toString();
    return this.http.get<PaginatedResultType<RoomRatePlan>>(
      `${this.resource_path}${query ? `?${query}` : ''}`
    );
  }

  public async update(data: UpdateRoomRatePlan): Promise<RoomRatePlan> {
    return this.http.patch<UpdateRoomRatePlan, RoomRatePlan>(
      `${this.resource_path}/${data.id}`,
      data,
      UpdateRoomRatePlanSchema
    );
  }

  public async delete(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/${id}`);
  }

  public async getResources(id: string): Promise<RoomRatePlanResourceBinding[]> {
    return this.http.get<RoomRatePlanResourceBinding[]>(
      `${this.resource_path}/${id}/resources`
    );
  }

  public async replaceResources(
    id: string,
    resources: RoomRatePlanResourceBindingInput[]
  ): Promise<RoomRatePlanResourceBinding[]> {
    const parsed = ReplaceRoomRatePlanResourcesSchema.parse(resources);
    return this.http.put<RoomRatePlanResourceBindingInput[], RoomRatePlanResourceBinding[]>(
      `${this.resource_path}/${id}/resources`,
      parsed,
      ReplaceRoomRatePlanResourcesSchema
    );
  }

  public async getCalendar(
    id: string,
    start: string,
    end: string
  ): Promise<PaginatedResultType<RoomRateCalendar>> {
    const query = new URLSearchParams({ start, end }).toString();
    return this.http.get<PaginatedResultType<RoomRateCalendar>>(
      `${this.resource_path}/${id}/calendar?${query}`
    );
  }

  public async replaceCalendar(
    id: string,
    start: string,
    end: string,
    entries: ReplaceRoomRateCalendar
  ): Promise<RoomRateCalendar[]> {
    const parsed = ReplaceRoomRateCalendarSchema.parse(entries);
    return this.http.put<ReplaceRoomRateCalendar, RoomRateCalendar[]>(
      `${this.resource_path}/${id}/calendar?${new URLSearchParams({ start, end }).toString()}`,
      parsed,
      ReplaceRoomRateCalendarSchema
    );
  }
}
