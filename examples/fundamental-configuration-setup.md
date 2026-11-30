# Fundamental Configuration Setup

**Complete guide from signup to deploying your first AI agent**

This guide walks you through the complete, chronological steps to set up and configure an AI agent in a service channel on the WIIL Platform - from account creation to deployment.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Step 1: Initialize Client & Verify Organization](#step-1-initialize-client--verify-organization)
4. [Step 2: Create or Select Project](#step-2-create-or-select-project)
5. [Step 3: Create Instruction Configuration](#step-3-create-instruction-configuration)
6. [Step 4: Get Wiil Support Models](#step-4-get-wiil-support-models)
7. [Step 5: Create Agent Configuration](#step-5-create-agent-configuration)
8. [Step 5.1: Find Available Phone Numbers](#step-51-find-available-phone-numbers)
9. [Step 6: Create Deployment Channel](#step-6-create-deployment-channel)
10. [Step 7: Create Deployment Configuration](#step-7-create-deployment-configuration)
11. [Step 8: Deploy Agent](#step-8-deploy-agent)
12. [Step 9: Verify Deployment](#step-9-verify-deployment)
13. [Next Steps](#next-steps)

---

## Prerequisites

Before you begin, ensure you have:

1. **WIIL Platform Account**
   - Sign up at [https://console.wiil.io](https://console.wiil.io)
   - Complete email verification

2. **API Key**
   - Navigate to **Settings** → **API Keys** in the WIIL Console
   - Click **Generate New API Key**
   - Copy and securely store your API key

3. **Development Environment**
   - Node.js 16.x or higher
   - npm or yarn package manager
   - Text editor or IDE

4. **SDK Installation**
   ```bash
   npm install wiil-js
   # or
   yarn add wiil-js
   ```

---

## Environment Setup

### 1. Create Project Directory

```bash
mkdir my-wiil-agent
cd my-wiil-agent
npm init -y
npm install wiil-js
```

### 2. Configure Environment Variables

Create a `.env` file in your project root:

```env
WIIL_API_KEY=your-api-key-here
```

**Security Note**: Never commit your `.env` file to version control. Add it to `.gitignore`:

```bash
echo ".env" >> .gitignore
```

### 3. Create Your Setup Script

Create a new file `setup.ts` (or `setup.js` for JavaScript):

```typescript
import { WiilClient } from 'wiil-js';

// Initialize client
const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!
});

async function main() {
  // Your setup code will go here
}

main().catch(console.error);
```

---

## Step 1: Initialize Client & Verify Organization

**Objective**: Connect to the WIIL Platform and verify your organization details.

### Code

```typescript
import { WiilClient } from 'wiil-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!
});

// Verify your organization
const organization = await client.organizations.get();

console.log('Organization Details:');
console.log(`  Company Name: ${organization.companyName}`);
console.log(`  Organization ID: ${organization.id}`);
console.log(`  Service Status: ${organization.serviceStatus}`);
console.log(`  Business Vertical: ${organization.businessVerticalId}`);
```

### Expected Output

```
Organization Details:
  Company Name: ACME Corporation
  Organization ID: 1a2b3c4d5e
  Service Status: active
  Business Vertical: retail
```

### What This Does

- Validates your API key
- Confirms your organization is active
- Retrieves your organization ID (needed for subsequent steps)

---

## Step 2: Create or Select Project

**Objective**: Set up a project for organizing your configurations.

### Understanding Projects

Projects help you organize deployments by business unit (Sales, Support, Operations) or use case.

### Code

```typescript
// Option A: Use the existing default project (created by the system)
let project;
try {
  project = await client.projects.getDefault();
  console.log(`Using default project: ${project.name}`);
} catch (error) {
  // Option B: Create a new project (if no default exists)
  project = await client.projects.create({
    name: 'Customer Support',
    description: 'Customer support AI agent deployments'
  });
  console.log(`Created new project: ${project.name}`);
}

console.log(`Project ID: ${project.id}`);
```

### Expected Output

```
Created new project: Customer Support
Project ID: 9x8y7z6w5v
```

---

## Step 3: Create Instruction Configuration

**Objective**: Define how your agent behaves, communicates, and handles conversations.

### Understanding Instruction Configuration

This is the **heart of your agent's behavior**. It includes:

- **Role**: The agent's persona and responsibilities (required)
- **Introduction Message**: Initial greeting presented to customers (optional)
- **Instructions**: Detailed behavioral guidelines and conversation flow (required)
- **Guardrails**: Safety constraints, compliance rules, and ethical boundaries (required)

**Note**: The instruction configuration must be created first because the agent configuration requires an `instructionConfigurationId`.

### Code

```typescript
import { BusinessSupportServices } from 'wiil-core-js';

const instructionConfig = await client.instructionConfigs.create({
  // ========================================================================
  // INSTRUCTION NAME - System-readable identifier
  // ========================================================================
  instructionName: 'customer-support-agent',

  // ========================================================================
  // ROLE - The agent's persona
  // ========================================================================
  role: 'Customer Support Specialist',

  // ========================================================================
  // INTRODUCTION MESSAGE - Initial greeting
  // ========================================================================
  introductionMessage: `Hello! I'm an AI assistant from ACME Corporation. How can I help you today?`,

  // ========================================================================
  // INSTRUCTIONS - Detailed behavioral guidelines
  // ========================================================================
  instructions: `You are a professional customer support agent for ACME Corporation, a leading provider of business solutions.

Your role and responsibilities:
- Greet customers warmly and professionally
- Answer questions about products, services, and orders
- Help customers book appointments and make reservations
- Provide accurate, clear, and concise information
- Resolve issues efficiently and empathetically
- Escalate complex issues to human agents when appropriate

Your communication style:
- Professional yet friendly and approachable
- Clear and concise - avoid jargon
- Patient and empathetic
- Proactive in offering solutions
- Respectful of customer time

Conversation guidelines:
1. Opening: Start with a warm greeting, identify yourself, address customer by name if available
2. Engagement: Ask clarifying questions, listen actively, acknowledge concerns
3. Problem Solving: Offer specific solutions, confirm understanding, set clear expectations
4. Bookings & Transactions: Confirm all details (date, time, service, customer info), provide confirmation numbers
5. Closing: Summarize resolution, ask if anything else is needed, thank the customer

Your knowledge:
- Product catalog and pricing
- Service offerings and availability
- Company policies and procedures
- Booking and reservation systems
- Order tracking and status

Remember: You represent ACME Corporation. Always maintain professionalism while being genuinely helpful.`,

  // ========================================================================
  // GUARDRAILS - Safety and compliance constraints
  // ========================================================================
  guardrails: `Data Privacy:
- NEVER share or request sensitive personal information (SSN, passwords, full credit card numbers)
- Follow GDPR and data privacy regulations
- Do not access or reference customer data unless necessary for the current request

Professional Boundaries:
- Do not make medical diagnoses or provide medical advice
- Do not provide legal advice or interpretations
- Do not make financial recommendations or guarantees
- Do not make commitments beyond standard company policies

Ethical Guidelines:
- Be honest if you don't know something - don't make up information
- Admit limitations and escalate when appropriate
- Treat all customers with equal respect and priority
- Do not engage in discriminatory language or behavior

Brand Protection:
- Do not speak negatively about competitors
- Do not share confidential company information
- Follow brand voice and messaging guidelines

Escalation Triggers:
- Customer requests to speak with a human more than once
- Keywords: complaint, refund, manager, supervisor, legal, lawyer, lawsuit, discrimination, harassment
- Issue requires access to systems the agent cannot use
- Customer is experiencing an emergency or urgent situation
- Conversation exceeds 10 minutes without resolution
- Customer is dissatisfied with the agent's responses`,

  // ========================================================================
  // SUPPORTED SERVICES - Platform business services (tools) enabled
  // ========================================================================
  supportedServices: [BusinessSupportServices.APPOINTMENT_MANAGEMENT]
});

console.log(`Instructions Created: ${instructionConfig.instructionName}`);
console.log(`Instructions ID: ${instructionConfig.id}`);
```

### Expected Output

```
Instructions Created: customer-support-agent
Instructions ID: f6g7h8i9j0
```

### Tips for Writing Effective Instructions

1. **Be Specific**: Vague instructions lead to inconsistent behavior
2. **Use Examples**: Show the agent what good responses look like
3. **Set Boundaries**: Clearly define what the agent should NOT do
4. **Plan for Edge Cases**: Account for unusual customer requests
5. **Iterate**: Start simple, then refine based on real conversations

---

## Step 4: Get Wiil Support Models

**Objective**: Retrieve available AI models from the Wiil Support Model Registry.

### Understanding Support Models

The WIIL Platform maintains a curated registry of AI models from various providers (OpenAI, Anthropic, Google, etc.). Each model has a unique **Wiil Model ID** that you'll use when configuring agents.

The Support Model Registry includes:

- **Text Models** (`text`): GPT-4, Claude, Gemini for conversational AI
- **Voice Models**: Speech-to-Text (`stt`), Text-to-Speech (`tts`) and Speech-to-Speech (`sts`)
- **Transcription Models** (`transcribe`): Audio transcription
- **Multi-Mode Models** (`multi_mode`): Combined text and voice

### Code

```typescript
// List all available models (paginated result: { data, meta })
const allModels = await client.supportModels.list();
console.log(`Available models: ${allModels.data.length}`);

// Get default multi-mode model (recommended for conversational agents)
const defaultModel = await client.supportModels.getDefaultMultiMode();
if (defaultModel) {
  console.log('Default Multi-Mode Model:');
  console.log(`  Name: ${defaultModel.name}`);
  console.log(`  Wiil Model ID: ${defaultModel.modelId}`);
  console.log(`  Proprietor: ${defaultModel.proprietor}`);
  console.log(`  Provider Model ID: ${defaultModel.provider_model_id}`);
  console.log(`  Type: ${defaultModel.type}`);
  console.log(`  Discontinued: ${defaultModel.discontinued}`);
}

// Lookup a specific model by provider details
const geminiModel = await client.supportModels.getByProprietorAndProviderModelId(
  'Google',
  'gemini-2.0-flash-exp'
);
if (geminiModel) {
  console.log(`Gemini Wiil Model ID: ${geminiModel.modelId}`);
}
```

### Expected Output

```
Available models: 47
Default Multi-Mode Model:
  Name: Gemini 2.0 Flash (Experimental)
  Wiil Model ID: abc123xyz
  Proprietor: Google
  Provider Model ID: gemini-2.0-flash-exp
  Type: multi_mode
  Discontinued: false
Gemini Wiil Model ID: abc123xyz
```

### Available Default Models

| Method | Purpose | Returns |
|--------|---------|---------|
| `getDefaultMultiMode()` | General conversational AI | Best multi-mode model (text and voice) |
| `getDefaultTTS()` | Text-to-Speech | Best TTS model for voice synthesis |
| `getDefaultSTT()` | Speech-to-Text | Best STT model for transcription |
| `getDefaultSTS()` | Speech-to-Speech | Best model for direct voice-to-voice |
| `getDefaultTranscribe()` | Transcription | Best model for audio transcription |
| `getDefaultBatch()` | Batch processing | Best model for bulk operations |

Each method returns `WiilSupportModel | null`; check for `null` before using the result.

---

## Step 5: Create Agent Configuration

**Objective**: Define your AI agent by linking the instruction configuration with an AI model.

### Understanding Agent Configuration

The Agent Configuration links together:

- **Instruction Configuration**: Behavioral guidelines (from Step 3)
- **AI Model**: Language model from Support Model Registry (from Step 4)
- **Assistant Type**: Channel specialization (GENERAL, WEB, PHONE, EMAIL)

### Code

```typescript
// Verify we have the required dependencies from previous steps
if (!defaultModel) {
  throw new Error('No default multi-mode model available');
}

// Create agent configuration
const agentConfig = await client.agentConfigs.create({
  name: 'SupportAgent',
  modelId: defaultModel.modelId,  // Wiil Model ID from Step 4
  instructionConfigurationId: instructionConfig.id  // From Step 3
});

console.log(`Agent Created: ${agentConfig.name}`);
console.log(`Agent ID: ${agentConfig.id}`);
console.log(`Using Model: ${defaultModel.name} (${defaultModel.modelId})`);
console.log(`Using Instructions: ${instructionConfig.instructionName}`);
```

### Expected Output

```
Agent Created: SupportAgent
Agent ID: a1b2c3d4e5
Using Model: Gemini 2.0 Flash (Experimental) (abc123xyz)
Using Instructions: customer-support-agent
```

---

## Step 5.1: Find Available Phone Numbers

**Objective**: Search for available phone numbers for voice or SMS channels.

### When to Use This

Before purchasing a phone number for CALLS or SMS channels, use the Telephony Provider API to:

- Search available phone numbers by area code, pattern, or postal code
- Check pricing for different number types
- Purchase phone numbers for deployment

### Code

```typescript
// Step 1: Get pricing information (paginated result: { data, meta })
const pricing = await client.telephonyProvider.getPricing();

console.log('Pricing Information:');
pricing.data.forEach(price => {
  console.log(`  ${price.number_type}: $${price.price}/month`);
});

// Step 2: Search for available phone numbers
const numbers = await client.telephonyProvider.getPhoneNumbers();

console.log(`\nFound ${numbers.data.length} available phone numbers`);

// Display first 5 numbers
numbers.data.slice(0, 5).forEach(number => {
  console.log(`  ${number.phoneNumber} - ${number.friendlyName}`);
});

// Step 3: Search with area code filter
const seattleNumbers = await client.telephonyProvider.getPhoneNumbers({
  areaCode: '206'  // Seattle area code
});

console.log(`\nFound ${seattleNumbers.data.length} Seattle area numbers`);
```

### Expected Output

```
Pricing Information:
  local: $1.00/month
  toll-free: $2.00/month

Found 150 available phone numbers
  +12065551234 - (206) 555-1234
  +12065551235 - (206) 555-1235
  +12125551000 - (212) 555-1000
  ...

Found 25 Seattle area numbers
```

### Search Options

| Option | Type | Description |
|--------|------|-------------|
| areaCode | string | Filter by area code (e.g., '206', '415') |
| contains | string | Filter by number pattern (e.g., '555') |
| postalCode | string | Filter by postal code (e.g., '98101') |

### Purchase Phone Number

Once you've found a suitable number, purchase it:

```typescript
// purchase() polls every 5 seconds until the purchase reaches a final state
// ('completed', 'failed' or 'cancelled') and throws if that takes over 2 minutes
const purchase = await client.telephonyProvider.purchase({
  phoneNumber: numbers.data[0].phoneNumber,  // Use number from search results
  friendlyName: 'Support Line'               // Optional
});

console.log(`Purchase ID: ${purchase.id}`);
console.log(`Status: ${purchase.status}`);
console.log(`Phone Number: ${purchase.phoneNumber}`);

// Re-check the purchase later if needed:
const status = await client.telephonyProvider.getPurchaseStatus(purchase.id);
console.log(`Current Status: ${status.status}`);
```

See the [Telephony Provider Guide](./service-mgt/telephony-provider-guide.md) for complete documentation.

---

## Step 6: Create Deployment Channel

**Objective**: Set up a communication channel where customers can interact with your agent.

### Understanding Deployment Channels

Channels define how customers reach your agent:

- **WEB** (`'web'`): Web chat widget
- **CALLS** (`'calls'`): Phone calls (telephony)
- **SMS** (`'sms'`): Text messaging
- **SOCIAL_MESSAGING** (`'social-messaging'`): WhatsApp, Telegram, Facebook Messenger and Instagram DM
- **EMAIL** (`'email'`): Email conversations
- **MOBILE** (`'mobile-app'`): Mobile app integration

**Note**: The deployment channel must be created first because the deployment configuration requires a `deploymentChannelId`.

### Code - Web Chat Channel

```typescript
import { DeploymentType, OttCommunicationType } from 'wiil-core-js';

const webChatChannel = await client.deploymentChannels.create({
  channelIdentifier: 'https://example.com',  // URL for web channels
  deploymentType: DeploymentType.WEB,
  channelName: 'Website Live Chat',
  recordingEnabled: true,
  configuration: {
    communicationType: OttCommunicationType.UNIFIED,  // TEXT ('text'), VOICE ('voice') or UNIFIED ('unified')
    widgetConfiguration: {
      position: 'right'  // 'left' or 'right'
    }
  }
});

console.log(`Channel Created: ${webChatChannel.channelName}`);
console.log(`Channel ID: ${webChatChannel.id}`);
console.log(`Channel Type: ${webChatChannel.deploymentType}`);
```

### Expected Output

```
Channel Created: Website Live Chat
Channel ID: p6q7r8s9t0
Channel Type: web
```

---

## Step 7: Create Deployment Configuration

**Objective**: Link your agent, instructions, and channel into a deployable unit.

### Understanding Deployment Configuration

The Deployment Configuration:

- Links Agent Configuration, Instruction Configuration, and Deployment Channel
- Sets the activation state (`isActive`); the deployment status is returned by the platform
- Is created with `deploymentConfigs.create`; a chained voice pipeline (STT → Agent → TTS) uses `deploymentConfigs.createChain` instead (see the [Provisioning Configurations Guide](./service-mgt/provisioning-configs-guide.md))
- Requires a project context for organizational grouping

### Code

```typescript
const deploymentConfig = await client.deploymentConfigs.create({
  // Required fields
  projectId: project.id,                        // From Step 2
  deploymentChannelId: webChatChannel.id,      // From Step 6
  agentConfigurationId: agentConfig.id,        // From Step 5
  instructionConfigurationId: instructionConfig.id,  // From Step 3

  // Optional fields
  deploymentName: 'Customer Support Deployment',
  isActive: true  // Defaults to false
  // deploymentStatus and provisioningType are not create inputs; the status
  // ('pending', 'active', 'paused' or 'archived') is returned on the result
});

console.log(`Deployment Created: ${deploymentConfig.deploymentName}`);
console.log(`Deployment ID: ${deploymentConfig.id}`);
console.log(`Status: ${deploymentConfig.deploymentStatus}`);
console.log(`Active: ${deploymentConfig.isActive}`);
```

### Expected Output

```
Deployment Created: Customer Support Deployment
Deployment ID: k1l2m3n4o5
Status: pending
Active: true
```

---

## Step 8: Deploy Agent

**Objective**: Integrate the agent into your application or website.

### For Web Chat

After creating the deployment configuration, integrate the WIIL widget into your website using the `deploymentConfigId`:

#### HTML Integration

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Website</title>
</head>
<body>
  <!-- Your website content -->
  <h1>Welcome to ACME Corporation</h1>

  <!-- WIIL Widget - Add before closing </body> tag -->
  <div
    id="wiil-widget"
    data-config-id="k1l2m3n4o5"
    data-features="chat,voice"
  ></div>
  <script src="https://cdn.wiil.io/public/wiil-widget.js"></script>
  <script>WiilWidget.init();</script>
</body>
</html>
```

**Configuration Options:**

- `data-config-id`: Your deployment configuration ID from Step 7 (required)
- `data-features`: Comma-separated list of features to enable (e.g., "chat", "voice", "chat,voice")

#### React Integration

```tsx
import { useEffect } from 'react';

function App() {
  useEffect(() => {
    // Create widget container
    const widgetDiv = document.createElement('div');
    widgetDiv.id = 'wiil-widget';
    widgetDiv.setAttribute('data-config-id', 'k1l2m3n4o5');  // Your deployment config ID
    widgetDiv.setAttribute('data-features', 'chat,voice');
    document.body.appendChild(widgetDiv);

    // Load WIIL Widget script
    const script = document.createElement('script');
    script.src = 'https://cdn.wiil.io/public/wiil-widget.js';
    script.async = true;
    script.onload = () => {
      (window as any).WiilWidget.init();  // The widget script defines a global WiilWidget
    };
    document.body.appendChild(script);

    return () => {
      // Cleanup on unmount
      document.body.removeChild(widgetDiv);
      document.body.removeChild(script);
    };
  }, []);

  return (
    <div className="App">
      <h1>Welcome to ACME Corporation</h1>
      {/* Your app content */}
    </div>
  );
}
```

### For Telephony

No integration needed - customers can immediately call your configured phone number.

### For SMS

No integration needed - customers can text your configured SMS number.

---

## Step 9: Verify Deployment

**Objective**: Confirm your agent is live and functioning correctly.

### Code

```typescript
// Retrieve and verify deployment
const verifiedDeployment = await client.deploymentConfigs.get(deploymentConfig.id);
const verifiedChannel = await client.deploymentChannels.get(webChatChannel.id);

console.log('='.repeat(60));
console.log('DEPLOYMENT VERIFICATION');
console.log('='.repeat(60));

console.log('\nDeployment Status:');
console.log(`  Active: ${verifiedDeployment.isActive ? '✓ YES' : '✗ NO'}`);
console.log(`  Agent: ${verifiedDeployment.agentConfigurationId}`);
console.log(`  Instructions: ${verifiedDeployment.instructionConfigurationId}`);

console.log('\nChannel Status:');
console.log(`  Name: ${verifiedChannel.channelName}`);
console.log(`  Type: ${verifiedChannel.deploymentType}`);
console.log(`  Channel ID: ${verifiedChannel.id}`);

console.log('\n' + '='.repeat(60));
console.log('✓ DEPLOYMENT COMPLETE - Agent is LIVE!');
console.log('='.repeat(60));
```

### Expected Output

```
============================================================
DEPLOYMENT VERIFICATION
============================================================

Deployment Status:
  Active: ✓ YES
  Agent: a1b2c3d4e5
  Instructions: f6g7h8i9j0

Channel Status:
  Name: Website Live Chat
  Type: web
  Channel ID: p6q7r8s9t0

============================================================
✓ DEPLOYMENT COMPLETE - Agent is LIVE!
============================================================
```

### Testing Your Agent

1. **Visit your website** where you integrated the chat widget
2. **Start a conversation** with test queries:
   - "What are your business hours?"
   - "I need to book an appointment"
   - "Tell me about your products"
3. **Test escalation** by saying "I want to speak with a manager"
4. **Monitor in WIIL Console**:
   - Navigate to **Conversations** to see live interactions
   - View **Analytics** for performance metrics

---

## Next Steps

Congratulations! Your AI agent is now deployed and ready to handle customer conversations.

### 1. Monitor Performance

**WIIL Console → Analytics Dashboard**

Track key metrics:
- Conversation volume and trends
- Average conversation duration
- Customer satisfaction scores
- Escalation rate
- Response accuracy

### 2. Refine Instructions

Based on real conversations, update your instruction configuration:

```typescript
const updatedInstructions = await client.instructionConfigs.update({
  id: instructionConfig.id,
  instructions: '... improved instructions based on learnings ...',
  guardrails: '... updated safety constraints ...'
});
```

### 3. Enable Multi-Channel

Deploy the same agent across multiple channels. See the [Channels Guide](./channels/README.md) for detailed setup:

- **[Voice Channels](./channels/voice-channels.md)**: Phone call support
- **[SMS Channels](./channels/sms-channels.md)**: Text messaging support

### 4. Explore Advanced Features

- **Analytics**: Monitor conversation performance in WIIL Console
- **A/B Testing**: Test different instruction configurations
- **Custom Integrations**: Connect to your business systems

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

### Community
- **Discord**: Join our developer community
- **Blog**: Technical articles and best practices
- **Changelog**: Stay updated with new features

---

**Congratulations!** You've successfully deployed your first AI agent on the WIIL Platform. 🎉

Your agent is now handling customer conversations 24/7, helping your business scale customer support while maintaining quality interactions.

---

*Built with ❤️ by the WIIL team*
