# Deployment Channels Guide

This guide covers creating and managing deployment channels using the WIIL Platform JS SDK. Deployment channels define the communication endpoints (phone numbers, web URLs, mobile apps, social messaging accounts, email addresses) through which AI agents are accessible.

## Quick Start

```typescript
import { WiilClient } from 'wiil-js';
import { DeploymentType, OttCommunicationType } from 'wiil-core-js';

const client = new WiilClient({
  apiKey: 'your-api-key',
});

// Create a web deployment channel
const channel = await client.deploymentChannels.create({
  channelIdentifier: 'https://example.com',
  deploymentType: DeploymentType.WEB,
  channelName: 'Main Website Chat',
  recordingEnabled: true,
  configuration: {
    communicationType: OttCommunicationType.UNIFIED,
    widgetConfiguration: {
      position: 'right',
      theme: 'custom',
      customTheme: {
        primaryColor: '#007bff',
      },
    },
  },
});

console.log('Channel created:', channel.id);
```

## Architecture Overview

Deployment channels define the single communication endpoint through which a deployment is accessible:

- **1:1 Relationship**: Each Deployment Configuration has exactly one Deployment Channel
- **Multi-Channel Pattern**: To expose an agent through multiple channels (phone + web), create separate Deployment Configurations
- **Channel Types**: Phone (calls/SMS), Web (chat widget), Mobile (native apps), Social messaging (WhatsApp, Telegram, Messenger, Instagram DM), Email

## Enums

All enums are imported from `wiil-core-js`.

### DeploymentType

```typescript
enum DeploymentType {
  CALLS = 'calls',                       // Voice phone calls
  SMS = 'sms',                           // SMS text messaging
  WEB = 'web',                           // Browser-based chat widget
  MOBILE = 'mobile-app',                 // Native mobile applications
  SOCIAL_MESSAGING = 'social-messaging', // WhatsApp, Telegram, Messenger, Instagram DM
  EMAIL = 'email'                        // Email
}
```

### DeploymentStatus

```typescript
enum DeploymentStatus {
  PENDING = 'pending',   // Created but not yet activated
  ACTIVE = 'active',     // Operational
  PAUSED = 'paused',     // Temporarily suspended
  ARCHIVED = 'archived'  // Decommissioned
}
```

### SocialChannelType and SocialMessagingChannelMode

```typescript
enum SocialChannelType {
  TELEGRAM = 'TELEGRAM',
  WHATSAPP = 'WHATSAPP',
  FACEBOOK_MESSENGER = 'FACEBOOK_MESSENGER',
  INSTAGRAM_DM = 'INSTAGRAM_DM'
}

enum SocialMessagingChannelMode {
  MESSAGING = 'messaging', // Text messaging (default)
  VOICE = 'voice',         // WhatsApp only
  UNIFIED = 'unified'      // WhatsApp only
}
```

## Deployment Channel Schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| channelIdentifier | string | Yes | Phone number (calls/SMS), website URL (web), app identifier (mobile), provider channel identifier (social messaging) or email address (email) |
| deploymentType | DeploymentType | Yes | Channel type (CALLS, SMS, WEB, MOBILE, SOCIAL_MESSAGING, EMAIL) |
| channelName | string | No | Human-readable name |
| recordingEnabled | boolean | No | Record interactions (default: true) |
| configuration | object | Yes | Type-specific configuration (validated against the deployment type) |
| isSystemChannel | boolean | Read-only | Whether this is a system-generated channel that cannot be deleted |
| allowedOrigins | string[] | Read-only | Web channels only: additional origins the widget may run on |

### Channel Configuration by Type

**Phone Channels (CALLS/SMS)**:
```typescript
{
  phoneConfigurationId: string,             // Reference to PhoneConfiguration resource
  hasForwardingEnabled?: boolean,           // Default: false
  forwardingPhoneNumber?: string | null     // E.164 number to forward calls to
}
```

**Web Channels**:
```typescript
{
  communicationType?: OttCommunicationType, // 'text' | 'voice' | 'unified' (default: 'unified')
  customCssUrl?: string | null,             // URL of a custom CSS file for the widget
  widgetConfiguration?: {
    position?: 'left' | 'right',            // Default: 'right'
    theme?: 'light' | 'dark' | 'custom' | null,
    customTheme?: Record<string, string>    // Applied only when theme is 'custom'
  }
}
```

**Mobile Channels**:
```typescript
{
  packageName?: string,                     // Default: ''
  platform?: 'ios' | 'android'              // MobilePlatform, default: 'ios'
}
```

**Social Messaging Channels**:
```typescript
{
  socialMessagingConfigurationId: string,   // Social messaging provider configuration ID
  channelType: SocialChannelType,
  channelMode?: SocialMessagingChannelMode  // Default: 'messaging'; 'voice'/'unified' only for WhatsApp
}
```

**Email Channels**:
```typescript
{
  emailConfigurationId: string              // Email provider configuration ID
}
```

The SDK has no resource for creating social messaging or email provider configurations; reference an ID that already exists in your organization.

## CRUD Operations

### Create Deployment Channel

```typescript
// Web Channel
const webChannel = await client.deploymentChannels.create({
  channelIdentifier: 'https://example.com',
  deploymentType: DeploymentType.WEB,
  channelName: 'Website Chat Widget',
  recordingEnabled: true,
  configuration: {
    communicationType: OttCommunicationType.UNIFIED,
    widgetConfiguration: {
      position: 'right',
      theme: 'custom',
      customTheme: { primaryColor: '#0066cc' },
    },
  },
});

console.log('Web channel created:', webChannel.id);
```

### Get Deployment Channel

```typescript
// Get by ID
const channel = await client.deploymentChannels.get('channel_123');
console.log('Channel name:', channel.channelName);
console.log('Channel type:', channel.deploymentType);

// Get by identifier and type
const webChannel = await client.deploymentChannels.getByIdentifier(
  'https://example.com',
  DeploymentType.WEB
);
console.log('Found channel:', webChannel.id);
```

### List Deployment Channels

```typescript
// List all channels
const result = await client.deploymentChannels.list({
  page: 1,
  pageSize: 20,
});

console.log('Total channels:', result.meta.totalCount);
result.data.forEach(channel => {
  console.log(`- ${channel.channelName} (${channel.deploymentType})`);
});

// List by type
const webChannels = await client.deploymentChannels.listByType(
  DeploymentType.WEB,
  { page: 1, pageSize: 20 }
);

console.log('Web channels:', webChannels.data.length);
```

### Update Deployment Channel

```typescript
const updated = await client.deploymentChannels.update({
  id: 'channel_123',
  channelName: 'Updated Channel Name',
  recordingEnabled: false,
});

console.log('Updated channel:', updated.channelName);
```

### Delete Deployment Channel

```typescript
// Delete without sending the deletePhoneConfig flag
const deleted = await client.deploymentChannels.delete('channel_123');

// Delete and request deletion of the associated phone configuration
const deletedWithPhone = await client.deploymentChannels.delete('channel_123', {
  deletePhoneConfig: true,
});

if (deleted) {
  console.log('Channel deleted successfully');
}
```

The SDK adds `deletePhoneConfig=true` to the request only when you pass `deletePhoneConfig: true`. If you omit the option or pass `false`, no flag is sent and the server decides. Note that the `wiil-core-js` deletion request schema (`DeploymentChannelDeletionRequestSchema`) defaults `deletePhoneConfig` to `true`, so do not assume that omitting the option keeps the phone configuration.

## Channel Type Examples

### Web Chat Widget

```typescript
const webChannel = await client.deploymentChannels.create({
  channelIdentifier: 'https://support.example.com',
  deploymentType: DeploymentType.WEB,
  channelName: 'Support Portal Chat',
  recordingEnabled: true,
  configuration: {
    communicationType: OttCommunicationType.UNIFIED,
    customCssUrl: 'https://support.example.com/css/widget.css',
    widgetConfiguration: {
      position: 'right',
      theme: 'custom',
      customTheme: {
        primaryColor: '#4CAF50',
        fontFamily: 'Arial, sans-serif',
      },
    },
  },
});
```

### Phone Call Channel

```typescript
// First, ensure you have a phone configuration
const phoneChannel = await client.deploymentChannels.create({
  channelIdentifier: '+12025551234',
  deploymentType: DeploymentType.CALLS,
  channelName: 'Customer Support Line',
  recordingEnabled: true,
  configuration: {
    phoneConfigurationId: 'phone_config_123',
    hasForwardingEnabled: true,
    forwardingPhoneNumber: '+12025559876',
  },
});
```

### SMS Channel

```typescript
const smsChannel = await client.deploymentChannels.create({
  channelIdentifier: '+12025551234',
  deploymentType: DeploymentType.SMS,
  channelName: 'SMS Support',
  recordingEnabled: true,
  configuration: {
    phoneConfigurationId: 'phone_config_123',
  },
});
```

### Social Messaging Channel

```typescript
import { SocialChannelType, SocialMessagingChannelMode } from 'wiil-core-js';

const whatsappChannel = await client.deploymentChannels.create({
  channelIdentifier: '+12025551234', // WhatsApp business number
  deploymentType: DeploymentType.SOCIAL_MESSAGING,
  channelName: 'WhatsApp Support',
  configuration: {
    socialMessagingConfigurationId: 'social_config_123',
    channelType: SocialChannelType.WHATSAPP,
    channelMode: SocialMessagingChannelMode.MESSAGING,
  },
});
```

### Email Channel

```typescript
const emailChannel = await client.deploymentChannels.create({
  channelIdentifier: 'support@example.com',
  deploymentType: DeploymentType.EMAIL,
  channelName: 'Email Support',
  configuration: {
    emailConfigurationId: 'email_config_123',
  },
});
```

## Complete Example

Full workflow demonstrating deployment channel lifecycle:

```typescript
import { WiilClient } from 'wiil-js';
import { DeploymentType, OttCommunicationType } from 'wiil-core-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!,
});

async function manageDeploymentChannels() {
  // 1. Create a web deployment channel
  const webChannel = await client.deploymentChannels.create({
    channelIdentifier: `https://test-${Date.now()}.example.com`,
    deploymentType: DeploymentType.WEB,
    channelName: 'Test Web Channel',
    recordingEnabled: true,
    configuration: {
      communicationType: OttCommunicationType.UNIFIED,
      widgetConfiguration: {
        position: 'right',
        theme: 'custom',
        customTheme: { primaryColor: '#007bff' },
      },
    },
  });

  console.log('Channel created:', webChannel.id);

  // 2. Retrieve channel by ID
  const retrieved = await client.deploymentChannels.get(webChannel.id);
  console.log('Retrieved channel:', retrieved.channelName);

  // 3. List all web channels
  const webChannels = await client.deploymentChannels.listByType(DeploymentType.WEB);
  console.log('Total web channels:', webChannels.meta.totalCount);

  // 4. Update channel configuration
  const updated = await client.deploymentChannels.update({
    id: webChannel.id,
    channelName: 'Updated Test Channel',
    recordingEnabled: false,
  });

  console.log('Updated channel name:', updated.channelName);
  console.log('Recording enabled:', updated.recordingEnabled);

  // 5. Find channel by identifier
  const found = await client.deploymentChannels.getByIdentifier(
    webChannel.channelIdentifier,
    DeploymentType.WEB
  );
  console.log('Found by identifier:', found.id);

  // 6. Clean up
  await client.deploymentChannels.delete(webChannel.id);
  console.log('Channel deleted');
}

manageDeploymentChannels().catch(console.error);
```

## Best Practices

1. **Use descriptive channel names** - Channel names appear in administrative interfaces. Use clear names that indicate the channel's purpose.

2. **Enable recording for compliance** - Keep recording enabled unless there's a specific reason to disable it. Recordings help with quality assurance and compliance.

3. **Match channel identifier format to type** - Use E.164 format for phone numbers (+12025551234), full URLs for web channels, package names for mobile, the provider's identifier for social messaging, and a valid email address for email.

4. **One channel per deployment** - Each deployment configuration has exactly one channel. Create separate deployments for multi-channel agents.

5. **Use listByType for filtering** - When you need channels of a specific type, use `listByType()` for better performance.

## Troubleshooting

### Invalid Channel Identifier

**Error:**
```
WiilValidationError: Request validation failed
```

`error.details` holds the Zod issues, for example: `Invalid channel configuration for deployment type 'web': Invalid website URL format`.

**Solution:**
Ensure the identifier matches the expected format for the deployment type:

```typescript
// Web channels: website URL (protocol optional)
channelIdentifier: 'https://example.com'  // Correct
channelIdentifier: 'example.com'          // Also passes validation
channelIdentifier: 'my-website'           // Fails: no domain suffix

// Phone channels: E.164 recommended
channelIdentifier: '+12025551234'         // Correct
channelIdentifier: '202-555-1234'         // Also passes validation
channelIdentifier: 'support-line'         // Fails: not a phone number

// Email channels: email address
channelIdentifier: 'support@example.com'  // Correct
```

Use one format consistently, since `getByIdentifier()` looks a channel up by the identifier you pass.

### Missing Phone Configuration

**Error:**
```
WiilAPIError: Phone configuration not found
```

**Solution:**
Create or reference a valid phone configuration before creating phone/SMS channels:

```typescript
// Ensure phone config exists
const phoneConfigs = await client.phoneConfigs.list();
const phoneConfigId = phoneConfigs.data[0]?.id;

if (!phoneConfigId) {
  throw new Error('No phone configuration available');
}

const channel = await client.deploymentChannels.create({
  channelIdentifier: '+12025551234',
  deploymentType: DeploymentType.CALLS,
  configuration: {
    phoneConfigurationId: phoneConfigId,  // Must be valid
  },
});
```

### Channel Already Exists

**Error:**
```
WiilAPIError: Channel identifier already in use
```

**Solution:**
Channel identifiers must be unique per deployment type. Check for existing channels first:

```typescript
import { WiilAPIError } from 'wiil-js';

try {
  const existing = await client.deploymentChannels.getByIdentifier(
    'https://example.com',
    DeploymentType.WEB
  );
  console.log('Channel already exists:', existing.id);
} catch (error) {
  if (!(error instanceof WiilAPIError)) throw error;

  // Channel doesn't exist, safe to create
  const newChannel = await client.deploymentChannels.create({
    channelIdentifier: 'https://example.com',
    deploymentType: DeploymentType.WEB,
    configuration: { communicationType: OttCommunicationType.UNIFIED },
  });
}
```
