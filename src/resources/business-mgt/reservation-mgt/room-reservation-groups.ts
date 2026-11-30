import {
  CreateRoomReservationGroup,
  CreateRoomReservationGroupSchema,
  ReplaceRoomReservationGroupMembers,
  ReplaceRoomReservationGroupMembersSchema,
  RoomReservationGroup,
  RoomReservationGroupMember,
  UpdateRoomReservationGroup,
  UpdateRoomReservationGroupSchema,
} from 'wiil-core-js';
import { HttpClient } from '../../../client/HttpClient';

export class RoomReservationGroupsResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/room-reservation-groups';

  constructor(http: HttpClient) {
    this.http = http;
  }

  public async create(data: CreateRoomReservationGroup): Promise<RoomReservationGroup> {
    return this.http.post<CreateRoomReservationGroup, RoomReservationGroup>(
      this.resource_path,
      data,
      CreateRoomReservationGroupSchema
    );
  }

  public async get(id: string): Promise<RoomReservationGroup> {
    return this.http.get<RoomReservationGroup>(`${this.resource_path}/${id}`);
  }

  public async update(data: UpdateRoomReservationGroup): Promise<RoomReservationGroup> {
    return this.http.patch<UpdateRoomReservationGroup, RoomReservationGroup>(
      `${this.resource_path}/${data.id}`,
      data,
      UpdateRoomReservationGroupSchema
    );
  }

  public async getMembers(id: string): Promise<RoomReservationGroupMember[]> {
    return this.http.get<RoomReservationGroupMember[]>(
      `${this.resource_path}/${id}/members`
    );
  }

  public async replaceMembers(
    id: string,
    reservationIds: ReplaceRoomReservationGroupMembers
  ): Promise<RoomReservationGroupMember[]> {
    const parsed = ReplaceRoomReservationGroupMembersSchema.parse(reservationIds);
    return this.http.put<string[], RoomReservationGroupMember[]>(
      `${this.resource_path}/${id}/members`,
      parsed
    );
  }
}
