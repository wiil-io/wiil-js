/**
 * @fileoverview Service Appointments resource for managing service appointments.
 * @module resources/service-appointments
 */

import {
  ServiceAppointment,
  CreateServiceAppointment,
  CreateServiceAppointmentSchema,
  UpdateServiceAppointment,
  UpdateServiceAppointmentSchema,
  AppointmentStatus,
  ServiceSlotQueryRequest,
  ServiceSlotQueryResponse,
  PaginatedResultType,
  PaginationRequest,
} from 'wiil-core-js';
import { HttpClient } from '../../../client/HttpClient';

/**
 * Resource class for managing service appointments in the WIIL Platform.
 *
 * @remarks
 * Provides methods for creating, retrieving, updating, canceling, and listing
 * service appointments. Service appointments represent scheduled sessions for
 * business services with customers. Supports filtering by customer and service.
 * All methods require proper authentication via API key.
 */
export class ServiceAppointmentsResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/service-appointments';

  /**
   * Creates a new ServiceAppointmentsResource instance.
   *
   * @param http - HTTP client for API communication
   *
   * @internal
   */
  constructor(http: HttpClient) {
    this.http = http;
  }

  /**
   * Creates a new service appointment.
   *
   * @param data - Service appointment data
   * @returns Promise resolving to the created service appointment
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @remarks
   * Set `paymentLinkRequested` to send the customer a payment link when the
   * appointment is created; it can only be set on create.
   */
  public async create(data: CreateServiceAppointment): Promise<ServiceAppointment> {
    return this.http.post<CreateServiceAppointment, ServiceAppointment>(
      this.resource_path,
      data,
      CreateServiceAppointmentSchema
    );
  }

  /**
   * Retrieves a service appointment by ID.
   *
   * @param id - Service appointment ID
   * @returns Promise resolving to the service appointment
   *
   * @throws {@link WiilAPIError} - When the appointment is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async get(id: string): Promise<ServiceAppointment> {
    return this.http.get<ServiceAppointment>(`${this.resource_path}/${id}`);
  }

  /**
   * Retrieves service appointments by customer.
   *
   * @param customerId - Customer ID
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of service appointments
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async getByCustomer(
    customerId: string,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ServiceAppointment>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-customer/${customerId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ServiceAppointment>>(path);
  }

  /**
   * Retrieves service appointments by service.
   *
   * @param serviceId - Service ID
   * @param params - Optional pagination parameters
   * @returns Promise resolving to paginated list of service appointments
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async getByService(
    serviceId: string,
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ServiceAppointment>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/by-service/${serviceId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ServiceAppointment>>(path);
  }

  /**
   * Updates an existing service appointment.
   *
   * @param data - Service appointment update data (must include id)
   * @returns Promise resolving to the updated service appointment
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the appointment is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @remarks
   * `paymentLinkRequested` is create-only and is not accepted on update.
   */
  public async update(data: UpdateServiceAppointment): Promise<ServiceAppointment> {
    return this.http.patch<UpdateServiceAppointment, ServiceAppointment>(
      this.resource_path,
      data,
      UpdateServiceAppointmentSchema
    );
  }

  /**
   * Updates appointment status.
   *
   * @param id - Appointment ID
   * @param status - New appointment status
   * @returns Promise resolving to the updated appointment
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the appointment is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async updateStatus(id: string, status: AppointmentStatus): Promise<ServiceAppointment> {
    return this.http.patch<{ status: AppointmentStatus }, ServiceAppointment>(
      `${this.resource_path}/${id}/status`,
      { status }
    );
  }

  /**
   * Cancels a service appointment.
   *
   * @param id - Appointment ID
   * @param data - Cancellation data with a required, non-empty reason
   * @returns Promise resolving to the cancelled appointment
   *
   * @throws {@link WiilAPIError} - When the appointment is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async cancel(id: string, data: { cancelReason: string }): Promise<ServiceAppointment> {
    return this.http.post<{ cancelReason: string }, ServiceAppointment>(
      `${this.resource_path}/${id}/cancel`,
      data
    );
  }

  /**
   * Reschedules a service appointment.
   *
   * @param id - Appointment ID
   * @param data - New start time and optional end time as Unix timestamps
   * @returns Promise resolving to the rescheduled appointment
   *
   * @throws {@link WiilAPIError} - When the appointment is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async reschedule(
    id: string,
    data: { startTime: number; endTime?: number }
  ): Promise<ServiceAppointment> {
    return this.http.post<{ startTime: number; endTime?: number }, ServiceAppointment>(
      `${this.resource_path}/${id}/reschedule`,
      data
    );
  }

  /**
   * Deletes a service appointment.
   *
   * @param id - Appointment ID
   * @returns Promise resolving to boolean indicating deletion success
   *
   * @throws {@link WiilAPIError} - When the appointment is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async delete(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/${id}`);
  }

  /**
   * Lists service appointments with optional pagination.
   *
   * @param params - Pagination parameters
   * @returns Promise resolving to paginated list of service appointments
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   */
  public async list(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ServiceAppointment>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ServiceAppointment>>(path);
  }

  /**
   * Retrieves available appointment slots for a service.
   *
   * @param request - Slot query request parameters
   * @returns Promise resolving to available appointment slots
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @remarks
   * The API accepts `serviceId`, `localDate`, `providerId`, `locationId` and
   * `maxResults`. `providerId` and `locationId` are optional and are only sent
   * when set. Slot times in the response are UTC seconds.
   *
   * @example
   * ```typescript
   * const slots = await client.serviceAppointments.getAvailableSlots({
   *   serviceId: 'svc_456',
   *   localDate: '2024-03-15',
   *   providerId: 'person_789',
   *   maxResults: 10
   * });
   *
   * console.log(`Found ${slots.slots.length} available slots`);
   * slots.slots.forEach(slot => {
   *   console.log(`${slot.startTimeOfDay} - Provider: ${slot.providerId}`);
   * });
   * ```
   */
  public async getAvailableSlots(
    request: ServiceSlotQueryRequest
  ): Promise<ServiceSlotQueryResponse> {
    const queryParams = new URLSearchParams();
    queryParams.append('serviceId', request.serviceId);
    queryParams.append('localDate', request.localDate);
    if (request.providerId) queryParams.append('providerId', request.providerId);
    if (request.locationId) queryParams.append('locationId', request.locationId);
    if (request.maxResults) queryParams.append('maxResults', request.maxResults.toString());

    return this.http.get<ServiceSlotQueryResponse>(
      `${this.resource_path}/available-slots?${queryParams.toString()}`
    );
  }
}
