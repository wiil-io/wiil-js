# Telephony Provider Guide

This guide covers accessing telephony provider services using the WIIL Platform JS SDK. The telephony provider resource allows you to discover available phone numbers, check pricing, and purchase phone numbers for AI deployments.

## Quick Start

```typescript
import { WiilClient } from 'wiil-js';

const client = new WiilClient({
  apiKey: 'your-api-key',
});

// Get available phone numbers
const numbers = await client.telephonyProvider.getPhoneNumbers();

console.log('Available numbers:', numbers.data.length);
numbers.data.forEach(num => {
  console.log(`- ${num.phoneNumber} (${num.friendlyName})`);
});
```

## Architecture Overview

The telephony provider resource provides:

- **Phone Number Discovery**: Search for available phone numbers by area code, number pattern, or postal code
- **Pricing Information**: Get current pricing for different phone number types
- **Phone Number Purchase**: Acquire phone numbers for use in call/SMS deployments
- **Purchase Status Tracking**: Monitor the status of phone number purchases

`getPhoneNumbers()` and `getPricing()` return paginated results (`{ data, meta }`).

## Phone Number Search Options

| Field | Type | Description |
|-------|------|-------------|
| areaCode | string | Area code filter (e.g., '206', '415') |
| contains | string | Number pattern to search for |
| postalCode | string | Postal code filter |

These are the only search options.

## Operations

### Get Available Phone Numbers

```typescript
// Get all available numbers
const numbers = await client.telephonyProvider.getPhoneNumbers();

console.log('Found', numbers.data.length, 'available phone numbers');

numbers.data.forEach(num => {
  const { voice, SMS, MMS } = num.capabilities;
  console.log(`${num.phoneNumber}:`);
  console.log(`  Friendly Name: ${num.friendlyName}`);
  console.log(`  Location: ${num.rateCenter ?? '-'}, ${num.region ?? '-'} ${num.postalCode ?? ''}`);
  console.log(`  Capabilities: voice=${voice}, SMS=${SMS}, MMS=${MMS}`);
});
```

### Filter Phone Numbers by Area Code

```typescript
const numbers = await client.telephonyProvider.getPhoneNumbers({
  areaCode: '206',
});

console.log('Seattle area numbers:', numbers.data.length);
numbers.data.forEach(num => {
  console.log(`- ${num.phoneNumber}`);
});
```

### Filter by Pattern (Contains)

```typescript
const numbers = await client.telephonyProvider.getPhoneNumbers({
  contains: '555',
});

console.log('Numbers containing 555:', numbers.data.length);
```

### Filter by Postal Code

```typescript
const numbers = await client.telephonyProvider.getPhoneNumbers({
  postalCode: '98101',
});

console.log('Numbers in postal code 98101:', numbers.data.length);
```

### Get Pricing Information

```typescript
const pricing = await client.telephonyProvider.getPricing();

console.log('Phone number pricing:');
pricing.data.forEach(price => {
  console.log(`  ${price.number_type}: ${price.price} ${price.currency} (${price.priceUnit})`);
});
```

### Purchase a Phone Number

`purchase()` takes `{ phoneNumber, friendlyName? }` and waits for the purchase to finish: it polls every 5 seconds and returns once the status is `completed`, `failed` or `cancelled`, or throws after 2 minutes.

```typescript
import { PhonePurchaseStatus } from 'wiil-core-js';

// Search for available numbers
const numbers = await client.telephonyProvider.getPhoneNumbers({
  areaCode: '415',
});

if (numbers.data.length === 0) {
  throw new Error('No numbers available in this area');
}

// Purchase the first available number
const purchase = await client.telephonyProvider.purchase({
  phoneNumber: numbers.data[0].phoneNumber,
  friendlyName: 'Customer Support Line',
});

console.log('Purchase finished:');
console.log('  Phone Number:', purchase.phoneNumber);
console.log('  Purchase ID:', purchase.id);
console.log('  Status:', purchase.status);

if (purchase.status !== PhonePurchaseStatus.COMPLETED) {
  console.log('  Details:', purchase.statusDetails);
}
```

### Check Purchase Status

```typescript
// The purchase() method automatically polls until completion
// But you can also manually check status:

const status = await client.telephonyProvider.getPurchaseStatus('purchase_123');

console.log('Purchase Status:');
console.log('  ID:', status.id);
console.log('  Phone Number:', status.phoneNumber);
console.log('  Status:', status.status);
```

## Phone Purchase Status Values

```typescript
enum PhonePurchaseStatus {
  PENDING = 'pending',       // Purchase initiated, still being processed
  COMPLETED = 'completed',   // Successfully purchased
  FAILED = 'failed',         // Purchase failed
  CANCELLED = 'cancelled'    // Purchase cancelled
}
```

Import it from `wiil-core-js`.

## Complete Example

```typescript
import { WiilClient } from 'wiil-js';
import { PhonePurchaseStatus } from 'wiil-core-js';

const client = new WiilClient({
  apiKey: process.env.WIIL_API_KEY!,
});

async function exploreTelephonyProvider() {
  // 1. Get pricing information
  console.log('Fetching pricing information...');
  const pricing = await client.telephonyProvider.getPricing();

  console.log('\nPhone number pricing:');
  pricing.data.forEach(p => {
    console.log(`  ${p.number_type}: ${p.price} ${p.currency}`);
  });

  // 2. Search for available numbers
  console.log('\nSearching for available phone numbers...');
  const numbers = await client.telephonyProvider.getPhoneNumbers();

  console.log(`Found ${numbers.data.length} available numbers`);

  if (numbers.data.length === 0) {
    console.log('No numbers available');
    return;
  }

  // Display first 5 numbers
  console.log('\nFirst 5 available numbers:');
  numbers.data.slice(0, 5).forEach(num => {
    console.log(`  ${num.phoneNumber} - ${num.friendlyName}`);
  });

  // 3. Search with area code filter
  console.log('\nSearching for 206 area code numbers...');
  const seattleNumbers = await client.telephonyProvider.getPhoneNumbers({
    areaCode: '206',
  });

  console.log(`Found ${seattleNumbers.data.length} numbers in 206 area code`);

  // 4. Example purchase (commented out to prevent actual purchases)
  /*
  console.log('\nPurchasing phone number...');
  const purchase = await client.telephonyProvider.purchase({
    phoneNumber: numbers.data[0].phoneNumber,
    friendlyName: 'Test Support Line',
  });

  console.log('Purchase result:');
  console.log('  ID:', purchase.id);
  console.log('  Number:', purchase.phoneNumber);
  console.log('  Status:', purchase.status);

  if (purchase.status === PhonePurchaseStatus.COMPLETED) {
    console.log('Phone number successfully purchased!');
  }
  */
}

exploreTelephonyProvider().catch(console.error);
```

## Best Practices

1. **Check availability before purchasing** - Always search for available numbers first and select from the results. Numbers with `requiresAdditionalRequirements: true` need regulatory information and cannot be bought directly.

2. **Use area codes strategically** - Filter by area code to get numbers that match your target audience's location.

3. **Set meaningful friendly names** - Use descriptive friendly names to identify phone numbers in your admin console.

4. **Handle purchase polling** - The `purchase()` method automatically polls until completion. The timeout is 2 minutes.

5. **Plan for failures** - Phone number purchases can fail due to carrier issues. Always handle the `failed` and `cancelled` statuses gracefully.

## Troubleshooting

### No Numbers Available

**Symptom:**
```
getPhoneNumbers() returns an empty data array
```

**Solution:**
Try different filter criteria or check with a different area code:

```typescript
// Try multiple area codes
const areaCodes = ['206', '415', '212', '310'];

for (const areaCode of areaCodes) {
  const numbers = await client.telephonyProvider.getPhoneNumbers({ areaCode });
  if (numbers.data.length > 0) {
    console.log(`Found ${numbers.data.length} numbers in area code ${areaCode}`);
    break;
  }
}
```

### Purchase Timeout

**Error:**
```
Error: Phone number purchase timed out after 120000ms. Last status: pending
```

**Solution:**
The purchase is still processing on the provider side. The thrown error does not include the purchase ID; if you have it, check the status manually:

```typescript
import { PhonePurchaseStatus } from 'wiil-core-js';

const status = await client.telephonyProvider.getPurchaseStatus(purchaseId);

if (status.status === PhonePurchaseStatus.PENDING) {
  console.log('Purchase still processing, please wait...');
} else if (status.status === PhonePurchaseStatus.COMPLETED) {
  console.log('Purchase completed:', status.phoneNumber);
}
```

### Invalid Phone Number Format

**Error:**
```
WiilValidationError: Request validation failed
```

`error.details` contains the Zod issue for `phoneNumber` with the message `Invalid phone number format`.

**Solution:**
Ensure phone numbers are in E.164 format (+1XXXXXXXXXX for US numbers):

```typescript
// Always use the phoneNumber value returned from getPhoneNumbers()
const numbers = await client.telephonyProvider.getPhoneNumbers();
const phoneNumber = numbers.data[0].phoneNumber; // Already in correct format

const purchase = await client.telephonyProvider.purchase({
  phoneNumber: phoneNumber,  // Use as-is
  friendlyName: 'Support Line',
});
```
