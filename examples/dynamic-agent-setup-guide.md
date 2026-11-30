# Dynamic Agent Setup Guide

**Simplified, single-call AI agent deployment**

This guide covers the Dynamic Agent Setup API - a streamlined approach to deploying AI agents that abstracts the multi-step configuration process into single API calls.

---

## Table of Contents

1. [Introduction](#introduction)
2. [Quick Start](#quick-start)
3. [Phone Agent Setup](#phone-agent-setup)
4. [Web Agent Setup](#web-agent-setup)
5. [Updating Configurations](#updating-configurations)
6. [Setup Progress & Polling](#setup-progress--polling)
7. [Voice Configuration (STT/TTS)](#voice-configuration-stttts)
8. [Role Templates & Capabilities](#role-templates--capabilities)
9. [Error Handling](#error-handling)
10. [Best Practices](#best-practices)

---

## Introduction

### What is Dynamic Agent Setup?

The Dynamic Agent Setup API provides a **simplified alternative** to the traditional [Fundamental Configuration Setup](./fundamental-configuration-setup.md) workflow. Instead of making 7+ separate API calls to create instruction configs, agent configs, deployment channels, and deployment configurations, you can deploy a fully functional AI agent with a single API call.

### Comparison

| Traditional Setup | Dynamic Setup |
| ----------------- | ------------- |
| 7+ separate API calls | Single API call |
| Create instruction config | Auto-generated |
| Create agent config | Auto-generated |
| Create deployment channel | Auto-generated |
| Create deployment config | Auto-generated |
| Manual linking | Automatic |

### When to Use Dynamic Setup

**Choose Dynamic Setup when:**

- Rapid prototyping and testing
- Standard use cases without complex customization
- Quick deployments for demos or MVPs
- You want simplicity over granular control

**Choose Traditional Setup when:**

- You need fine-grained control over each configuration
- Custom instruction configurations with detailed guidelines
- Complex multi-agent deployments
- Advanced deployment channel configurations

### Prerequisites

1. **WIIL Platform Account** - Sign up at [https://console.wiil.io](https://console.wiil.io)
2. **API Key** - Generate in **Settings** → **API Keys**
3. **SDK Installation**:

   ```bash
   npm install wiil-js
   # or
   yarn add wiil-js
   ```

---

## Quick Start

### Minimal Phone Agent

```typescript
import { WiilClient } from 'wiil-js';
import { BusinessSupportServices } from 'wiil-core-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!
});

// Waits (polls) until setup completes, logging progress to the console
const result = await client.dynamicPhoneAgent.create({
  assistantName: 'Sarah',
  language: 'en',
  isCustomVoice: false,
  capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});

console.log('Phone number:', result.phoneNumber);
console.log('Agent ID:', result.agentConfigurationId);
```

### Minimal Web Agent

```typescript
import { WiilClient } from 'wiil-js';
import { BusinessSupportServices, OttCommunicationType } from 'wiil-core-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!
});

const result = await client.dynamicWebAgent.create({
  assistantName: 'Emma',
  websiteUrl: 'https://example.com',
  communicationType: OttCommunicationType.UNIFIED,
  language: 'en',
  isCustomVoice: false,
  capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});

console.log('Integration snippets:', result.integrationSnippets);
console.log('Agent ID:', result.agentConfigurationId);
```

---

## Phone Agent Setup

### Overview

The Dynamic Phone Agent API provisions a phone-based AI agent with automatic phone number assignment.

### Required Fields

| Field | Type | Description |
| ----- | ---- | ----------- |
| `assistantName` | `string` | Name of the AI assistant (max 30 characters) |
| `capabilities` | `BusinessSupportServices[]` | Platform services enabled for this agent (default: `[]`) |
| `language` | `string` | Language code (default: `"en"`) |
| `isCustomVoice` | `boolean` | Whether `voice` is a business-supplied provider voice outside the platform registry (default: `false`) |

The `create()` input is typed with the schema's output type, so fields that have a server default (`capabilities`, `language`, `isCustomVoice`) are required in TypeScript. Pass the default value when you don't need to change it.

### Optional Fields

| Field | Type | Description |
| ----- | ---- | ----------- |
| `role_template_identifier` | `AgentRoleTemplateIdentifier` | Role/persona for the agent |
| `phoneConfigurationId` | `string \| null` | Existing phone configuration to use (cannot be changed after creation) |
| `testPhoneNumber` | `string \| null` | Phone number for testing |
| `instructionConfigurationId` | `string` | Existing instruction config to use |
| `knowledgeSourceIds` | `string[]` | Knowledge sources to associate |
| `textKnowledgeSource` | `{ name?, content } \| null` | New text knowledge source to create and associate (`content` at least 1000 characters) |
| `voice` | `string` | Voice ID for the assistant |
| `enableAutomaticLanguageSwitch` | `boolean \| null` | Lets the agent switch to the customer's language during a conversation |
| `supportLanguages` | `string[] \| null` | `languageId` values from the agent model's supported languages |
| `providerType` | `SupportedProprietor \| null` | AI model provider |
| `providerModelId` | `string \| null` | Specific model ID |
| `sttConfiguration` | `DynamicSTTModelConfiguration \| null` | Speech-to-text config |
| `ttsConfiguration` | `DynamicTTSModelConfiguration \| null` | Text-to-speech config |

### Full Example with Voice

```typescript
import { WiilClient } from 'wiil-js';
import {
  BusinessSupportServices,
  AgentRoleTemplateIdentifier,
  SupportedProprietor
} from 'wiil-core-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!
});

const result = await client.dynamicPhoneAgent.create({
  // Required
  assistantName: 'Marcus',
  capabilities: [
    BusinessSupportServices.APPOINTMENT_MANAGEMENT,
    BusinessSupportServices.PRODUCT_ORDER_MANAGEMENT
  ],

  // Defaulted fields (required in TypeScript)
  language: 'en-US',
  isCustomVoice: false,

  // Optional - Role
  role_template_identifier: AgentRoleTemplateIdentifier.CUSTOMER_SUPPORT_GENERAL,

  // Optional - Phone Configuration
  phoneConfigurationId: 'phone_config_123',

  // Optional - Voice Configuration (provide both or neither)
  sttConfiguration: {
    providerType: SupportedProprietor.DEEPGRAM,
    providerModelId: 'nova-2',
    languageId: 'en-US'
  },
  ttsConfiguration: {
    providerType: SupportedProprietor.ELEVENLABS,
    providerModelId: 'eleven_turbo_v2',
    languageId: 'en-US',
    voiceId: 'voice_rachel',
    isCustomVoice: false
  }
});

console.log('Setup successful:', result.success);
console.log('Phone number:', result.phoneNumber);
console.log('Agent Config ID:', result.agentConfigurationId);
console.log('Instruction Config ID:', result.instructionConfigurationId);
```

### Result Type

The `DynamicPhoneAgentSetupResult` includes:

| Field | Type | Description |
| ----- | ---- | ----------- |
| `id` | `string` | Setup ID (use with `client.dynamicAgentStatus`) |
| `processingState` | `{ status, progressPercentage, message? }` | `status` is `'pending'`, `'in_progress'`, `'completed'` or `'failed'` |
| `success` | `boolean \| null \| undefined` | Whether setup succeeded (unset while processing) |
| `agentConfigurationId` | `string \| null \| undefined` | Created agent config ID |
| `instructionConfigurationId` | `string \| null \| undefined` | Created instruction config ID |
| `phoneNumber` | `string \| null \| undefined` | Provisioned phone number (absent while pending) |
| `errorMessage` | `string?` | Error message if failed |
| `metadata` | `Record<string, any> \| null \| undefined` | Additional metadata |

### Phone Agent Operations

The resource provides `create` and `update`. There is no delete method on `dynamicPhoneAgent`.

```typescript
import { BusinessSupportServices } from 'wiil-core-js';

// Create
const created = await client.dynamicPhoneAgent.create({
  assistantName: 'Nathan',
  language: 'en',
  isCustomVoice: false,
  capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});

// Update (partial)
const updated = await client.dynamicPhoneAgent.update({
  id: 'agent_123',
  assistantName: 'Nathan'
});
```

---

## Web Agent Setup

### Overview

The Dynamic Web Agent API provisions a web-based AI agent with integration snippets for website embedding.

### Required Fields

| Field | Type | Description |
| ----- | ---- | ----------- |
| `assistantName` | `string` | Name of the AI assistant (max 30 characters) |
| `websiteUrl` | `string` | URL of the website |
| `communicationType` | `OttCommunicationType` | TEXT, VOICE, or UNIFIED (default: UNIFIED) |
| `capabilities` | `BusinessSupportServices[]` | Platform services enabled (default: `[]`) |
| `language` | `string` | Language code (default: `"en"`) |
| `isCustomVoice` | `boolean` | Whether `voice` is a business-supplied provider voice (default: `false`) |

As with phone agents, the defaulted fields (`communicationType`, `capabilities`, `language`, `isCustomVoice`) are required by the TypeScript type.

### Optional Fields

| Field | Type | Description |
| ----- | ---- | ----------- |
| `role_template_identifier` | `AgentRoleTemplateIdentifier` | Role/persona for the agent |
| `widgetConfiguration` | `Record<string, string> \| null` | Custom theme properties for the chat widget (e.g. `{ primaryColor: '#4F46E5' }`) |
| `instructionConfigurationId` | `string` | Existing instruction config |
| `knowledgeSourceIds` | `string[]` | Knowledge sources |
| `textKnowledgeSource` | `{ name?, content } \| null` | New text knowledge source to create and associate (`content` at least 1000 characters) |
| `voice` | `string` | Voice ID |
| `enableAutomaticLanguageSwitch` | `boolean \| null` | Lets the agent switch to the customer's language |
| `supportLanguages` | `string[] \| null` | `languageId` values from the agent model's supported languages |
| `providerType` | `SupportedProprietor \| null` | AI model provider |
| `providerModelId` | `string \| null` | Specific model ID |
| `sttConfiguration` | `DynamicSTTModelConfiguration \| null` | Speech-to-text config |
| `ttsConfiguration` | `DynamicTTSModelConfiguration \| null` | Text-to-speech config |

### Communication Types

```typescript
import { OttCommunicationType } from 'wiil-core-js';

// Text-only chat
communicationType: OttCommunicationType.TEXT

// Voice-only interaction
communicationType: OttCommunicationType.VOICE

// Combined text and voice (default)
communicationType: OttCommunicationType.UNIFIED
```

### Full Example with Voice

```typescript
import { WiilClient } from 'wiil-js';
import {
  BusinessSupportServices,
  AgentRoleTemplateIdentifier,
  OttCommunicationType,
  SupportedProprietor
} from 'wiil-core-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!
});

const result = await client.dynamicWebAgent.create({
  // Required
  assistantName: 'Olivia',
  websiteUrl: 'https://example.com',
  capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],

  // Defaulted fields (required in TypeScript)
  communicationType: OttCommunicationType.UNIFIED,
  language: 'en-US',
  isCustomVoice: false,

  // Optional - Role & Widget Theme
  role_template_identifier: AgentRoleTemplateIdentifier.CUSTOMER_SUPPORT_GENERAL,
  widgetConfiguration: { primaryColor: '#4F46E5' },

  // Optional - Voice Configuration (provide both or neither)
  sttConfiguration: {
    providerType: SupportedProprietor.DEEPGRAM,
    providerModelId: 'nova-2',
    languageId: 'en-US'
  },
  ttsConfiguration: {
    providerType: SupportedProprietor.ELEVENLABS,
    providerModelId: 'eleven_turbo_v2',
    languageId: 'en-US',
    voiceId: 'voice_rachel',
    isCustomVoice: false
  }
});

console.log('Setup successful:', result.success);
console.log('Agent Config ID:', result.agentConfigurationId);
console.log('Integration snippets:');
(result.integrationSnippets ?? []).forEach((snippet, i) => {
  console.log(`  Snippet ${i + 1}:`, snippet);
});
```

### Result Type

The `DynamicWebAgentSetupResult` includes:

| Field | Type | Description |
| ----- | ---- | ----------- |
| `id` | `string` | Setup ID (use with `client.dynamicAgentStatus`) |
| `processingState` | `{ status, progressPercentage, message? }` | `status` is `'pending'`, `'in_progress'`, `'completed'` or `'failed'` |
| `success` | `boolean \| null \| undefined` | Whether setup succeeded (unset while processing) |
| `agentConfigurationId` | `string \| null \| undefined` | Created agent config ID |
| `instructionConfigurationId` | `string \| null \| undefined` | Created instruction config ID |
| `integrationSnippets` | `string[] \| null \| undefined` | Code snippets for embedding (absent while pending) |
| `errorMessage` | `string?` | Error message if failed |
| `metadata` | `Record<string, any> \| null \| undefined` | Additional metadata |

### Website Integration

Paste the returned `integrationSnippets` into your HTML. The widget embed looks like this:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My Website</title>
</head>
<body>
  <h1>Welcome to Our Website</h1>

  <!-- WIIL Widget - paste integration snippets here -->
  <div
    id="wiil-widget"
    data-config-id="your-deployment-config-id"
    data-features="chat,voice"
  ></div>
  <script src="https://cdn.wiil.io/public/wiil-widget.js"></script>
  <script>WiilWidget.init();</script>
</body>
</html>
```

### Web Agent Operations

The resource provides `create` and `update`. There is no delete method, and snippets are only returned on the setup result (there is no separate snippets call).

```typescript
import { BusinessSupportServices, OttCommunicationType } from 'wiil-core-js';

// Create
const created = await client.dynamicWebAgent.create({
  assistantName: 'Sophia',
  websiteUrl: 'https://example.com',
  communicationType: OttCommunicationType.UNIFIED,
  language: 'en',
  isCustomVoice: false,
  capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});

// Update (partial)
const updated = await client.dynamicWebAgent.update({
  id: 'agent_123',
  assistantName: 'Sophia',
  communicationType: OttCommunicationType.TEXT
});

// Setup status (including snippets) by setup ID
const status = await client.dynamicAgentStatus.get(created.id);
```

---

## Updating Configurations

### Partial Updates

Both phone and web agents support partial updates. Only include the fields you want to change, plus the required `id` field. Update inputs have no defaults, so omitted fields keep their stored values. A phone agent's `phoneConfigurationId` cannot be changed after creation.

```typescript
import { OttCommunicationType } from 'wiil-core-js';

// Update phone agent
const updatedPhone = await client.dynamicPhoneAgent.update({
  id: 'agent_123',
  assistantName: 'Carlos',
  language: 'es-MX'
});

// Update web agent
const updatedWeb = await client.dynamicWebAgent.update({
  id: 'agent_456',
  websiteUrl: 'https://new-website.com',
  communicationType: OttCommunicationType.VOICE
});
```

### Update Voice Configuration

```typescript
import { SupportedProprietor } from 'wiil-core-js';

const updated = await client.dynamicPhoneAgent.update({
  id: 'agent_123',
  sttConfiguration: {
    providerType: SupportedProprietor.GOOGLE,
    providerModelId: 'chirp',
    languageId: 'en-US'
  },
  ttsConfiguration: {
    providerType: SupportedProprietor.ELEVENLABS,
    providerModelId: 'eleven_multilingual_v2',
    languageId: 'en-US',
    voiceId: 'voice_adam'
  }
});
```

---

## Setup Progress & Polling

Setup runs asynchronously on the platform. By default `create()` polls until the setup reaches `completed` or `failed`, logs progress to the console, and throws a `PollTimeoutError` if it is still running after the timeout.

### Create Options

`create(data, options?)` accepts:

| Option | Type | Default | Description |
| ------ | ---- | ------- | ----------- |
| `pollUntilComplete` | `boolean` | `true` | Wait for setup to finish before returning |
| `pollInterval` | `number` | `5000` | Milliseconds between status checks |
| `pollTimeout` | `number` | `120000` | Milliseconds before a `PollTimeoutError` is thrown |
| `onProgress` | `(state: DynamicAgentProcessingState) => void` | - | Called on each poll |
| `silent` | `boolean` | `false` | Suppress the built-in console logging |

### Checking Status Later

```typescript
import { BusinessSupportServices } from 'wiil-core-js';

// Return immediately instead of waiting
const pending = await client.dynamicPhoneAgent.create(
  {
    assistantName: 'Sarah',
    language: 'en',
    isCustomVoice: false,
    capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
  },
  { pollUntilComplete: false }
);
console.log('Setup ID:', pending.id, pending.processingState.status);

// Check once
const status = await client.dynamicAgentStatus.get(pending.id);
console.log(`Progress: ${status.processingState.progressPercentage}%`);

// Or wait for completion (defaults: 5s interval, 2-minute timeout)
try {
  const final = await client.dynamicAgentStatus.poll(pending.id, {
    interval: 5000,
    timeout: 120000,
    onProgress: (state) => console.log(`${state.progressPercentage}% - ${state.message ?? state.status}`),
  });

  if (final.success && 'phoneNumber' in final && final.phoneNumber) {
    console.log('Phone:', final.phoneNumber);
  }
} catch (error) {
  // PollTimeoutError is not exported from 'wiil-js'; match it by name
  if (error instanceof Error && error.name === 'PollTimeoutError') {
    console.error('Setup still running:', error.message);
  } else {
    throw error;
  }
}
```

---

## Voice Configuration (STT/TTS)

### Overview

Both phone and web agents support voice interactions through Speech-to-Text (STT) and Text-to-Speech (TTS) configurations.

**Important**: STT and TTS configurations must be provided together or neither when creating an agent. You cannot configure one without the other. The SDK also checks both models against the support model registry before sending the request.

### STT Configuration

```typescript
sttConfiguration: {
  providerType: SupportedProprietor.DEEPGRAM,  // Required
  providerModelId: 'nova-2',                    // Required
  languageId: 'en-US'                           // Default 'en' (required in TypeScript on create)
}
```

### TTS Configuration

```typescript
ttsConfiguration: {
  providerType: SupportedProprietor.ELEVENLABS, // Required
  providerModelId: 'eleven_turbo_v2',           // Required
  languageId: 'en-US',                          // Default 'en' (required in TypeScript on create)
  voiceId: 'voice_rachel',                      // Optional
  isCustomVoice: false,                         // Default false (required in TypeScript on create)
  voiceSettings: { stability: 0.75 }            // Optional provider-specific tuning
}
```

On `update()`, `languageId` and `isCustomVoice` are optional and keep their stored values when omitted.

### Supported Providers

```typescript
import { SupportedProprietor } from 'wiil-core-js';

// Available providers
SupportedProprietor.OPENAI        // "OpenAI"
SupportedProprietor.GOOGLE        // "Google"
SupportedProprietor.ANTHROPIC     // "Anthropic"
SupportedProprietor.GROQ          // "Groq"
SupportedProprietor.XAI           // "xAI"
SupportedProprietor.DEEPGRAM      // "Deepgram" - Recommended for STT
SupportedProprietor.ELEVENLABS    // "ElevenLabs" - Recommended for TTS
SupportedProprietor.DEEPSEEK      // "DeepSeek"
SupportedProprietor.CARTESIA      // "Cartesia"
SupportedProprietor.MICROSOFT     // "Microsoft"
SupportedProprietor.SONIOX        // "Soniox"
SupportedProprietor.QWEN          // "Qwen"
SupportedProprietor.CUSTOM_MODEL  // "Custom Model"
```

### Recommended Configurations

**For STT (Speech-to-Text):**

```typescript
sttConfiguration: {
  providerType: SupportedProprietor.DEEPGRAM,
  providerModelId: 'nova-2',
  languageId: 'en-US'
}
```

**For TTS (Text-to-Speech):**

```typescript
ttsConfiguration: {
  providerType: SupportedProprietor.ELEVENLABS,
  providerModelId: 'eleven_turbo_v2',
  languageId: 'en-US',
  voiceId: 'voice_rachel',  // Choose appropriate voice
  isCustomVoice: false
}
```

---

## Role Templates & Capabilities

### Agent Role Templates

Role templates define the agent's persona and behavior style:

```typescript
import { AgentRoleTemplateIdentifier } from 'wiil-core-js';

// Available role templates
AgentRoleTemplateIdentifier.CUSTOMER_SUPPORT_GENERAL      // General customer support
AgentRoleTemplateIdentifier.TECHNICAL_SUPPORT_SPECIALIST  // Technical assistance
AgentRoleTemplateIdentifier.SALES_REPRESENTATIVE          // Sales and lead generation
AgentRoleTemplateIdentifier.ONBOARDING_SPECIALIST         // Customer onboarding
AgentRoleTemplateIdentifier.BILLING_SUPPORT_SPECIALIST    // Billing and payments
```

### Business Capabilities

Capabilities define which platform services (tools) the agent can use:

```typescript
import { BusinessSupportServices } from 'wiil-core-js';

// Available capabilities
BusinessSupportServices.APPOINTMENT_MANAGEMENT         // Appointment scheduling
BusinessSupportServices.MENU_ORDER_MANAGEMENT          // Restaurant menu orders
BusinessSupportServices.PRODUCT_ORDER_MANAGEMENT       // Product/retail orders
BusinessSupportServices.TABLE_RESERVATION_MANAGEMENT   // Table reservations
BusinessSupportServices.ROOM_RESERVATION_MANAGEMENT    // Room reservations
BusinessSupportServices.RENTAL_RESERVATION_MANAGEMENT  // Rental reservations
BusinessSupportServices.PROPERTY_MANAGEMENT            // Property listings
BusinessSupportServices.MEMBERSHIP_MANAGEMENT          // Memberships and subscriptions
BusinessSupportServices.RESERVATION_MANAGEMENT         // Legacy combined reservations (prefer the specific values above)
BusinessSupportServices.NONE                           // No business services
```

Values are lowercase strings, e.g. `BusinessSupportServices.APPOINTMENT_MANAGEMENT === 'appointment_management'`.

### Example: E-commerce Support Agent

```typescript
import {
  AgentRoleTemplateIdentifier,
  BusinessSupportServices,
  OttCommunicationType
} from 'wiil-core-js';

const result = await client.dynamicWebAgent.create({
  assistantName: 'Ava',
  websiteUrl: 'https://shop.example.com',
  communicationType: OttCommunicationType.TEXT,
  language: 'en',
  isCustomVoice: false,
  capabilities: [BusinessSupportServices.PRODUCT_ORDER_MANAGEMENT],
  role_template_identifier: AgentRoleTemplateIdentifier.CUSTOMER_SUPPORT_GENERAL
});
```

### Example: Restaurant Agent

```typescript
import { AgentRoleTemplateIdentifier, BusinessSupportServices } from 'wiil-core-js';

const result = await client.dynamicPhoneAgent.create({
  assistantName: 'Mia',
  language: 'en',
  isCustomVoice: false,
  capabilities: [
    BusinessSupportServices.TABLE_RESERVATION_MANAGEMENT,
    BusinessSupportServices.MENU_ORDER_MANAGEMENT
  ],
  role_template_identifier: AgentRoleTemplateIdentifier.CUSTOMER_SUPPORT_GENERAL
});
```

---

## Error Handling

### Error Types

```typescript
import {
  WiilAPIError,
  WiilValidationError,
  WiilNetworkError
} from 'wiil-js';
import { BusinessSupportServices } from 'wiil-core-js';

try {
  const result = await client.dynamicPhoneAgent.create({
    assistantName: 'Liam',
    language: 'en',
    isCustomVoice: false,
    capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT]
  });
} catch (error) {
  if (error instanceof WiilValidationError) {
    // Invalid input data (checked by the SDK before the request is sent)
    console.error('Validation failed:', error.details);
  } else if (error instanceof WiilAPIError) {
    // API returned an error
    console.error(`API Error ${error.statusCode}:`, error.message);
  } else if (error instanceof WiilNetworkError) {
    // Network connectivity issue
    console.error('Network error:', error.message);
  } else if (error instanceof Error && error.name === 'PollTimeoutError') {
    // Setup did not finish within pollTimeout
    console.error('Setup timed out:', error.message);
  }
}
```

### Common Errors

| Error | Cause | Solution |
| ----- | ----- | -------- |
| `WiilValidationError` | Invalid input, STT/TTS mismatch, or STT/TTS model not in the support registry (raised by the SDK before the create request) | Check required fields and enum values; provide both STT and TTS configs with supported models |
| `WiilAPIError` 400 | Input rejected by the API | Check required fields and enum values |
| `WiilAPIError` 401 | Invalid API key | Verify API key is correct and active |
| `WiilAPIError` 404 | Agent ID doesn't exist | Verify the agent ID is correct |
| `PollTimeoutError` | Setup still running after `pollTimeout` | Increase `pollTimeout` or check later with `client.dynamicAgentStatus` |

### STT/TTS Validation

Both configurations must be provided together or neither. Providing only one fails schema validation in the SDK and throws `WiilValidationError` before the create request is sent:

```typescript
import { WiilValidationError } from 'wiil-js';
import { SupportedProprietor } from 'wiil-core-js';

try {
  await client.dynamicPhoneAgent.create({
    assistantName: 'Liam',
    language: 'en',
    isCustomVoice: false,
    capabilities: [],
    sttConfiguration: {
      providerType: SupportedProprietor.DEEPGRAM,
      providerModelId: 'nova-2',
      languageId: 'en'
    }
    // Missing ttsConfiguration
  });
} catch (error) {
  if (error instanceof WiilValidationError) {
    // details holds the schema issues, including
    // "Both sttConfiguration and ttsConfiguration must be provided together, or neither"
    console.error(error.message, error.details);
  }
}
```

---

## Best Practices

### 1. Naming Conventions

Use actual personal names for a natural, human-like experience:

```typescript
// Good
assistantName: 'Sarah'
assistantName: 'Alex'
assistantName: 'Emma'

// Avoid
assistantName: 'bot1'
assistantName: 'test'
assistantName: 'Customer Support - Premium Tier'
```

### 2. Choose Appropriate Capabilities

Only enable capabilities the agent will actually use:

```typescript
// Good - specific capabilities for use case
capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT]

// Avoid - enabling everything
capabilities: [
  BusinessSupportServices.APPOINTMENT_MANAGEMENT,
  BusinessSupportServices.MENU_ORDER_MANAGEMENT,
  BusinessSupportServices.PRODUCT_ORDER_MANAGEMENT,
  BusinessSupportServices.TABLE_RESERVATION_MANAGEMENT,
  BusinessSupportServices.PROPERTY_MANAGEMENT,
  BusinessSupportServices.MEMBERSHIP_MANAGEMENT
]
```

### 3. Web vs Phone Channel Selection

**Use Phone Agent when:**

- Primary interaction is voice calls
- Customers prefer phone support
- Complex issues requiring real-time conversation
- Accessibility requirements

**Use Web Agent when:**

- Website-based customer support
- E-commerce and online services
- Need text and/or voice options
- Integration with web applications

### 4. Voice Configuration

- Use Deepgram Nova-2 for high-quality STT
- Use ElevenLabs for natural-sounding TTS
- Match language IDs across STT and TTS
- Test voice quality in development environment

### 5. Error Handling

Always implement comprehensive error handling in production:

```typescript
import type { DynamicPhoneAgentSetup } from 'wiil-core-js';

async function createAgent(setup: DynamicPhoneAgentSetup) {
  try {
    const result = await client.dynamicPhoneAgent.create(setup);

    if (result.processingState.status === 'failed' || !result.success) {
      console.error('Setup failed:', result.errorMessage);
      return null;
    }

    return result;
  } catch (error) {
    // Handle specific error types
    throw error;
  }
}
```

---

## Support & Resources

### Documentation

- **Platform Docs**: [https://docs.wiil.io](https://docs.wiil.io)
- **API Reference**: [https://docs.wiil.io/developer/api-reference](https://docs.wiil.io/developer/api-reference)
- **SDK Reference**: [https://github.com/wiil-io/wiil-js](https://github.com/wiil-io/wiil-js)

### Support

- **Email**: [dev-support@wiil.io](mailto:dev-support@wiil.io)
- **Console**: [https://console.wiil.io](https://console.wiil.io)
- **GitHub Issues**: [https://github.com/wiil-io/wiil-js/issues](https://github.com/wiil-io/wiil-js/issues)

### Related Guides

- [Fundamental Configuration Setup](./fundamental-configuration-setup.md) - Traditional multi-step setup
- [Voice Channels](./channels/voice-channels.md) - Phone call integration
- [Web Channels](./channels/web-channels.md) - Web chat widget integration

---

*Built with the WIIL team*
