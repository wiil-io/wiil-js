# Deployment Channels Guides

Welcome to the WIIL Platform Deployment Channels documentation. This directory contains focused guides for each channel type.

## Quick Navigation

### 📚 Core Concepts
- **[Understanding Deployment Channels](./understanding-channels.md)** - What channels are and how they work

### 📞 Telephony Channels
- **[Phone Number Purchase Guide](./phone-purchase.md)** - How to buy phone numbers
- **[Voice Call Channels](./voice-channels.md)** - Setting up call channels
- **[SMS Channels](./sms-channels.md)** - Setting up SMS messaging

### 🌐 Web Channels
- **[Web Chat Widget Guide](./web-channels.md)** - Browser-based chat setup
- **[Widget Configuration](./web-channels.md#widget-configuration)** - Position, theme and custom CSS

### 🔧 Management
- **[Troubleshooting](./troubleshooting.md)** - Common issues and solutions
- **[Deployment Channels Reference](../service-mgt/deployment-channels-guide.md)** - Get, update, list and delete channels
- **[Telephony Provider Reference](../service-mgt/telephony-provider-guide.md)** - Search, pricing and purchase status

---

## Quick Start Examples

### Deploy Voice Agent (5 minutes)
```typescript
import { WiilClient } from 'wiil-js';
import { PhonePurchaseStatus } from 'wiil-core-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

// 1. Purchase phone number (purchase() waits until the purchase finishes)
const purchase = await client.telephonyProvider.purchase({
  phoneNumber: '+12125551234',
  friendlyName: 'Support Line' // Optional
});

if (purchase.status !== PhonePurchaseStatus.COMPLETED) {
  throw new Error(`Purchase ${purchase.status}: ${purchase.statusDetails ?? 'no details'}`);
}

// 2. Get phone config with the auto-created channel IDs
const phoneConfig = await client.phoneConfigs.getByPhoneNumber('+12125551234');

if (!phoneConfig.voiceChannelId) {
  throw new Error('No voice channel on this phone number');
}

// 3. Create deployment
await client.deploymentConfigs.create({
  projectId: 'YOUR_PROJECT_ID',
  deploymentChannelId: phoneConfig.voiceChannelId,
  agentConfigurationId: 'YOUR_AGENT_ID',
  instructionConfigurationId: 'YOUR_INSTRUCTION_ID',
  deploymentName: 'Voice Support',
  isActive: true
});
```

### Deploy Web Chat Agent (2 minutes)
```typescript
import { WiilClient } from 'wiil-js';
import { DeploymentType, OttCommunicationType } from 'wiil-core-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

// 1. Create web channel
const webChannel = await client.deploymentChannels.create({
  deploymentType: DeploymentType.WEB,
  channelName: 'Website Chat',
  channelIdentifier: 'https://example.com',
  recordingEnabled: true,
  configuration: {
    communicationType: OttCommunicationType.UNIFIED,
    widgetConfiguration: {
      position: 'right'
    }
  }
});

// 2. Create deployment
const deployment = await client.deploymentConfigs.create({
  projectId: 'YOUR_PROJECT_ID',
  deploymentChannelId: webChannel.id,
  agentConfigurationId: 'YOUR_AGENT_ID',
  instructionConfigurationId: 'YOUR_INSTRUCTION_ID',
  deploymentName: 'Web Chat',
  isActive: true
});

// 3. Add to your website
console.log(`Add this to your HTML:
<div id="wiil-widget" data-config-id="${deployment.id}" data-features="chat,voice"></div>
<script src="https://cdn.wiil.io/public/wiil-widget.js"></script>
<script>WiilWidget.init();</script>
`);
```

---

## Channel Types Overview

| Type | Value | Description | Setup Time | Use Case |
|------|-------|-------------|------------|----------|
| **CALLS** | `'calls'` | Voice telephony | A few minutes | Phone support, sales calls |
| **SMS** | `'sms'` | Text messaging | A few minutes | SMS notifications, support |
| **WEB** | `'web'` | Chat widget | ~2 minutes | Website chat, help center |
| **MOBILE** | `'mobile-app'` | Native apps | Varies | iOS/Android apps |
| **SOCIAL_MESSAGING** | `'social-messaging'` | WhatsApp, Telegram, Messenger, Instagram DM | Varies | Social messaging support |
| **EMAIL** | `'email'` | Email | Varies | Email support |

Use the `DeploymentType` enum from `wiil-core-js` rather than string literals.

---

## Support & Resources

- **Documentation**: [https://docs.wiil.io](https://docs.wiil.io)
- **API Reference**: [https://docs.wiil.io/developer/api-reference](https://docs.wiil.io/developer/api-reference)
- **Email Support**: [dev-support@wiil.io](mailto:dev-support@wiil.io)
- **Console**: [https://console.wiil.io](https://console.wiil.io)

---

*Built with ❤️ by the WIIL team*
