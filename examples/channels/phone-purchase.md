# Phone Number Purchase Guide

**How to purchase phone numbers for voice and SMS channels**

---

## Overview

Purchasing a phone number automatically creates **two channels**:
1. **Voice Channel** (CALLS) - For phone calls
2. **SMS Channel** (SMS) - For text messaging

**Processing Time**: `telephonyProvider.purchase()` waits for the purchase to finish (it checks every 5 seconds for up to 2 minutes)

---

## Prerequisites

Before purchasing:

1. ✅ Active WIIL Platform account
2. ✅ Sufficient account credits
3. ✅ Project ID for organization
4. ✅ SDK installed and initialized

---

## Finding Available Phone Numbers

Before purchasing, search for available phone numbers.

### Search for Phone Numbers

```typescript
import { WiilClient } from 'wiil-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!
});

// Get available phone numbers (paginated: { data, meta })
const numbers = await client.telephonyProvider.getPhoneNumbers();

console.log(`Found ${numbers.data.length} available numbers`);
numbers.data.forEach(number => {
  console.log(`${number.phoneNumber} - ${number.friendlyName}`);
  console.log(`  Voice: ${number.capabilities.voice}, SMS: ${number.capabilities.SMS}, MMS: ${number.capabilities.MMS}`);
});
```

### Search with Filters

```typescript
// Search with area code filter
const seattleNumbers = await client.telephonyProvider.getPhoneNumbers({
  areaCode: '206'
});

// Search with pattern filter
const customNumbers = await client.telephonyProvider.getPhoneNumbers({
  contains: '555',
  postalCode: '98101'
});

seattleNumbers.data.forEach(number => {
  // rateCenter, region and postalCode are optional
  console.log(`${number.phoneNumber} - ${number.rateCenter ?? ''}, ${number.region ?? ''} ${number.postalCode ?? ''}`);
});
```

### Get Pricing

```typescript
const pricing = await client.telephonyProvider.getPricing();

pricing.data.forEach(price => {
  console.log(`Number Type: ${price.number_type}`);
  console.log(`Price: ${price.price} ${price.currency} (${price.priceUnit})`);
});
```

---

## Step-by-Step Purchase

### Step 1: Initialize Client

```typescript
import { WiilClient } from 'wiil-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!
});
```

### Step 2: Submit Purchase Request

`purchase()` submits the request and then waits for it to reach a final state (`completed`, `failed` or `cancelled`), checking every 5 seconds for up to 2 minutes. You don't need to poll yourself.

```typescript
const phonePurchase = await client.telephonyProvider.purchase({
  phoneNumber: '+12125551234',
  friendlyName: 'Customer Support Line' // Optional
});

console.log('Purchase finished!');
console.log(`Phone: ${phonePurchase.phoneNumber}`);
console.log(`Status: ${phonePurchase.status}`);
console.log(`Purchase ID: ${phonePurchase.id}`);
```

**Output**:

```text
Purchase finished!
Phone: +12125551234
Status: completed
Purchase ID: 9x8y7z6w5v4u3t2s1r0q
```

### Step 3: Check the Result

A failed or cancelled purchase is returned, not thrown, so check `status`. If the purchase is still not final after 2 minutes, `purchase()` throws an `Error` ("Phone number purchase timed out...").

```typescript
import { PhonePurchaseStatus } from 'wiil-core-js';

if (phonePurchase.status !== PhonePurchaseStatus.COMPLETED) {
  throw new Error(
    `Purchase ${phonePurchase.status}: ${phonePurchase.statusDetails ?? 'no details'}`
  );
}

console.log('✓ Purchase completed!');
```

To check a purchase again later, use its ID with `getPurchaseStatus()`:

```typescript
const purchaseStatus = await client.telephonyProvider.getPurchaseStatus(phonePurchase.id);
console.log(`Status: ${purchaseStatus.status}`); // 'pending' | 'completed' | 'failed' | 'cancelled'
```

### Step 4: Retrieve Phone Configuration

Once completed, get the phone configuration with auto-created channel IDs:

```typescript
const phoneConfig = await client.phoneConfigs.getByPhoneNumber('+12125551234');

console.log('Phone Configuration:');
console.log(`  Phone: ${phoneConfig.phoneNumber}`);
console.log(`  Status: ${phoneConfig.status}`); // PhoneStatus: channel usage, not purchase state
console.log(`  Voice Channel: ${phoneConfig.voiceChannelId ?? 'none'}`);
console.log(`  SMS Channel: ${phoneConfig.smsChannelId ?? 'none'}`);
```

**Output**:

```text
Phone Configuration:
  Phone: +12125551234
  Status: ACTIVE
  Voice Channel: 2s3t4u5v6w7x8y9z0a1b
  SMS Channel: 3t4u5v6w7x8y9z0a1b2c
```

`phoneConfig.status` is a `PhoneStatus` that shows how the number is used by channels: `ACTIVE` (call and SMS channels), `CALL_ACTIVE`, `SMS_ACTIVE` or `INACTIVE` (not attached to a channel). Use `getPurchaseStatus()` for purchase progress.

**Important**: Save these channel IDs - you'll need them to create deployments. `voiceChannelId` and `smsChannelId` can be `null`, so check them before use.

---

## Purchase Request Schema

### Required Fields

| Field         | Type   | Description                   | Example          |
|---------------|--------|-------------------------------|------------------|
| `phoneNumber` | string | Phone number in E.164 format (pick one from `getPhoneNumbers()`) | "+12125551234"   |

The number's type and provider come from the number itself; there are no `providerType` or `numberType` purchase fields.

### Optional Fields

| Field          | Type   | Description                                        |
|----------------|--------|----------------------------------------------------|
| `friendlyName` | string | Human-readable display name (e.g., "Support Line") |

---

## Search Options

```typescript
interface PhoneNumberSearchOptions {
  areaCode?: string;    // Area code filter (e.g., '206', '415')
  contains?: string;    // Number pattern to search for
  postalCode?: string;  // Postal code filter
}
```

---

## Purchase Status

```typescript
// import { PhonePurchaseStatus } from 'wiil-core-js';
enum PhonePurchaseStatus {
  PENDING = 'pending',       // Processing
  COMPLETED = 'completed',   // Success
  FAILED = 'failed',         // Error
  CANCELLED = 'cancelled'    // Cancelled
}
```

---

## Complete Example

```typescript
import { WiilClient } from 'wiil-js';
import { PhonePurchaseStatus } from 'wiil-core-js';

async function purchasePhoneNumber() {
  const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });

  // Search for available numbers
  const availableNumbers = await client.telephonyProvider.getPhoneNumbers({
    areaCode: '212'
  });

  // Select first number that supports voice and SMS and can be bought directly
  const selected = availableNumbers.data.find(
    n => n.capabilities.voice && n.capabilities.SMS && !n.requiresAdditionalRequirements
  );

  if (!selected) {
    throw new Error('No numbers available');
  }

  const selectedNumber = selected.phoneNumber;
  console.log(`Selected: ${selectedNumber}`);

  // Submit purchase (waits until the purchase finishes)
  const purchase = await client.telephonyProvider.purchase({
    phoneNumber: selectedNumber,
    friendlyName: 'Customer Support Line'
  });

  console.log(`Purchase ID: ${purchase.id}`);

  if (purchase.status !== PhonePurchaseStatus.COMPLETED) {
    throw new Error(`Purchase ${purchase.status}: ${purchase.statusDetails ?? 'no details'}`);
  }

  // Get phone configuration
  const phoneConfig = await client.phoneConfigs.getByPhoneNumber(selectedNumber);

  console.log('✓ Purchase complete!');
  console.log(`Voice Channel ID: ${phoneConfig.voiceChannelId ?? 'none'}`);
  console.log(`SMS Channel ID: ${phoneConfig.smsChannelId ?? 'none'}`);

  return phoneConfig;
}

purchasePhoneNumber().catch(console.error);
```

---

## Troubleshooting

### Error: "Phone number not available"
**Solution**: The number is already taken. Try a different number. Numbers with `requiresAdditionalRequirements: true` need regulatory information first and cannot be bought directly.

### Error: "Insufficient credits"
**Solution**: Add credits to your account in WIIL Console.

### Purchase stuck in `pending` / "Phone number purchase timed out"
**Solution**:
- `purchase()` waits up to 2 minutes, then throws; the purchase may still complete afterwards
- Check purchase status with `client.telephonyProvider.getPurchaseStatus(purchaseId)`
- Or look the number up later with `client.phoneConfigs.getByPhoneNumber()`
- Contact support if it does not complete

### "Invalid phone number format"
**Solution**: Clearly malformed values are rejected by the SDK with a `WiilValidationError`; other non-E.164 formats may be rejected by the API. Ensure E.164 format: `+[country code][number]` (use `phoneNumber` from `getPhoneNumbers()`)
- ✅ Correct: `+12125551234`
- ❌ Wrong: `2125551234`, `(212) 555-1234`

---

## Next Steps

After purchasing:

1. **Voice Calls**: [Voice Channels Guide](./voice-channels.md)
2. **SMS**: [SMS Channels Guide](./sms-channels.md)
3. **Management**: [Deployment Channels Reference](../service-mgt/deployment-channels-guide.md)
4. **Telephony API**: [Telephony Provider Reference](../service-mgt/telephony-provider-guide.md)

---

[← Back to Channels Home](./README.md)
