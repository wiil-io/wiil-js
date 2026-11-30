/**
 * @fileoverview Provisioning Configurations resource for reading provisioning chain configurations.
 * @module resources/service-mgt/provisioning-configs
 */

import {
  ProvisioningConfigChain,
  PaginatedResultType,
  PaginationRequest,
} from 'wiil-core-js';
import { HttpClient } from '../../client/HttpClient';

/**
 * Resource class for reading provisioning configuration chains in the WIIL Platform.
 *
 * @remarks
 * A provisioning chain pairs a speech-to-text model, an agent configuration,
 * and a text-to-speech model (STT → Agent → TTS) into the voice pipeline used
 * by chained deployments. Provisioning chains are read-only through the public
 * API: this resource provides methods for retrieving and listing them. All
 * methods require proper authentication via API key.
 *
 * @example
 * ```typescript
 * const client = new WiilClient({ apiKey: 'your-api-key' });
 *
 * // Get provisioning chain by ID
 * const chain = await client.provisioningConfigs.get('chain_123');
 *
 * // Get provisioning chain by chain name
 * const namedChain = await client.provisioningConfigs.getByChainName('support-voice-chain');
 *
 * // List provisioning chains
 * const chains = await client.provisioningConfigs.list();
 * ```
 */
export class ProvisioningConfigurationsResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/provisioning-configurations';

  /**
   * Creates a new ProvisioningConfigurationsResource instance.
   *
   * @param http - HTTP client for API communication
   *
   * @internal
   */
  constructor(http: HttpClient) {
    this.http = http;
  }

  /**
   * Retrieves a provisioning configuration chain by ID.
   *
   * @param id - Provisioning configuration chain ID
   * @returns Promise resolving to the provisioning configuration chain
   *
   * @throws {@link WiilAPIError} - When the configuration is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const chain = await client.provisioningConfigs.get('chain_123');
   * console.log('Chain:', chain.chainName);
   * console.log('STT model:', chain.sttConfig.modelId);
   * console.log('Agent:', chain.agentConfigurationId);
   * console.log('TTS voice:', chain.ttsConfig.voiceId);
   * ```
   */
  public async get(id: string): Promise<ProvisioningConfigChain> {
    return this.http.get<ProvisioningConfigChain>(`${this.resource_path}/${id}`);
  }

  /**
   * Retrieves a provisioning configuration chain by chain name.
   *
   * @param chainName - Chain name
   * @returns Promise resolving to the provisioning configuration chain
   *
   * @throws {@link WiilAPIError} - When the configuration is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const chain = await client.provisioningConfigs.getByChainName('support-voice-chain');
   * console.log('Chain ID:', chain.id);
   * ```
   */
  public async getByChainName(chainName: string): Promise<ProvisioningConfigChain> {
    return this.http.get<ProvisioningConfigChain>(
      `${this.resource_path}/by-chain-name/${encodeURIComponent(chainName)}`
    );
  }

  /**
   * Lists provisioning configuration chains with optional pagination.
   *
   * @param params - Pagination parameters
   * @returns Promise resolving to paginated list of provisioning configuration chains
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const result = await client.provisioningConfigs.list({ page: 1, pageSize: 20 });
   * console.log(`Found ${result.meta.totalCount} provisioning chains`);
   * result.data.forEach(chain => {
   *   console.log(`- ${chain.chainName} (${chain.id})`);
   * });
   * ```
   */
  public async list(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<ProvisioningConfigChain>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}/provisioning${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<ProvisioningConfigChain>>(path);
  }
}
