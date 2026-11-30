# Agent Configuration Guide

This guide covers creating and managing AI agent configurations using the WIIL Platform JS SDK. Agent configurations define the model, behavior, and capabilities of AI assistants deployed across various channels.

## Quick Start

```typescript
import { WiilClient } from 'wiil-js';
import { LLMType, AssistantType, BusinessSupportServices } from 'wiil-core-js';

const client = new WiilClient({
  apiKey: 'your-api-key',
});

// Get a valid modelId from the support models registry
const model = await client.supportModels.getDefaultMultiMode();
if (!model) {
  throw new Error('No default multi-mode model available');
}

// First, create an instruction configuration
const instruction = await client.instructionConfigs.create({
  instructionName: 'Customer Support Instructions',
  role: 'Customer Support Agent',
  introductionMessage: 'Hello! How can I help you today?',
  instructions: 'You are a helpful customer support agent.',
  guardrails: 'Always be polite and professional.',
  supportedServices: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});

// Create an agent configuration
const agent = await client.agentConfigs.create({
  name: 'Harper',
  modelId: model.modelId,
  instructionConfigurationId: instruction.id,
  defaultFunctionState: LLMType.MULTI_MODE,
  assistantType: AssistantType.GENERAL,
});

console.log('Agent created:', agent.id);
```

## Prerequisites

Agent configurations require an **Instruction Configuration** to be created first. The instruction configuration defines the agent's role, behavior guidelines, and conversation flow.

```typescript
// Get a valid modelId from the support models registry
const model = await client.supportModels.getDefaultMultiMode();
if (!model) {
  throw new Error('No default multi-mode model available');
}

// First, create an instruction configuration
const instruction = await client.instructionConfigs.create({
  instructionName: 'Customer Support Instructions',
  role: 'Customer Support Agent',
  introductionMessage: 'Hello! How can I help you today?',
  instructions: 'You are a helpful customer support agent.',
  guardrails: 'Always be polite and professional.',
  supportedServices: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});

// Then create the agent configuration
const agent = await client.agentConfigs.create({
  name: 'Harper',
  modelId: model.modelId,
  instructionConfigurationId: instruction.id,
});
```

## Enums

Import enums from `wiil-core-js`.

### LLMType

```typescript
enum LLMType {
  STS = 'sts',              // Speech-to-speech
  TTS = 'tts',              // Text-to-speech
  STT = 'stt',              // Speech-to-text
  TRANSCRIBE = 'transcribe', // Transcription
  TEXT_PROCESSING = 'text',  // Text processing only
  MULTI_MODE = 'multi_mode'  // Multi-modal (default)
}
```

### AssistantType

```typescript
enum AssistantType {
  PHONE = 'phone',    // Phone-based assistant
  WEB = 'web',        // Web chat assistant
  EMAIL = 'email',    // Email assistant
  GENERAL = 'general' // General purpose (default)
}
```

## Agent Configuration Schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | string | Yes | Agent name (max 30 characters) |
| modelId | string | Yes | LLM model ID from Wiil model registry |
| instructionConfigurationId | string | Yes | ID of linked instruction configuration |
| defaultFunctionState | LLMType | No | Operational mode (default: MULTI_MODE) |
| assistantType | AssistantType | No | Channel specialization (default: GENERAL). Set at creation; cannot be changed by `update` |
| usesWiilSupportModel | boolean | No | Use Wiil's model registry (default: true) |
| requiredModelConfig | object | No | Additional model parameters |
| isDefault | boolean | No | Whether this is the organization's default agent (default: false) |
| useCustomModel | boolean | No | Use only `modelId` and `requiredModelConfig`, without platform model defaults (default: false) |
| textProcessingModelId | string \| null | No | Separate model ID for text processing |
| disableMultiMode | boolean \| null | No | Disable combined text and voice |
| enableAutomaticLanguageSwitch | boolean \| null | No | Let the agent switch to the customer's language |
| supportLanguages | string[] \| null | No | `languageId` values from the model's `supportLanguages` (e.g. `['en-US', 'es-US']`) |
| metadata | object | No | Custom metadata |
| call_transfer_config | AgentCallTransferWiring[] \| null | Read-only | Live call transfer destinations; never accepted on create or update |
| model | WiilSupportModel | Read-only | Model details, populated by the platform when loaded |

### AgentCallTransferWiring Schema (read-only)

| Field | Type | Description |
|-------|------|-------------|
| bridgeId | string | Destination bridge that carries the transfer number |
| destinationType | HandoverDestinationType | `HUMAN_UNIT` (a team), `HUMAN_ACCOUNT` (a specific user) or `AGENT` (another AI agent) |

## CRUD Operations

### Create Agent Configuration

```typescript
// Get a valid modelId from the support models registry
const model = await client.supportModels.getDefaultMultiMode();
if (!model) {
  throw new Error('No default multi-mode model available');
}

// Create instruction configuration first (see Prerequisites section)
const instruction = await client.instructionConfigs.create({
  instructionName: 'Support Agent Instructions',
  role: 'Support Agent',
  introductionMessage: 'Hello!',
  instructions: 'You are a helpful support agent.',
  guardrails: 'Be professional.',
  supportedServices: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});

const agent = await client.agentConfigs.create({
  name: 'Harper',
  modelId: model.modelId,
  instructionConfigurationId: instruction.id,
  defaultFunctionState: LLMType.MULTI_MODE,
  assistantType: AssistantType.GENERAL,
  metadata: { department: 'support', tier: 'premium' },
});

console.log('Created agent:', agent.id);
console.log('Agent name:', agent.name);
```

### Get Agent Configuration

```typescript
const agent = await client.agentConfigs.get('agent_123');

console.log('Agent name:', agent.name);
console.log('Model ID:', agent.modelId);
console.log('Assistant type:', agent.assistantType);
```

### List Agent Configurations

```typescript
const result = await client.agentConfigs.list({
  page: 1,
  pageSize: 20,
});

console.log('Total agents:', result.meta.totalCount);
result.data.forEach(agent => {
  console.log(`- ${agent.name} (${agent.id})`);
});
```

### Update Agent Configuration

`assistantType` cannot be changed after creation; all other create fields can be updated.

```typescript
const updated = await client.agentConfigs.update({
  id: 'agent_123',
  name: 'Riley',
  metadata: { department: 'sales', updated: true },
});

console.log('Updated name:', updated.name);
```

### Delete Agent Configuration

```typescript
const deleted = await client.agentConfigs.delete('agent_123');

if (deleted) {
  console.log('Agent deleted successfully');
}
```

## Call Transfer (Read-Only)

`call_transfer_config` cannot be set through `create` or `update`. It is resolved by the platform from the agent's handover policy assignments, and the transfer number lives on each destination bridge. Read it from a retrieved agent:

```typescript
const phoneAgent = await client.agentConfigs.get('agent_123');

phoneAgent.call_transfer_config?.forEach(transfer => {
  console.log(`Transfers to ${transfer.destinationType} via bridge ${transfer.bridgeId}`);
});
```

## Complete Example

Full workflow demonstrating agent configuration lifecycle:

```typescript
import { WiilClient } from 'wiil-js';
import { LLMType, AssistantType, BusinessSupportServices } from 'wiil-core-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!,
});

async function manageAgentConfigurations() {
  // 1. Get a valid modelId from the support models registry
  const model = await client.supportModels.getDefaultMultiMode();
  if (!model) {
    throw new Error('No default multi-mode model available');
  }
  console.log('Using model:', model.modelId);

  // 2. Create instruction configuration first
  const instruction = await client.instructionConfigs.create({
    instructionName: 'Sales Agent Instructions',
    role: 'Sales Representative',
    introductionMessage: 'Hi! I can help you find the perfect product.',
    instructions: 'You are a knowledgeable sales assistant. Help customers find products that match their needs.',
    guardrails: 'Never pressure customers. Be honest about product limitations.',
    supportedServices: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
  });

  console.log('Instruction created:', instruction.id);

  // 3. Create agent configuration
  const agent = await client.agentConfigs.create({
    name: 'SalesBot',
    modelId: model.modelId,
    instructionConfigurationId: instruction.id,
    defaultFunctionState: LLMType.MULTI_MODE,
    assistantType: AssistantType.WEB,
    metadata: { department: 'sales', version: '1.0' },
  });

  console.log('Agent created:', agent.id);

  // 4. Retrieve agent by ID
  const retrieved = await client.agentConfigs.get(agent.id);
  console.log('Retrieved agent:', retrieved.name);

  // 5. List all agents
  const allAgents = await client.agentConfigs.list({ page: 1, pageSize: 50 });
  console.log('Total agents:', allAgents.meta.totalCount);

  // 6. Update agent configuration
  const updated = await client.agentConfigs.update({
    id: agent.id,
    name: 'SalesAssistant',
    metadata: { department: 'sales', version: '1.1', updated: true },
  });

  console.log('Updated agent name:', updated.name);

  // 7. Clean up - delete agent and instruction
  await client.agentConfigs.delete(agent.id);
  console.log('Agent deleted');

  await client.instructionConfigs.delete(instruction.id);
  console.log('Instruction deleted');
}

manageAgentConfigurations().catch(console.error);
```

## Best Practices

1. **Create instruction configurations first** - Agent configurations require an instruction configuration ID. Always create the instruction before the agent.

2. **Use meaningful agent names** - Names are limited to 30 characters. Choose descriptive names that indicate the agent's purpose.

3. **Match assistantType to deployment** - Set the appropriate assistant type for your deployment channel when you create the agent (it cannot be changed later):
   - `PHONE` for voice-based interactions
   - `WEB` for chat widgets
   - `EMAIL` for email automation
   - `GENERAL` for multi-channel or API-only use

4. **Check call transfer wiring for phone agents** - Transfer destinations come from handover policies, not from the agent payload. Read `call_transfer_config` to confirm where a phone agent can transfer calls.

5. **Use metadata for organization** - Store department, version, and other organizational data in the metadata field.

## Troubleshooting

Request validation runs in the SDK before anything is sent. A failure throws `WiilValidationError` with the message `Request validation failed`; `error.details` holds the list of validation issues (field path and message).

### Missing instructionConfigurationId

**Error:**
```
WiilValidationError: Request validation failed
// error.details: [{ path: ['instructionConfigurationId'], message: '...' }]
```

**Solution:**
Create an instruction configuration first and pass its ID:

```typescript
// Get a valid modelId from the support models registry
const model = await client.supportModels.getDefaultMultiMode();
if (!model) {
  throw new Error('No default multi-mode model available');
}

const instruction = await client.instructionConfigs.create({
  instructionName: 'My Instructions',
  role: 'Assistant',
  instructions: 'Be helpful.',
  guardrails: 'Be safe.',
  supportedServices: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});

const agent = await client.agentConfigs.create({
  name: 'MyAgent',
  modelId: model.modelId,
  instructionConfigurationId: instruction.id, // Required
});
```

### Invalid modelId

**Error:**
```
WiilAPIError: Model not found in registry
```

**Solution:**
Use a valid model ID from the Wiil support models registry:

```typescript
// Option 1: Get the default multi-mode model
const model = await client.supportModels.getDefaultMultiMode();
console.log('Model ID:', model?.modelId);

// Option 2: List all available models
const models = await client.supportModels.list();
models.data.forEach(m => {
  console.log(`${m.modelId}: ${m.name}`);
});
```

### Name Too Long

**Error:**
```
WiilValidationError: Request validation failed
// error.details: [{ path: ['name'], message: '...' }]  (max 30 characters)
```

**Solution:**
Keep agent names concise (30 characters or less):

```typescript
// Bad
const agent = await client.agentConfigs.create({
  name: 'Super Advanced Customer Support AI Assistant v2',  // Too long!
  // ...
});

// Good
const agent = await client.agentConfigs.create({
  name: 'CustomerSupportAI',  // 17 characters
  // ...
});
```
