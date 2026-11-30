/**
 * @fileoverview Agent Configurations resource for managing agent configuration entities.
 * @module resources/service-mgt/agent-configs
 */

import {
  AgentConfiguration,
  AgentGraph,
  CreateAgentConfiguration,
  CreateAgentConfigurationSchema,
  UpdateAgentConfiguration,
  UpdateAgentConfigurationSchema,
  PaginatedResultType,
  PaginationRequest,
} from 'wiil-core-js';
import { HttpClient } from '../../client/HttpClient';

/**
 * Resource class for managing agent configurations in the WIIL Platform.
 *
 * @remarks
 * Provides methods for creating, retrieving, updating, deleting, and listing
 * agent configurations. Agent configurations define the behavior and settings
 * for AI agents in the system. All methods require proper authentication via
 * API key.
 *
 * @example
 * ```typescript
 * const client = new WiilClient({ apiKey: 'your-api-key' });
 *
 * // Create a new agent configuration
 * const agentConfig = await client.agentConfigs.create({
 *   name: 'Sarah',
 *   modelId: 'model_123',
 *   instructionConfigurationId: 'instr_123',
 *   defaultFunctionState: LLMType.MULTI_MODE,
 *   usesWiilSupportModel: true,
 *   isDefault: false,
 *   useCustomModel: false,
 *   assistantType: AssistantType.GENERAL
 * });
 *
 * // Get an agent configuration by ID
 * const agent = await client.agentConfigs.get('agent_123');
 *
 * // Update an agent configuration
 * const updated = await client.agentConfigs.update({
 *   id: 'agent_123',
 *   name: 'Alex'
 * });
 *
 * // List all agent configurations
 * const agents = await client.agentConfigs.list({
 *   page: 1,
 *   pageSize: 20
 * });
 *
 * // Delete an agent configuration
 * await client.agentConfigs.delete('agent_123');
 * ```
 */
export class AgentConfigurationsResource {
  private readonly http: HttpClient;
  private readonly resource_path = '/agent-configurations';

  /**
   * Creates a new AgentConfigurationsResource instance.
   *
   * @param http - HTTP client for API communication
   *
   * @internal
   */
  constructor(http: HttpClient) {
    this.http = http;
  }

  /**
   * Creates a new agent configuration.
   *
   * @param data - Agent configuration data
   * @returns Promise resolving to the created agent configuration
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const agentConfig = await client.agentConfigs.create({
   *   name: 'James',
   *   modelId: 'model_123',
   *   instructionConfigurationId: 'instr_sales',
   *   defaultFunctionState: LLMType.TEXT_PROCESSING,
   *   usesWiilSupportModel: true,
   *   isDefault: false,
   *   useCustomModel: false,
   *   assistantType: AssistantType.WEB
   * });
   * console.log('Created agent:', agentConfig.id);
   * ```
   */
  public async create(data: CreateAgentConfiguration): Promise<AgentConfiguration> {
    return this.http.post<CreateAgentConfiguration, AgentConfiguration>(
      this.resource_path,
      data,
      CreateAgentConfigurationSchema
    );
  }

  /**
   * Retrieves an agent configuration by ID.
   *
   * @param id - Agent configuration ID
   * @returns Promise resolving to the agent configuration
   *
   * @throws {@link WiilAPIError} - When the agent configuration is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * const agentConfig = await client.agentConfigs.get('agent_123');
   * console.log('Agent:', agentConfig.name);
   * console.log('Model:', agentConfig.modelId);
   * ```
   */
  public async get(id: string): Promise<AgentConfiguration> {
    return this.http.get<AgentConfiguration>(`${this.resource_path}/${id}`);
  }

  /**
   * Retrieves the full agent graph for an agent configuration.
   *
   * @param id - Agent configuration ID
   * @returns Promise resolving to the full agent graph with all related entities
   *
   * @remarks
   * Returns a fully hydrated view of the agent including its instruction
   * configuration, knowledge sources, and deployment channels.
   *
   * @example
   * ```typescript
   * const graph = await client.agentConfigs.getGraph('agent_123');
   * console.log('Agent:', graph.agent.name);
   * console.log('Instruction:', graph.instruction?.instructionName);
   * console.log('Knowledge sources:', graph.knowledgeSources.length);
   * console.log('Deployments:', graph.deployments.length);
   * ```
   */
  public async getGraph(id: string): Promise<AgentGraph> {
    return this.http.get<AgentGraph>(`${this.resource_path}/${id}/graph`);
  }

  /**
   * Updates an existing agent configuration.
   *
   * @param data - Agent configuration update data (must include id)
   * @returns Promise resolving to the updated agent configuration
   *
   * @throws {@link WiilValidationError} - When input validation fails
   * @throws {@link WiilAPIError} - When the agent configuration is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @remarks
   * The assistant type is set at creation and cannot be changed by an update.
   *
   * @example
   * ```typescript
   * const updated = await client.agentConfigs.update({
   *   id: 'agent_123',
   *   name: 'Alex',
   *   supportLanguages: ['en-US', 'es-US']
   * });
   * console.log('Updated agent:', updated.name);
   * ```
   */
  public async update(data: UpdateAgentConfiguration): Promise<AgentConfiguration> {
    return this.http.patch<UpdateAgentConfiguration, AgentConfiguration>(
      this.resource_path,
      data,
      UpdateAgentConfigurationSchema
    );
  }

  /**
   * Deletes an agent configuration.
   *
   * @param id - Agent configuration ID
   * @returns Promise resolving to boolean indicating deletion success
   *
   * @throws {@link WiilAPIError} - When the agent configuration is not found or API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @remarks
   * This operation is irreversible. Ensure you have proper authorization
   * before deleting an agent configuration. Deployments using this agent
   * configuration may be affected.
   *
   * @example
   * ```typescript
   * const deleted = await client.agentConfigs.delete('agent_123');
   * if (deleted) {
   *   console.log('Agent configuration deleted successfully');
   * }
   * ```
   */
  public async delete(id: string): Promise<boolean> {
    return this.http.delete<boolean>(`${this.resource_path}/${id}`);
  }

  /**
   * Lists agent configurations with optional pagination.
   *
   * @param params - Pagination parameters
   * @returns Promise resolving to paginated list of agent configurations
   *
   * @throws {@link WiilAPIError} - When the API returns an error
   * @throws {@link WiilNetworkError} - When network communication fails
   *
   * @example
   * ```typescript
   * // List first page with default page size
   * const result = await client.agentConfigs.list();
   *
   * // List with custom pagination
   * const page2 = await client.agentConfigs.list({
   *   page: 2,
   *   pageSize: 50
   * });
   *
   * console.log(`Found ${page2.meta.totalCount} agent configurations`);
   * console.log(`Page ${page2.meta.page} of ${page2.meta.totalPages}`);
   * page2.data.forEach(agent => {
   *   console.log(`- ${agent.name} (${agent.id})`);
   * });
   * ```
   */
  public async list(
    params?: Partial<PaginationRequest>
  ): Promise<PaginatedResultType<AgentConfiguration>> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const path = `${this.resource_path}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    return this.http.get<PaginatedResultType<AgentConfiguration>>(path);
  }
}
