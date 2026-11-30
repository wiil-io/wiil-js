# Understanding Deployment Channels

**Learn the fundamentals of deployment channels on the WIIL Platform**

---

## What are Deployment Channels?

**Deployment Channels** define the communication medium through which your AI agent interacts with customers. Think of them as the "phone number" or "website" where conversations happen.

### Key Concepts

#### 1:1 Relationship
- Each Deployment Configuration has **exactly one** Deployment Channel
- One agent deployment = One communication channel

#### Multi-Channel Strategy
To expose an agent across multiple channels:
- Create **separate** Deployment Configurations for each channel
- Reuse the same Agent and Instruction configurations
- Each deployment gets its own channel

### Example Architecture

```
Organization
  └── Project: Customer Support
       ├── Deployment #1: Voice Support
       │    ├── Agent Config (shared)
       │    ├── Instruction Config (shared)
       │    └── Channel: Phone +12125551234 (CALLS)
       │
       ├── Deployment #2: SMS Support
       │    ├── Agent Config (same agent)
       │    ├── Instruction Config (same instructions)
       │    └── Channel: Phone +12125551234 (SMS)
       │
       └── Deployment #3: Web Chat
            ├── Agent Config (same agent)
            ├── Instruction Config (same instructions)
            └── Channel: https://example.com (WEB)
```

---

## Channel Types

### CALLS - Voice Telephony ✅
**Automatic creation** when you purchase a phone number

- **Purpose**: Voice conversations via phone calls
- **Channel Identifier**: Phone number (E.164 format)
- **Setup Time**: A few minutes (`telephonyProvider.purchase()` waits up to 2 minutes for the purchase to finish)

**Example**:
```typescript
// Phone number: +12125551234
// Channel type: DeploymentType.CALLS ('calls')
// Identifier: "+12125551234"
```

### SMS - Text Messaging ✅
**Automatic creation** when you purchase a phone number

- **Purpose**: Text-based messaging via SMS
- **Channel Identifier**: Phone number (E.164 format)
- **Setup Time**: A few minutes (`telephonyProvider.purchase()` waits up to 2 minutes for the purchase to finish)

**Example**:
```typescript
// Phone number: +12125551234
// Channel type: DeploymentType.SMS ('sms')
// Identifier: "+12125551234"
```

### WEB - Chat Widget ✅
**Manual creation** via SDK

- **Purpose**: Browser-based chat and voice
- **Channel Identifier**: Website URL (must be a valid URL, e.g. `https://example.com` or `localhost:3000`)
- **Setup Time**: ~2 minutes

**Example**:
```typescript
// Website: https://example.com
// Channel type: DeploymentType.WEB ('web')
// Identifier: "https://example.com"
```

### MOBILE - Native Apps
**Manual creation** via SDK

- **Purpose**: iOS and Android app integration
- **Channel Identifier**: App package/bundle ID
- **Channel type**: `DeploymentType.MOBILE` (`'mobile-app'`)

### SOCIAL_MESSAGING - Social Messaging
**Manual creation** via SDK

- **Purpose**: Conversations on WhatsApp, Telegram, Facebook Messenger or Instagram DM
- **Channel Identifier**: Provider-specific ID (e.g. WhatsApp business number, Telegram bot username)
- **Channel type**: `DeploymentType.SOCIAL_MESSAGING` (`'social-messaging'`); the provider is set by `SocialChannelType` in the configuration

### EMAIL - Email
**Manual creation** via SDK

- **Purpose**: Email conversations
- **Channel Identifier**: Email address (e.g. `support@example.com`)
- **Channel type**: `DeploymentType.EMAIL` (`'email'`)

---

## Channel Identifier

Each channel has a unique identifier based on its type:

| Channel Type | Identifier Format | Example |
|-------------|-------------------|---------|
| CALLS (`'calls'`) | E.164 phone number | `+12125551234` |
| SMS (`'sms'`) | E.164 phone number | `+12125551234` |
| WEB (`'web'`) | Website URL | `https://example.com` |
| MOBILE (`'mobile-app'`) | Package/Bundle ID | `com.example.app` |
| SOCIAL_MESSAGING (`'social-messaging'`) | Provider channel ID | `+12125551234` (WhatsApp) |
| EMAIL (`'email'`) | Email address | `support@example.com` |

---

## Telephony vs Web Channels

### Telephony Channels (CALLS & SMS)

**Automatic Creation**:
- Purchase a phone number → Get 2 channels automatically
- No need to create CALLS/SMS channels yourself
- Managed through PhoneConfiguration (`voiceChannelId` / `smsChannelId`, which can be `null`)

**Workflow**:
```
1. Purchase phone number
   ↓
2. System creates:
   - PhoneConfiguration
   - Voice Channel (CALLS)
   - SMS Channel (SMS)
   ↓
3. Retrieve channel IDs from PhoneConfiguration
   ↓
4. Create deployments using channel IDs
```

### Web Channels (and other non-telephony channels)

**Manual Creation**:
- Create channel directly via SDK
- Full control over configuration
- Instant availability

**Workflow**:
```
1. Create web channel with SDK
   ↓
2. Get channel ID
   ↓
3. Create deployment using channel ID
   ↓
4. Integrate widget on website
```

---

## Channel Configuration

Each channel type has specific configuration options:

### Phone Channel Config (CALLS and SMS)
```typescript
{
  phoneConfigurationId: string,             // Required. Links to PhoneConfiguration
  hasForwardingEnabled?: boolean,           // Enable call forwarding (default: false)
  forwardingPhoneNumber?: string | null     // E.164 number to forward calls to
}
```

### Web Channel Config
```typescript
{
  communicationType?: 'text' | 'voice' | 'unified',  // OttCommunicationType (default: 'unified')
  customCssUrl?: string | null,                       // URL of a custom stylesheet for the widget
  widgetConfiguration?: {
    position?: 'left' | 'right',                      // default: 'right'
    theme?: 'light' | 'dark' | 'custom' | null,
    customTheme?: Record<string, string>              // Applied only when theme is 'custom'
  }
}
// Web channels also expose allowedOrigins (extra origins the widget may run on).
// It is read-only: you cannot set it when creating or updating a channel.
```

### Mobile App Channel Config
```typescript
{
  packageName?: string,                  // App bundle ID / package name
  platform?: 'ios' | 'android'           // MobilePlatform (default: 'ios')
}
```

### Social Messaging Channel Config
```typescript
{
  socialMessagingConfigurationId: string,  // Social messaging provider configuration ID
  channelType: SocialChannelType,          // TELEGRAM | WHATSAPP | FACEBOOK_MESSENGER | INSTAGRAM_DM
  channelMode?: 'messaging' | 'voice' | 'unified'  // default: 'messaging'; voice/unified are WhatsApp only
}
```

### Email Channel Config
```typescript
{
  emailConfigurationId: string             // Email provider configuration ID
}
```

---

## Next Steps

Choose your channel type:

- **Voice Calls**: [Phone Purchase Guide](./phone-purchase.md) → [Voice Channels](./voice-channels.md)
- **SMS**: [Phone Purchase Guide](./phone-purchase.md) → [SMS Channels](./sms-channels.md)
- **Web Chat**: [Web Channels Guide](./web-channels.md)
- **Channel management (all types)**: [Deployment Channels Reference](../service-mgt/deployment-channels-guide.md)

---

[← Back to Channels Home](./README.md)
