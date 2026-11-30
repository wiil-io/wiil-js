# WIIL JavaScript SDK Examples

This directory contains comprehensive examples and guides for building AI-powered conversational services using the WIIL JavaScript SDK.

## Table of Contents

- [Getting Started](#getting-started)
- [Quick Start Guide](#quick-start-guide)
  - [Dynamic Agent Setup (Recommended)](#dynamic-agent-setup-recommended)
  - [Fundamental Configuration Setup (Traditional)](#fundamental-configuration-setup-traditional)
- [Core Guides](#core-guides)
  - [Channels](#channels)
  - [Service Management](#service-management)
- [Outbound Communications](#outbound-communications)
- [Business Service Guides](#business-service-guides)
- [Configuration Flow](#configuration-flow)
- [Best Practices](#best-practices)

---

## Getting Started

### Prerequisites

1. **WIIL Platform Account**
   - Sign up at [https://console.wiil.io](https://console.wiil.io)
   - Complete email verification

2. **API Key**
   - Navigate to **Settings** → **API Keys** in WIIL Console
   - Generate and securely store your API key

3. **Development Environment**
   - Node.js 16.x or higher
   - npm or yarn package manager

### Installation

```bash
npm install wiil-js
# or
yarn add wiil-js
```

### Environment Setup

Create a `.env` file in your project root:

```env
WIIL_API_KEY=your-api-key-here
```

**Security Note**: Never commit `.env` to version control. Add it to `.gitignore`.

---

## Quick Start Guide

### Dynamic Agent Setup (Recommended)

**File**: [dynamic-agent-setup-guide.md](./dynamic-agent-setup-guide.md)

**The fastest way to deploy AI agents** - single-call deployment instead of 7+ API calls.

This is the **recommended starting point** for most users. It covers:

- **Phone Agent** - Deploy a voice-capable AI agent with automatic phone provisioning
- **Web Agent** - Deploy a web chat widget with integration snippets
- **Chained Configuration** - STT (Speech-to-Text) and TTS (Text-to-Speech)
- **Role Templates** - Pre-configured agent personas
- **Business Capabilities** - Enable appointment booking, orders, reservations

```typescript
import { WiilClient } from 'wiil-js';
import { BusinessSupportServices } from 'wiil-core-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

// Deploy a phone agent in a single call (waits until setup completes)
const result = await client.dynamicPhoneAgent.create({
  assistantName: 'Sarah',
  language: 'en',
  isCustomVoice: false,
  capabilities: [BusinessSupportServices.APPOINTMENT_MANAGEMENT],
});
console.log('Phone number:', result.phoneNumber ?? 'pending');
```

Setup progress can also be checked later with `client.dynamicAgentStatus.get(id)` or `client.dynamicAgentStatus.poll(id)`.

[📖 Read the Dynamic Setup Guide](./dynamic-agent-setup-guide.md)

### Fundamental Configuration Setup (Traditional)

**File**: [fundamental-configuration-setup.md](./fundamental-configuration-setup.md)

**For fine-grained control** - complete walkthrough of the multi-step configuration process.

Choose this guide when you need:

- Custom instruction configurations with detailed guidelines
- Complex multi-agent deployments
- Advanced deployment channel configurations
- Granular control over each component

Setup steps:

1. Initialize Client & Verify Organization
2. Create or Select Project
3. Create Instruction Configuration (agent behavior)
4. Get AI Models from Support Model Registry
5. Create Agent Configuration (link instructions + model)
6. Create Deployment Channel (web, phone, SMS)
7. Create Deployment Configuration (link everything)
8. Deploy & Verify

[📖 Read the Full Guide](./fundamental-configuration-setup.md)

---

## Core Guides

### Channels

**Directory**: [channels/](./channels/)

Guides for setting up different communication channels:

- **[README.md](./channels/README.md)** - Channel overview and concepts
- **[Understanding Channels](./channels/understanding-channels.md)** - Channel types and architecture
- **[Phone Number Purchase](./channels/phone-purchase.md)** - Searching for and buying phone numbers
- **[Web Channels](./channels/web-channels.md)** - Web chat widget integration
- **[Voice Channels](./channels/voice-channels.md)** - Phone call integration
- **[SMS Channels](./channels/sms-channels.md)** - Text messaging integration
- **[Troubleshooting](./channels/troubleshooting.md)** - Common channel issues

### Service Management

**Directory**: [service-mgt/](./service-mgt/)

Reference guides for each configuration resource:

- **[Instruction Configurations](./service-mgt/instruction-configs-guide.md)** - Agent role, instructions and guardrails (`client.instructionConfigs`)
- **[Support Models](./service-mgt/support-models-guide.md)** - AI model registry and defaults (`client.supportModels`)
- **[Agent Configurations](./service-mgt/agent-configs-guide.md)** - Linking a model to instructions (`client.agentConfigs`)
- **[Knowledge Sources](./service-mgt/knowledge-sources-guide.md)** - Text and website knowledge for agents (`client.knowledgeSources`)
- **[Deployment Channels](./service-mgt/deployment-channels-guide.md)** - Web, call, SMS, social messaging and email channels (`client.deploymentChannels`)
- **[Deployment Configurations](./service-mgt/deployment-configs-guide.md)** - Direct and chained deployments (`client.deploymentConfigs`)
- **[Provisioning Configurations](./service-mgt/provisioning-configs-guide.md)** - STT → Agent → TTS chains (`client.provisioningConfigs`)
- **[Telephony Provider](./service-mgt/telephony-provider-guide.md)** - Number search, pricing and purchase (`client.telephonyProvider`)

---

## Outbound Communications

Send automated calls, emails, and SMS without infrastructure setup. No SMTP servers, no SMS gateway contracts, no telephony stacks — the platform handles all provider complexity.

### Outbound Communications Guide (Comprehensive)

**File**: [outbound-communications-guide.md](./outbound-communications-guide.md)

Full documentation for production notification systems:

- Templates — Create once, use everywhere. Marketing updates copy without deploys.
- Email — Transactional and marketing emails with template support
- SMS — Text messages with delivery tracking
- Voice Calls — AI-powered outbound calls with scheduling
- Architecture — What the platform abstracts away
- Status tracking, best practices, troubleshooting

```typescript
import { ScheduleType } from 'wiil-core-js';

// One SDK, three channels
await client.outboundEmails.create({ to: [{ email }], subject, bodyHtml, templateId, variables });
await client.outboundSms.create({ to, body, templateId, variables });
await client.outboundCalls.create({ to, agentConfigurationId, scheduleType: ScheduleType.IMMEDIATE });
```

Each resource also offers `createBatch` (up to 50 requests per call). For messaging and OTT connection settings outside `WiilClient`, the SDK also exports `WiilService` (`service.messaging.requestCall` / `sendSms` / `sendEmail`, and `service.ott`).

[📖 Read the Full Guide](./outbound-communications-guide.md)

### Messaging Guide (Quick Start)

**File**: [messaging-guide.md](./messaging-guide.md)

Quick-start guide to send your first notification in minutes:

- Send SMS, email, and calls with minimal setup
- Template basics
- Complete appointment notification example

[📖 Read the Quick Start](./messaging-guide.md)

---

## Business Service Guides

**Directory**: [business-services/](./business-services/)

Guides for managing business operations and customer transactions:

### Services & Appointments

**File**: [services-and-appointments-guide.md](./business-services/services-and-appointments-guide.md)

Manage professional services and appointment bookings:

- Service configuration (haircuts, consultations, etc.)
- Appointment scheduling and management
- Calendar integration
- Status tracking

### Menus & Orders

**File**: [menus-and-orders-guide.md](./business-services/menus-and-orders-guide.md)

Restaurant and food service management:

- Menu categories and items
- Nutritional information and allergens
- Order creation and tracking (dine-in, takeout, delivery)
- Order status management

### Products & Orders

**File**: [products-and-orders-guide.md](./business-services/products-and-orders-guide.md)

Retail product and order management:

- Product catalogs and categories
- Inventory tracking (SKU, barcode, stock levels)
- Product orders and fulfillment
- Shipping and tracking

### Reservations

**File**: [reservations-guide.md](./business-services/reservations-guide.md)

Resource reservation management:

- Reservation resources (tables, rooms, rentals)
- Room rate plans, resource bindings, and date-specific rate/inventory calendars
- Room reservation groups and member replacement
- Named room occupants and customer occupancy history
- Customer reservations and bookings
- Capacity management
- Calendar sync

### Property Management

**File**: [property-management-guide.md](./business-services/property-management-guide.md)

Real estate property and inquiry management:

- Property categories and listings
- Property addresses and verification
- Listing types (sale, rent, both)
- Customer inquiries and lead tracking
- Viewing scheduling and follow-ups

---

## Configuration Flow

Understanding how configurations relate to each other:

```text
Organization
    │
    └─→ Project (e.g., "Customer Support")
           │
           ├─→ Instruction Configuration
           │   └─→ Defines: Role, behavior, guidelines, guardrails
           │
           ├─→ Support Models (from registry)
           │   └─→ Available AI models from various providers
           │
           ├─→ Agent Configuration
           │   └─→ Links: Model + Instructions
           │
           ├─→ Deployment Channel
           │   └─→ Defines: Channel type (web, calls, sms, social-messaging, email, mobile-app)
           │
           └─→ Deployment Configuration
               └─→ Links: Agent + Instructions + Channel → Live Agent
```

### Setup Order

Follow this chronological order for initial setup:

1. **Initialize Client** → Verify Organization
2. **Create/Select Project** → Organizational grouping
3. **Create Instruction Configuration** → Agent behavior (required first)
4. **Get Support Models** → Choose AI model
5. **Create Agent Configuration** → Link instructions + model
6. **Create Deployment Channel** → Communication method (required first)
7. **Create Deployment Configuration** → Link agent + channel
8. **Deploy & Integrate** → Add to your application

---

## Best Practices

### 1. Instruction Configuration

**Be Specific and Comprehensive:**

```typescript
const instructions = await client.instructionConfigs.create({
  instructionName: 'customer-support-agent',
  role: 'Customer Support Specialist',
  introductionMessage: 'Hello! How can I help you today?',

  // Detailed behavior guidelines
  instructions: `
    Your role and responsibilities:
    - Greet customers warmly and professionally
    - Answer questions about products and services
    - Help with bookings and reservations
    - Escalate complex issues appropriately

    Communication style:
    - Professional yet friendly
    - Clear and concise
    - Patient and empathetic
  `,

  // Safety and compliance
  guardrails: `
    Data Privacy:
    - Never share sensitive information
    - Follow GDPR regulations

    Escalation Triggers:
    - Customer requests human agent
    - Keywords: complaint, refund, legal
  `
});
```

### 2. Error Handling

Always implement comprehensive error handling:

```typescript
import {
  WiilAPIError,
  WiilValidationError,
  WiilNetworkError
} from 'wiil-js';

try {
  const deployment = await client.deploymentConfigs.create({
    // ... configuration
  });
} catch (error) {
  if (error instanceof WiilValidationError) {
    console.error('Invalid configuration:', error.details);
  } else if (error instanceof WiilAPIError) {
    console.error(`API Error ${error.statusCode}:`, error.message);
  } else if (error instanceof WiilNetworkError) {
    console.error('Network error. Check your connection.');
  }
}
```

### 3. Model Selection

Choose the right model for your use case:

```typescript
import { SupportedProprietor } from 'wiil-core-js';

// For conversational AI (text, voice, vision)
const defaultModel = await client.supportModels.getDefaultMultiMode();
if (!defaultModel) throw new Error('No default multi-mode model available');

// For specific providers
const geminiModel = await client.supportModels.getByProprietorAndProviderModelId(
  SupportedProprietor.GOOGLE,
  'gemini-2.0-flash-exp'
);

// For voice applications
const ttsModel = await client.supportModels.getDefaultTTS();
const sttModel = await client.supportModels.getDefaultSTT();

// All lookups above return WiilSupportModel | null; list() is paginated
const { data: allModels } = await client.supportModels.list();
```

### 4. Channel Configuration

**Web Chat:**

```typescript
import { DeploymentType, OttCommunicationType } from 'wiil-core-js';

const webChannel = await client.deploymentChannels.create({
  channelName: 'Website Live Chat',
  deploymentType: DeploymentType.WEB,
  channelIdentifier: 'https://example.com',  // website URL where the widget runs
  recordingEnabled: true,
  configuration: {
    communicationType: OttCommunicationType.TEXT,  // TEXT, VOICE, or UNIFIED (default)
    widgetConfiguration: {
      position: 'right',  // left or right
      theme: 'light'      // light, dark, or custom (custom applies customTheme)
    }
  }
});
```

**Voice (Phone):**

```typescript
const voiceChannel = await client.deploymentChannels.create({
  channelName: 'Support Hotline',
  deploymentType: DeploymentType.CALLS,
  channelIdentifier: '+15551234567',
  recordingEnabled: true,
  configuration: {
    phoneConfigurationId: 'phone_config_123',  // from a purchased number
    hasForwardingEnabled: false
  }
});
```

Other channel types: `DeploymentType.SMS` (same configuration as calls), `DeploymentType.SOCIAL_MESSAGING` (e.g. WhatsApp, Telegram), `DeploymentType.EMAIL` and `DeploymentType.MOBILE`. See the [Deployment Channels Guide](./service-mgt/deployment-channels-guide.md).

### 5. Business Services Integration

When building transactional agents, configure business services:

```typescript
// Service appointments
const service = await client.businessServices.create({
  name: 'Hair Styling',
  description: 'Professional hair styling service',
  duration: 60,
  basePrice: 75.00,
});

// Menu items (requires variants)
const menuItem = await client.menus.createItem({
  name: 'Cheeseburger',
  categoryId: 'category_main',
  variants: [{ name: 'Regular', price: 12.99, isDefault: true, isActive: true, isAvailable: true }],
});

// Products (requires a base price and at least one variant)
const product = await client.products.create({
  name: 'Wireless Mouse',
  categoryId: 'category_electronics',
  price: 29.99,  // variants without their own price inherit it
  isAlcoholic: false,
  variants: [{ axisValues: {}, isDefault: true, isActive: true }],
});

// Table reservations: a floor plan (add sections and tables with floorPlans.createDefinition)
const floorPlan = await client.floorPlans.create({
  name: 'Main Dining',
  description: 'Main dining room',
  canvasDimensions: { width: 1200, height: 800 },
  capacity: 40,
});
```

---

## Monitoring and Analytics

After deployment, monitor your agent's performance in the WIIL Console:

### WIIL Console Dashboards

- Navigate to **Analytics** → **Conversations**
- View real-time conversation logs
- Track performance metrics
- Export data for analysis

---

## Integration Examples

### HTML Web Chat Widget

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My Website</title>
</head>
<body>
  <h1>Welcome to ACME Corporation</h1>

  <!-- WIIL Widget -->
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

### React Integration

```tsx
import { useEffect } from 'react';

declare global {
  interface Window {
    WiilWidget: { init: () => void };
  }
}

function App() {
  useEffect(() => {
    const widgetDiv = document.createElement('div');
    widgetDiv.id = 'wiil-widget';
    widgetDiv.setAttribute('data-config-id', 'your-deployment-config-id');
    widgetDiv.setAttribute('data-features', 'chat,voice');
    document.body.appendChild(widgetDiv);

    const script = document.createElement('script');
    script.src = 'https://cdn.wiil.io/public/wiil-widget.js';
    script.async = true;
    script.onload = () => window.WiilWidget.init();
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(widgetDiv);
      document.body.removeChild(script);
    };
  }, []);

  return <div className="App">Your content</div>;
}
```

---

## Troubleshooting

### Common Issues

#### Problem: API Key Authentication Failed

```text
Error: 401 Unauthorized
```

**Solution**: Verify your API key is correct and active in WIIL Console.

#### Problem: Deployment Not Active

```text
Error: Deployment configuration is not active
```

**Solution**: Ensure `isActive: true` when creating deployment configuration.

#### Problem: Widget Not Appearing

```text
Widget script loaded but no UI visible
```

**Solution**:

- Check `data-config-id` matches your deployment
- Verify the deployment's `deploymentStatus` is `active` in console
- Check browser console for errors

For channel-specific issues, see [Channel Troubleshooting Guide](./channels/troubleshooting.md).

---

## Support & Resources

### Documentation

- **Platform Docs**: [https://docs.wiil.io](https://docs.wiil.io)
- **API Reference**: [https://docs.wiil.io/developer/api-reference](https://docs.wiil.io/developer/api-reference)
- **SDK Reference**: [https://github.com/wiil-io/wiil-js](https://github.com/wiil-io/wiil-js)

### Support Channels

- **Email**: [dev-support@wiil.io](mailto:dev-support@wiil.io)
- **Console**: [https://console.wiil.io](https://console.wiil.io)
- **GitHub Issues**: [https://github.com/wiil-io/wiil-js/issues](https://github.com/wiil-io/wiil-js/issues)

### Community

- **Discord**: Join our developer community
- **Blog**: Technical articles and best practices
- **Changelog**: Stay updated with new features

---

## Contributing

Found an issue or want to add a new example? Please submit a pull request or open an issue on GitHub.

---

## Ready to Get Started?

Begin with the [Dynamic Agent Setup Guide](./dynamic-agent-setup-guide.md) to deploy your first AI agent in a single API call! 🚀

For fine-grained control, see the [Fundamental Configuration Setup Guide](./fundamental-configuration-setup.md).

---

*Built with ❤️ by the WIIL team*
