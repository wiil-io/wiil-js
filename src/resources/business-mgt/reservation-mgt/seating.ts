import {
  FloorView,
  JoinWaitlistRequest,
  JoinWaitlistRequestSchema,
  RestoreTableResult,
  SeatPartyRequest,
  SeatPartyRequestSchema,
  SeatPartyResult,
  TableOutOfServiceRequest,
  TableOutOfServiceRequestSchema,
  TableReservation,
  TableStatus,
} from 'wiil-core-js';
import { HttpClient } from '../../../client/HttpClient';

export class SeatingResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/seating';
  private readonly table_reservations_path = '/table-reservations';

  constructor(http: HttpClient) {
    this.http = http;
  }

  public async seat(request: SeatPartyRequest): Promise<SeatPartyResult> {
    const parsed = SeatPartyRequestSchema.parse(request);
    return this.http.post<SeatPartyRequest, SeatPartyResult>(
      `${this.resource_path}/seat`,
      parsed,
      SeatPartyRequestSchema
    );
  }

  public async arrive(reservationId: string): Promise<TableReservation> {
    return this.http.post<{}, TableReservation>(
      `${this.table_reservations_path}/${reservationId}/arrive`,
      {}
    );
  }

  public async noShow(reservationId: string): Promise<TableReservation> {
    return this.http.post<{}, TableReservation>(
      `${this.table_reservations_path}/${reservationId}/no-show`,
      {}
    );
  }

  public async joinWaitlist(
    request: JoinWaitlistRequest
  ): Promise<TableReservation> {
    const parsed = JoinWaitlistRequestSchema.parse(request);
    return this.http.post<JoinWaitlistRequest, TableReservation>(
      `${this.resource_path}/waitlist`,
      parsed,
      JoinWaitlistRequestSchema
    );
  }

  public async clearWaitlisted(
    reservationId: string
  ): Promise<TableReservation> {
    return this.http.delete<TableReservation>(
      `${this.resource_path}/waitlist/${reservationId}`
    );
  }

  public async setOutOfService(
    tablePlacementId: string,
    request: TableOutOfServiceRequest = {}
  ): Promise<TableStatus> {
    const parsed = TableOutOfServiceRequestSchema.parse(request);
    return this.http.post<TableOutOfServiceRequest, TableStatus>(
      `${this.resource_path}/tables/${tablePlacementId}/out-of-service`,
      parsed,
      TableOutOfServiceRequestSchema
    );
  }

  public async restore(tablePlacementId: string): Promise<RestoreTableResult> {
    return this.http.post<{}, RestoreTableResult>(
      `${this.resource_path}/tables/${tablePlacementId}/restore`,
      {}
    );
  }

  public async getFloor(
    locationId: string,
    floorPlanId?: string
  ): Promise<FloorView> {
    const query = new URLSearchParams({ locationId });
    if (floorPlanId) {
      query.append('floorPlanId', floorPlanId);
    }
    return this.http.get<FloorView>(
      `${this.resource_path}/floor?${query.toString()}`
    );
  }
}
