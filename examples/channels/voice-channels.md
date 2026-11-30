# Voice Call Channels Guide

**Set up AI-powered voice calls on your phone number**

**Setup Time**: A few minutes (including phone purchase)

---

## Overview

Voice channels enable AI agents to handle phone calls. They are **automatically created** when you purchase a phone number.

---

## Prerequisites

Before setting up voice channels:

1. ✅ Active WIIL Platform account
2. ✅ Sufficient account credits
3. ✅ Project ID
4. ✅ Agent Configuration ID
5. ✅ Instruction Configuration ID

---

## Quick Start

### Step 0: Find Available Phone Numbers

Before purchasing, search for available phone numbers.

```typescript
import { WiilClient } from 'wiil-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

// Search for phone numbers (paginated: { data, meta })
const numbers = await client.telephonyProvider.getPhoneNumbers();

console.log(`Found ${numbers.data.length} available numbers`);

// Search with filters (areaCode, contains, postalCode)
const filteredNumbers = await client.telephonyProvider.getPhoneNumbers({
  areaCode: '212'
});

const voiceNumbers = filteredNumbers.data.filter(n => n.capabilities.voice);
console.log(`${voiceNumbers.length} numbers in 212 support voice`);

// Get pricing
const pricing = await client.telephonyProvider.getPricing();

console.log('Pricing:', pricing.data);
```

> **📖 See Full Guide**: [Phone Purchase Guide](./phone-purchase.md) for complete details on searching and purchasing phone numbers.

### Step 1: Purchase Phone Number

Voice channels are created automatically when you purchase a phone number.

```typescript
import { WiilClient } from 'wiil-js';
import { PhonePurchaseStatus } from 'wiil-core-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

// purchase() waits until the purchase is completed, failed or cancelled (up to 2 minutes)
const phonePurchase = await client.telephonyProvider.purchase({
  phoneNumber: '+12125551234',
  friendlyName: 'Customer Support Line' // Optional
});

console.log(`Purchase ID: ${phonePurchase.id}`);

if (phonePurchase.status !== PhonePurchaseStatus.COMPLETED) {
  throw new Error(`Purchase ${phonePurchase.status}: ${phonePurchase.statusDetails ?? 'no details'}`);
}
```

### Step 2: Get Voice Channel ID

After purchase completes, retrieve the phone configuration to get the `voiceChannelId`.

```typescript
const phoneConfig = await client.phoneConfigs.getByPhoneNumber('+12125551234');

console.log('Phone Configuration:');
console.log(`  Voice Channel ID: ${phoneConfig.voiceChannelId ?? 'none'}`);
console.log(`  SMS Channel ID: ${phoneConfig.smsChannelId ?? 'none'}`);

// voiceChannelId can be null
const voiceChannelId = phoneConfig.voiceChannelId;
if (!voiceChannelId) {
  throw new Error('No voice channel on this phone number');
}
```

**Output**:
```
Phone Configuration:
  Voice Channel ID: 2s3t4u5v6w7x8y9z0a1b
  SMS Channel ID: 3t4u5v6w7x8y9z0a1b2c
```

**Important**: Save the `voiceChannelId` - you'll need it to create the deployment.

### Step 3: Create Voice Deployment

```typescript
const deployment = await client.deploymentConfigs.create({
  projectId: 'YOUR_PROJECT_ID',
  deploymentChannelId: voiceChannelId, // ← Use voice channel ID
  agentConfigurationId: 'YOUR_AGENT_ID',
  instructionConfigurationId: 'YOUR_INSTRUCTION_ID',
  deploymentName: 'Voice Support Agent',
  isActive: true
});

console.log('✓ Voice deployment created!');
console.log(`Deployment ID: ${deployment.id}`);
console.log(`Call ${phoneConfig.phoneNumber} to test`);
```

### Step 4: Test Your Voice Agent

Call the phone number to test your AI agent:

```
📞 Dial: +12125551234
```

Your AI agent will answer and handle the conversation!

---

## Retrieving Voice Channel Details

### Get Channel by ID

```typescript
const voiceChannel = await client.deploymentChannels.get(voiceChannelId);

console.log('Voice Channel Details:');
console.log(`  Name: ${voiceChannel.channelName}`);
console.log(`  Type: ${voiceChannel.deploymentType}`); // "calls"
console.log(`  Phone: ${voiceChannel.channelIdentifier}`);
console.log(`  Recording: ${voiceChannel.recordingEnabled}`);
```

### Get Channel by Phone Number

```typescript
import { DeploymentType } from 'wiil-core-js';

const voiceChannel = await client.deploymentChannels.getByIdentifier(
  '+12125551234',
  DeploymentType.CALLS
);

console.log(`Voice Channel ID: ${voiceChannel.id}`);
```

---

## Complete Example

```typescript
import { WiilClient } from 'wiil-js';
import { PhonePurchaseStatus } from 'wiil-core-js';

async function setupVoiceChannel() {
  const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

  // 1. Purchase phone number (waits until the purchase finishes, up to 2 minutes)
  console.log('1. Purchasing phone number...');
  const purchase = await client.telephonyProvider.purchase({
    phoneNumber: '+12125551234',
    friendlyName: 'Customer Support Line'
  });

  console.log(`Purchase ID: ${purchase.id}`);

  // 2. Check the purchase result
  if (purchase.status !== PhonePurchaseStatus.COMPLETED) {
    throw new Error(`Purchase ${purchase.status}: ${purchase.statusDetails ?? 'no details'}`);
  }
  console.log('2. ✓ Phone purchase completed!');

  // 3. Get voice channel ID
  const phoneConfig = await client.phoneConfigs.getByPhoneNumber(purchase.phoneNumber);
  const voiceChannelId = phoneConfig.voiceChannelId;

  if (!voiceChannelId) {
    throw new Error('No voice channel on this phone number');
  }

  console.log('3. Voice channel auto-created:');
  console.log(`   Voice Channel ID: ${voiceChannelId}`);

  // 4. Create deployment
  console.log('4. Creating voice deployment...');
  const deployment = await client.deploymentConfigs.create({
    projectId: 'YOUR_PROJECT_ID',
    deploymentChannelId: voiceChannelId,
    agentConfigurationId: 'YOUR_AGENT_ID',
    instructionConfigurationId: 'YOUR_INSTRUCTION_ID',
    deploymentName: 'Voice Support Agent',
    isActive: true
  });

  console.log('✓ Setup complete!');
  console.log(`\nYour voice agent is ready!`);
  console.log(`📞 Call: ${phoneConfig.phoneNumber}`);
  console.log(`📋 Deployment ID: ${deployment.id}`);

  return { phoneConfig, deployment };
}

setupVoiceChannel().catch(console.error);
```

---

## Multi-Language Voice Support

Configure your agent to support multiple languages:

```typescript
// In your Agent Configuration
const agentConfig = await client.agentConfigs.create({
  name: 'Sofia',
  modelId: 'YOUR_MODEL_ID',                        // WIIL model ID from client.supportModels
  instructionConfigurationId: 'YOUR_INSTRUCTION_ID',
  enableAutomaticLanguageSwitch: true,             // Switch to the caller's language
  supportLanguages: ['en-US', 'es-US']             // languageId values from the model's supportLanguages
});
```

**Supported Languages**: depend on the model. Check `model.supportLanguages` on the model returned by `client.supportModels` (for example `getDefaultMultiMode()`).

---

## Recording Configuration

### Enable Recording

```typescript
const updatedChannel = await client.deploymentChannels.update({
  id: voiceChannelId,
  recordingEnabled: true
});
```

### Disable Recording

```typescript
const updatedChannel = await client.deploymentChannels.update({
  id: voiceChannelId,
  recordingEnabled: false
});
```

**Note**: Recordings are stored securely and accessible via WIIL Console.

---

## Voice-Specific Settings

### Agent Voice Selection

Voices come from the model. List them, then pass the chosen voice in `requiredModelConfig`:

```typescript
const model = await client.supportModels.getDefaultMultiMode();
if (!model) {
  throw new Error('No default multi-mode model available');
}

model.supportedVoices?.forEach(voice => {
  console.log(`${voice.voiceId} - ${voice.name} (${voice.gender})`);
});

const agentConfig = await client.agentConfigs.create({
  name: 'Rachel',
  modelId: model.modelId,
  instructionConfigurationId: 'YOUR_INSTRUCTION_ID',
  requiredModelConfig: {
    voiceId: 'VOICE_ID_FROM_LIST',
    languageId: 'en-US'
  }
});
```


---

## Troubleshooting

### Calls not connecting
1. ✅ Verify phone purchase completed (`telephonyProvider.getPurchaseStatus(purchaseId)` returns `completed`)
2. ✅ Check deployment is active (`isActive: true`)
3. ✅ Ensure `voiceChannelId` is set (not `null`) and correct
4. ✅ Verify the number supports voice (`capabilities.voice` in the search results)
5. ✅ Check account has sufficient credits


### Agent not responding
1. ✅ Verify Agent Configuration is valid
2. ✅ Check Instruction Configuration exists
3. ✅ Review agent logs in WIIL Console
4. ✅ Test with simple instructions first


### Recording not available
1. ✅ Verify `recordingEnabled: true`
2. ✅ Wait a few minutes for processing
3. ✅ Check WIIL Console recordings section
4. ✅ Verify call completed successfully

---

## Next Steps

- **SMS**: [SMS Channels Guide](./sms-channels.md)
- **Management**: [Deployment Channels Reference](../service-mgt/deployment-channels-guide.md)
- **Troubleshooting**: [Troubleshooting Guide](./troubleshooting.md)
- **Phone Purchase**: [Phone Purchase Guide](./phone-purchase.md)

---

[← Back to Channels Home](./README.md)
