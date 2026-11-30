/**
 * @fileoverview HTTP client for making requests to the WIIL Platform API.
 * @module client/HttpClient
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';
import { ZodType } from 'zod';
import {
  WiilAPIError,
  WiilNetworkError,
  WiilValidationError,
} from '../errors/WiilError';
import { WiilClientConfig, APIResponse, APIErrorResponse } from './types';

/**
 * HTTP client for communicating with the WIIL Platform API.
 *
 * @remarks
 * This class handles all HTTP communication with the WIIL Platform API,
 * including authentication, request/response validation, and error handling.
 * It is used internally by resource classes and should not be instantiated directly.
 *
 * @internal
 */
export class HttpClient {
  private readonly client: AxiosInstance;
  private readonly apiKey: string;

  /**
   * Creates a new HttpClient instance.
   *
   * @param config - Client configuration
   *
   * @internal
   */
  constructor(config: Required<WiilClientConfig>) {
    this.apiKey = config.apiKey;

    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        'X-Wiil-Api-Key': this.apiKey,
      },
    });

    this.setupInterceptors();
  }

  /**
   * Sets up axios request and response interceptors.
   *
   * @remarks
   * - Request interceptor: Ensures API key header is present
   * - Response interceptor: Transforms API responses and handles errors
   *
   * @private
   */
  private setupInterceptors(): void {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Ensure API key is always present
        config.headers['X-Wiil-Api-Key'] = this.apiKey;
        return config;
      },
      (error) => {
        return Promise.reject(this.handleError(error));
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        // Check if the response has success: false even with 2xx status code
        if (response.data && !response.data.success) {
          // Create an error from the successful HTTP response with unsuccessful API result
          const errorData = response.data as APIErrorResponse;
          const error = new WiilAPIError(
            errorData.message || 'Request failed',
            errorData.status || response.status,
            errorData.code || 'API_ERROR',
            errorData.meta
          );
          return Promise.reject(error);
        }
        return response;
      },
      (error) => {
        return Promise.reject(this.handleError(error));
      }
    );
  }

  /**
   * Validates a request payload and returns the body to send.
   *
   * With a schema, the parsed payload is sent: fields the schema does not define are dropped,
   * defaults and normalization (such as phone formatting) are applied, so the API receives what
   * was validated rather than the caller's raw object.
   *
   * @param data - Request payload
   * @param schema - Zod schema for validating the request payload
   * @returns The parsed payload, or the payload unchanged when no schema is given
   *
   * @throws {@link WiilValidationError} - When request validation fails
   *
   * @private
   */
  private validatedBody<TRequest>(data: TRequest, schema?: ZodType<TRequest>): TRequest {
    if (!schema) return data;
    const validation = schema.safeParse(data);
    if (!validation.success) {
      throw new WiilValidationError('Request validation failed', validation.error.issues);
    }
    return validation.data;
  }

  /**
   * Handles errors from axios requests.
   *
   * @param error - Error from axios
   * @returns Transformed WiilError
   *
   * @private
   */
  private handleError(error: unknown): Error {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<APIErrorResponse>;

      // Network errors (no response received)
      if (!axiosError.response) {
        if (axiosError.code === 'ECONNABORTED') {
          return new WiilNetworkError('Request timeout', {
            originalError: axiosError.message,
          });
        }

        return new WiilNetworkError(
          axiosError.message || 'Network error occurred',
          {
            code: axiosError.code,
            originalError: axiosError.message,
          }
        );
      }

      // API errors (response received with error status)
      const { status, data } = axiosError.response;

      if (data && !data.success) {
        return new WiilAPIError(
          data.message || 'Request failed',
          data.status || status,
          data.code || 'API_ERROR',
          data.meta
        );
      }

      // Fallback for non-standard error responses
      return new WiilAPIError(
        `Request failed with status ${status}`,
        status,
        'UNKNOWN_ERROR',
        data
      );
    }

    // Non-axios errors
    if (error instanceof Error) {
      return error;
    }

    return new WiilAPIError('An unknown error occurred', undefined, 'UNKNOWN_ERROR', error);
  }

  /**
   * Makes a GET request to the API.
   *
   * @typeParam T - Expected response data type
   * @param path - API endpoint path
   * @param config - Optional axios request configuration
   * @returns Promise resolving to the response data
   *
   * @throws {@link WiilAPIError} - When the API returns an error response
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @internal
   */
  public async get<T>(
    path: string,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.get<APIResponse<T>>(path, config);

    // Check if the response was successful
    if (!response.data.success) {
      // This should have been caught by the interceptor, but handle it just in case
      throw new WiilAPIError(
        'Request failed',
        response.status,
        'REQUEST_FAILED',
        response.data
      );
    }

    return response.data.data;
  }

  /**
   * Makes a POST request to the API with request validation.
   *
   * @typeParam TRequest - Request payload type
   * @typeParam TResponse - Expected response data type
   * @param path - API endpoint path
   * @param data - Request payload
   * @param schema - Zod schema for validating the request payload
   * @param config - Optional axios request configuration
   * @returns Promise resolving to the response data
   *
   * @throws {@link WiilValidationError} - When request validation fails
   * @throws {@link WiilAPIError} - When the API returns an error response
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @internal
   */
  public async post<TRequest, TResponse>(
    path: string,
    data: TRequest,
    schema?: ZodType<TRequest>,
    config?: AxiosRequestConfig
  ): Promise<TResponse> {
    const body = this.validatedBody(data, schema);

    const response = await this.client.post<APIResponse<TResponse>>(
      path,
      body,
      {
        ...config,
        headers: {
          'Content-Type': 'application/json',
          ...config?.headers,
        },
      }
    );

    // Check if the response was successful
    if (!response.data.success) {
      // This should have been caught by the interceptor, but handle it just in case
      throw new WiilAPIError(
        'Request failed',
        response.status,
        'REQUEST_FAILED',
        response.data
      );
    }

    return response.data.data;
  }

  /**
   * Makes a PUT request to the API with request validation.
   *
   * @typeParam TRequest - Request payload type
   * @typeParam TResponse - Expected response data type
   * @param path - API endpoint path
   * @param data - Request payload
   * @param schema - Zod schema for validating the request payload
   * @param config - Optional axios request configuration
   * @returns Promise resolving to the response data
   *
   * @throws {@link WiilValidationError} - When request validation fails
   * @throws {@link WiilAPIError} - When the API returns an error response
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @internal
   */
  public async put<TRequest, TResponse>(
    path: string,
    data: TRequest,
    schema?: ZodType<TRequest>,
    config?: AxiosRequestConfig
  ): Promise<TResponse> {
    const body = this.validatedBody(data, schema);

    const response = await this.client.put<APIResponse<TResponse>>(
      path,
      body,
      {
        ...config,
        headers: {
          'Content-Type': 'application/json',
          ...config?.headers,
        },
      }
    );

    // Check if the response was successful
    if (!response.data.success) {
      // This should have been caught by the interceptor, but handle it just in case
      throw new WiilAPIError(
        'Request failed',
        response.status,
        'REQUEST_FAILED',
        response.data
      );
    }

    return response.data.data;
  }

  /**
   * Makes a PATCH request to the API.
   *
   * @param path - API endpoint path
   * @param data - Request payload
   * @param schema - Zod schema for validating the request payload
   * @param config - Optional axios request configuration
   * @returns Promise resolving to the response data
   *
   * @throws {@link WiilValidationError} - When request validation fails
   * @throws {@link WiilAPIError} - When the API returns an error response
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @internal
   */
  public async patch<TRequest, TResponse>(
    path: string,
    data: TRequest,
    schema?: ZodType<TRequest>,
    config?: AxiosRequestConfig
  ): Promise<TResponse> {
    const body = this.validatedBody(data, schema);

    const response = await this.client.patch<APIResponse<TResponse>>(
      path,
      body,
      {
        ...config,
        headers: {
          'Content-Type': 'application/json',
          ...config?.headers,
        },
      }
    );

    // Check if the response was successful
    if (!response.data.success) {
      // This should have been caught by the interceptor, but handle it just in case
      throw new WiilAPIError(
        'Request failed',
        response.status,
        'REQUEST_FAILED',
        response.data
      );
    }

    return response.data.data;
  }

  /**
   * Makes a DELETE request to the API.
   *
   * @param path - API endpoint path
   * @param config - Optional axios request configuration
   * @returns Promise resolving to the response data or void
   *
   * @throws {@link WiilAPIError} - When the API returns an error response
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @internal
   */
  public async delete<TResponse = void>(
    path: string,
    config?: AxiosRequestConfig
  ): Promise<TResponse> {
    const response = await this.client.delete<APIResponse<TResponse>>(path, config);

    // Check if the response was successful
    if (!response.data.success) {
      // This should have been caught by the interceptor, but handle it just in case
      throw new WiilAPIError(
        'Request failed',
        response.status,
        'REQUEST_FAILED',
        response.data
      );
    }

    return response.data.data;
  }
}
