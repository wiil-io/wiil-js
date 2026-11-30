# Provisioning Configurations Guide

This guide covers reading provisioning configuration chains using the WIIL
Platform JavaScript SDK and using them in chained deployments. A provisioning
chain defines a voice pipeline (STT → Agent → TTS): a speech-to-text model,
an agent configuration, and a text-to-speech model.

Provisioning chains are **read-only** through the public API. The
`client.provisioningConfigs` resource exposes `get`, `getByChainName`, and
`list`; chains cannot be created, updated, or deleted from the SDK.

Chained deployments support voice processing through STT, an agent, and TTS;
they do **not** support translation. A chain does not configure a translation
workflow.

## Quick Start

```typescript
import { WiilClient } from 'wiil-js';

const client = new WiilClient({ apiKey: 'your-api-key' });

// List the provisioning chains available to your organization
const chains = await client.provisioningConfigs.list();

for (const chain of chains.data) {
  console.log(`${chain.id}: ${chain.chainName}`);
  console.log(`  STT model: ${chain.sttConfig.modelId} (${chain.sttConfig.defaultLanguage})`);
  console.log(`  Agent:     ${chain.agentConfigurationId}`);
  console.log(`  TTS model: ${chain.ttsConfig.modelId}, voice ${chain.ttsConfig.voiceId}`);
}
```

## Architecture Overview

Provisioning chains define **voice processing pipelines**:

- **STT Config**: Speech-to-Text model that converts the caller's voice to text
- **Agent Configuration**: The agent (`agentConfigurationId`) that processes
  the text and generates the response
- **TTS Config**: Text-to-Speech model and voice that convert the response back to speech

A deployment configuration uses a chain when its provisioning type is
`chained` and it references the chain through `provisioningConfigChainId`.
Such deployments are created with `client.deploymentConfigs.createChain`
(see [Using Chains in Deployments](#using-chains-in-deployments)).

**Use Cases:**

- Voice agents that need a specific STT or TTS provider
- Phone assistants with a custom voice
- Voice pipelines configured for a supported language

## Provisioning Chain Schema

`ProvisioningConfigChain` (from `wiil-core-js`):

| Field | Type | Description |
| ----- | ---- | ----------- |
| id | string | Unique chain identifier |
| chainName | string | Human-readable chain name |
| description | string (optional) | Description of the chain's purpose |
| sttConfig | SttModelConfig | Speech-to-Text stage |
| agentConfigurationId | string | Agent configuration used in the middle stage |
| ttsConfig | TtsModelConfig | Text-to-Speech stage |
| createdAt / updatedAt | number (optional) | Unix timestamps (milliseconds) |

### STT Config Schema

`SttModelConfig`:

| Field | Type | Description |
| ----- | ---- | ----------- |
| modelId | string | WIIL support model ID of the STT model |
| defaultLanguage | string | Recognition language (default `'en-US'`) |

### Agent Stage

The middle stage is an agent configuration, referenced by
`agentConfigurationId`. Retrieve it with `client.agentConfigs.get(...)`.

### TTS Config Schema

`TtsModelConfig`:

| Field | Type | Description |
| ----- | ---- | ----------- |
| modelId | string | WIIL support model ID of the TTS model |
| voiceId | string | Voice used for synthesis |
| isCustomVoice | boolean | `true` if `voiceId` is a provider-side custom voice (not validated against the model's voices) |
| defaultLanguage | string | Synthesis language (default `'en-US'`) |
| voiceSettings | object (optional) | Provider-specific voice settings (e.g. stability, speed) |

## Read Operations

### Get Provisioning Chain

```typescript
// Get by ID
const chain = await client.provisioningConfigs.get('chain_123');
console.log('Chain name:', chain.chainName);
console.log('Description:', chain.description);

// Get by chain name
const byName = await client.provisioningConfigs.getByChainName('customer-support-voice');
console.log('Found chain:', byName.id);
```

### List Provisioning Chains

```typescript
const chains = await client.provisioningConfigs.list({ page: 1, pageSize: 20 });

console.log('Total chains:', chains.meta.totalCount);

for (const chain of chains.data) {
  console.log(`  ${chain.id}: ${chain.chainName}`);
}
```

## Using Chains in Deployments

To deploy an agent through a provisioning chain, create the deployment with
`client.deploymentConfigs.createChain`. It requires `provisioningConfigChainId`
and `deploymentStatus: 'pending'`; `provisioningType` defaults to `'chained'`.

```typescript
import { DeploymentStatus } from 'wiil-core-js';

const chain = await client.provisioningConfigs.getByChainName('customer-support-voice');
const agent = await client.agentConfigs.get(chain.agentConfigurationId);

const deployment = await client.deploymentConfigs.createChain({
  projectId: 'proj_123',
  deploymentChannelId: 'channel_123',        // e.g. a calls channel
  agentConfigurationId: chain.agentConfigurationId,
  instructionConfigurationId: agent.instructionConfigurationId,
  provisioningConfigChainId: chain.id,
  deploymentStatus: DeploymentStatus.PENDING,
  deploymentName: 'Support Line (chained voice)',
});

console.log('Deployment created:', deployment.id);
console.log('Provisioning type:', deployment.provisioningType);   // 'chained'
console.log('Chain:', deployment.provisioningConfigChainId);
console.log('Status:', deployment.deploymentStatus);              // 'pending'
```

---

## Voice Configuration

Each chain carries a Speech-to-Text configuration (`sttConfig`) and a
Text-to-Speech configuration (`ttsConfig`). Both reference models in the
WIIL Support Model Registry by `modelId`, so you can resolve them with
`client.supportModels.get(...)`.

### STT Configuration

```typescript
const chain = await client.provisioningConfigs.get('chain_123');

const stt = chain.sttConfig;
console.log('STT model ID:', stt.modelId);
console.log('Language:', stt.defaultLanguage);

const sttModel = await client.supportModels.get(stt.modelId);
console.log(`STT model: ${sttModel.name} (${sttModel.proprietor}/${sttModel.provider_model_id})`);
```

### TTS Configuration

```typescript
const tts = chain.ttsConfig;
console.log('TTS model ID:', tts.modelId);
console.log('Voice ID:', tts.voiceId);
console.log('Custom voice:', tts.isCustomVoice);
console.log('Language:', tts.defaultLanguage);
if (tts.voiceSettings) {
  console.log('Voice settings:', tts.voiceSettings);
}

const ttsModel = await client.supportModels.get(tts.modelId);
const voice = ttsModel.supportedVoices?.find((v) => v.voiceId === tts.voiceId);
if (voice) {
  console.log(`Voice: ${voice.name} (${voice.gender})`);
}
```

---

## Complete Lifecycle Example

Full workflow: discover chains, inspect their models, deploy an agent through
a chain, and verify the deployment.

```typescript
import { WiilClient, WiilAPIError } from 'wiil-js';
import { DeploymentStatus, DeploymentType } from 'wiil-core-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

async function deployWithChain(projectId: string) {
  // 1. Discover provisioning chains
  const chains = await client.provisioningConfigs.list({ page: 1, pageSize: 50 });
  if (chains.data.length === 0) {
    throw new Error('No provisioning chains available');
  }

  const chain = chains.data[0];
  console.log(`Using chain: ${chain.chainName} (${chain.id})`);

  // 2. Inspect the chain's models
  const sttModel = await client.supportModels.get(chain.sttConfig.modelId);
  const ttsModel = await client.supportModels.get(chain.ttsConfig.modelId);
  console.log(`STT: ${sttModel.name} [${chain.sttConfig.defaultLanguage}]`);
  console.log(`TTS: ${ttsModel.name}, voice ${chain.ttsConfig.voiceId}`);

  for (const model of [sttModel, ttsModel]) {
    if (model.discontinued) {
      console.warn(`Warning: ${model.name} is discontinued`);
    }
  }

  // 3. Resolve the agent stage
  const agent = await client.agentConfigs.get(chain.agentConfigurationId);
  console.log('Agent:', agent.name);

  // 4. Pick a calls channel
  const channels = await client.deploymentChannels.listByType(DeploymentType.CALLS);
  if (channels.data.length === 0) {
    throw new Error('No calls channel available');
  }
  const channel = channels.data[0];

  // 5. Create the chained deployment
  const deployment = await client.deploymentConfigs.createChain({
    projectId,
    deploymentChannelId: channel.id,
    agentConfigurationId: chain.agentConfigurationId,
    instructionConfigurationId: agent.instructionConfigurationId,
    provisioningConfigChainId: chain.id,
    deploymentStatus: DeploymentStatus.PENDING,
    deploymentName: `${agent.name} via ${chain.chainName}`,
  });
  console.log('Deployment created:', deployment.id);

  // 6. Retrieve and verify
  const retrieved = await client.deploymentConfigs.get(deployment.id);
  console.log('Provisioning type:', retrieved.provisioningType);
  console.log('Chain ID:', retrieved.provisioningConfigChainId);
  console.log('Status:', retrieved.deploymentStatus);

  return retrieved;
}

deployWithChain(process.env.WIIL_PROJECT_ID!).catch((error) => {
  if (error instanceof WiilAPIError) {
    console.error(`API error (${error.statusCode}): ${error.message}`);
  } else {
    throw error;
  }
});
```

## Best Practices

1. **Look up chains by name** - Use `getByChainName()` for stable, readable
   references in configuration, and `get()` when you already store the chain ID.

2. **Match the agent to the chain** - Use the chain's `agentConfigurationId`
   (and that agent's `instructionConfigurationId`) when creating a chained
   deployment.

3. **Verify chain models** - Resolve `sttConfig.modelId` and `ttsConfig.modelId`
   with `client.supportModels.get()` and avoid chains whose models are
   `discontinued`.

4. **Check voices** - Unless `isCustomVoice` is `true`, the chain's `voiceId`
   should appear in the TTS model's `supportedVoices`.

5. **Start chained deployments as pending** - `createChain` only accepts
   `deploymentStatus: 'pending'`.

## Troubleshooting

### Chain Not Found

**Error:**

```text
WiilAPIError: Provisioning configuration not found
```

**Solution:** List the chains available to your organization and use an
existing ID or name:

```typescript
try {
  const chain = await client.provisioningConfigs.getByChainName('my-chain');
  console.log('Found chain:', chain.id);
} catch (error) {
  if (error instanceof WiilAPIError) {
    console.error(`Lookup failed (${error.statusCode}): ${error.message}`);
    const chains = await client.provisioningConfigs.list();
    chains.data.forEach((c) => console.log(`  ${c.id}: ${c.chainName}`));
  }
}
```

### Invalid Voice ID

**Error:**

```text
WiilValidationError: Voice ID not found for TTS model
```

**Solution:** Compare the chain's voice with the TTS model's supported voices:

```typescript
const ttsModel = await client.supportModels.get(chain.ttsConfig.modelId);

if (!chain.ttsConfig.isCustomVoice && ttsModel.supportedVoices) {
  console.log('Available voices:');
  ttsModel.supportedVoices.forEach((v) => console.log(`  ${v.voiceId}: ${v.name}`));
}
```

### Unsupported Model

**Error:**

```text
WiilValidationError: Unsupported STT model: provider/model-id
```

**Solution:** Check a provider model against the support registry with
`isSupported()`:

```typescript
const supported = await client.supportModels.isSupported('Deepgram', 'nova-2');
console.log('Model supported:', supported);
```

### Chained Deployment Rejected

`createChain` requires `provisioningConfigChainId` and
`deploymentStatus: 'pending'`. Any other `deploymentStatus` value fails local
validation before the request is sent. For a deployment without a chain, use
`client.deploymentConfigs.create()` instead.
