import {
  PaginatedResultType,
  PaginationRequest,
  RoomReservationOccupant,
} from 'wiil-core-js';
import { HttpClient } from '../../../client/HttpClient';

export class RoomReservationOccupantsResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/room-reservation-occupants';

  constructor(http: HttpClient) {
    this.http = http;
  }

  public async getByCustomer(
    customerId: string,
    params?: Partial<PaginationRequest> & { includeDeleted?: boolean }
  ): Promise<PaginatedResultType<RoomReservationOccupant>> {
    const queryParams = new URLSearchParams();
    if (params?.page !== undefined) {
      queryParams.append('page', params.page.toString());
    }
    if (params?.pageSize !== undefined) {
      queryParams.append('pageSize', params.pageSize.toString());
    }
    if (params?.includeDeleted !== undefined) {
      queryParams.append('includeDeleted', params.includeDeleted.toString());
    }

    const query = queryParams.toString();
    const path = `${this.resource_path}/by-customer/${customerId}${query ? `?${query}` : ''}`;
    return this.http.get<PaginatedResultType<RoomReservationOccupant>>(path);
  }
}
