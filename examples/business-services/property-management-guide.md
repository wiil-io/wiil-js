# Property Management Guide

This guide covers managing real estate property listings and customer inquiries using the WIIL Platform JS SDK.

## Quick Start

```typescript
import { WiilClient } from 'wiil-js';
import { PropertyType, PropertySubType, ListingType, ListingStatus } from 'wiil-core-js';

const client = new WiilClient({
  apiKey: 'your-api-key',
});

// Create a property category
const category = await client.propertyConfig.createCategory({
  name: 'Luxury Homes',
  propertyType: PropertyType.RESIDENTIAL,
  isDefault: false,
});

// Create a property address
const address = await client.propertyConfig.createAddress({
  street: '123 Ocean View Drive',
  city: 'Miami',
  state: 'FL',
  postalCode: '33139',
  country: 'USA',
  isVerified: false,
});

// Create a property listing
const property = await client.propertyConfig.create({
  categoryId: category.id,
  addressId: address.id,
  title: 'Stunning Oceanfront Villa',
  description: 'Luxury 5-bedroom villa with panoramic ocean views',
  propertyType: PropertyType.RESIDENTIAL,
  propertySubType: PropertySubType.VILLA,
  listingType: ListingType.SALE,
  listingStatus: ListingStatus.ACTIVE,
  salePrice: 2500000,
  salePriceCurrency: 'USD',
  residentialDetails: {
    bedrooms: 5,
    bathrooms: 4.5,
    squareFootage: 4500,
    hasPool: true,
  },
  features: {
    amenities: ['Pool', 'Ocean view', 'Smart home'],
  },
  isActive: true,
});

console.log('Property created:', property.id);
```

---

## Property Categories

Property categories organize listings by type (e.g., Luxury Homes, Commercial Offices).

### Property Types

```typescript
enum PropertyType {
  RESIDENTIAL = 'residential',
  COMMERCIAL = 'commercial',
  LAND = 'land'
}
```

### Create Category

```typescript
const category = await client.propertyConfig.createCategory({
  name: 'Waterfront Properties',
  description: 'Properties with water access or views',
  propertyType: PropertyType.RESIDENTIAL,
  displayOrder: 1,
  isDefault: false,
});

console.log('Category created:', category.id);
```

### Get Category

```typescript
const category = await client.propertyConfig.getCategory('cat_123');

console.log('Category:', category.name);
console.log('Type:', category.propertyType);
```

### List Categories

```typescript
const result = await client.propertyConfig.listCategories({
  page: 1,
  pageSize: 20,
});

console.log('Categories:', result.data.length);
result.data.forEach(cat => {
  console.log('-', cat.name, `(${cat.propertyType})`);
});
```

### Update Category

```typescript
const updated = await client.propertyConfig.updateCategory({
  id: 'cat_123',
  name: 'Premium Waterfront Properties',
  displayOrder: 0,
});

console.log('Updated:', updated.name);
```

### Delete Category

```typescript
const deleted = await client.propertyConfig.deleteCategory('cat_123');

console.log('Deleted:', deleted);
```

---

## Property Addresses

Property addresses are standalone entities that can be verified and associated with properties.

### Create Address

```typescript
const address = await client.propertyConfig.createAddress({
  street: '456 Park Avenue',
  unit: 'PH-1',
  city: 'New York',
  state: 'NY',
  postalCode: '10022',
  country: 'USA',
  neighborhood: 'Midtown East',
  coordinates: {
    latitude: 40.7614,
    longitude: -73.9705,
  },
  isVerified: false,
});

console.log('Address created:', address.id);
```

### Get Address

```typescript
const address = await client.propertyConfig.getAddress('addr_123');

console.log('Street:', address.street);
console.log('City:', address.city);
console.log('Verified:', address.isVerified);
```

### List Addresses

```typescript
const result = await client.propertyConfig.listAddresses({
  page: 1,
  pageSize: 20,
});

console.log('Addresses:', result.data.length);
result.data.forEach(addr => {
  console.log('-', addr.street, addr.city, addr.state);
});
```

### Update Address

```typescript
const updated = await client.propertyConfig.updateAddress({
  id: 'addr_123',
  unit: 'Suite 100',
  neighborhood: 'Financial District',
});

console.log('Updated:', updated.street, updated.unit);
```

### Verify Address

```typescript
const verified = await client.propertyConfig.verifyAddress('addr_123');

console.log('Verified:', verified.isVerified);
console.log('Verified at:', verified.verifiedAt ? new Date(verified.verifiedAt * 1000) : null);
```

### Delete Address

```typescript
const deleted = await client.propertyConfig.deleteAddress('addr_123');

console.log('Deleted:', deleted);
```

---

## Properties

Properties represent real estate listings with full details including features, pricing, and media.

### Property Sub-Types

```typescript
enum PropertySubType {
  // Residential
  HOUSE = 'house',
  APARTMENT = 'apartment',
  CONDO = 'condo',
  TOWNHOUSE = 'townhouse',
  VILLA = 'villa',
  // Commercial
  OFFICE = 'office',
  RETAIL = 'retail',
  WAREHOUSE = 'warehouse',
  INDUSTRIAL = 'industrial',
  // Land
  LOT = 'lot',
  FARM = 'farm',
  ACREAGE = 'acreage'
}
```

### Listing Types

```typescript
enum ListingType {
  SALE = 'sale',
  RENT = 'rent',
  BOTH = 'both'
}
```

### Listing Status

```typescript
enum ListingStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  UNDER_OFFER = 'under_offer',
  SOLD = 'sold',
  LEASED = 'leased',
  WITHDRAWN = 'withdrawn'
}
```

### Property Condition

```typescript
enum PropertyCondition {
  NEW = 'new',
  EXCELLENT = 'excellent',
  GOOD = 'good',
  FAIR = 'fair',
  NEEDS_WORK = 'needs_work'
}
```

### Rental Period

```typescript
enum RentalPeriod {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly'
}
```

### Property Features and Type-Specific Details

`features` holds only the fields shared by every property type: `parkingSpaces`, `amenities` and `utilities`. Bedrooms, bathrooms, square footage, lot size, year built and floors belong in the details object that matches `propertyType`:

| Property type | Details field | Required fields |
|---------------|---------------|-----------------|
| `residential` | `residentialDetails` | `bedrooms`, `bathrooms`, `squareFootage` |
| `commercial` | `commercialDetails` | `squareFootage`, `zoningType` |
| `land` | `landDetails` | `lotSize`, `zoning` |

### Create Property for Sale

```typescript
const property = await client.propertyConfig.create({
  categoryId: 'cat_luxury',
  addressId: 'addr_123',
  title: 'Modern Downtown Condo',
  description: 'Sleek 2BR condo with city skyline views',
  propertyType: PropertyType.RESIDENTIAL,
  propertySubType: PropertySubType.CONDO,
  listingType: ListingType.SALE,
  listingStatus: ListingStatus.ACTIVE,
  salePrice: 750000,
  salePriceCurrency: 'USD',
  priceNegotiable: true,
  features: {
    parkingSpaces: 1,
    amenities: ['Gym', 'Pool', 'Concierge', 'Rooftop deck'],
    utilities: ['Electric', 'Gas', 'Water', 'Internet'],
  },
  residentialDetails: {
    bedrooms: 2,
    bathrooms: 2,
    squareFootage: 1200,
    yearBuilt: 2022,
    floors: 1,
  },
  condition: PropertyCondition.NEW,
  furnished: false,
  images: [
    'https://example.com/images/living-room.jpg',
    'https://example.com/images/bedroom.jpg',
  ],
  isActive: true,
  isFeatured: true,
});

console.log('Property created:', property.id);
```

### Create Property for Rent

```typescript
const rental = await client.propertyConfig.create({
  categoryId: 'cat_apartments',
  addressId: 'addr_456',
  title: 'Cozy Studio Apartment',
  description: 'Charming studio in historic building',
  propertyType: PropertyType.RESIDENTIAL,
  propertySubType: PropertySubType.APARTMENT,
  listingType: ListingType.RENT,
  listingStatus: ListingStatus.ACTIVE,
  rentalPrice: 1800,
  rentalPeriod: RentalPeriod.MONTHLY,
  rentalPriceCurrency: 'USD',
  features: {
    amenities: ['Laundry in building', 'Pet friendly'],
    utilities: ['Electric', 'Water'],
  },
  residentialDetails: {
    bedrooms: 0,
    bathrooms: 1,
    squareFootage: 450,
    yearBuilt: 1920,
  },
  condition: PropertyCondition.GOOD,
  furnished: true,
  availableFrom: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 1 week from now (UTC seconds)
  isActive: true,
});

console.log('Rental created:', rental.id);
```

### Create Commercial Property

```typescript
const commercial = await client.propertyConfig.create({
  categoryId: 'cat_commercial',
  addressId: 'addr_789',
  title: 'Prime Retail Space',
  description: 'High-traffic retail location on Main Street',
  propertyType: PropertyType.COMMERCIAL,
  propertySubType: PropertySubType.RETAIL,
  listingType: ListingType.BOTH,
  listingStatus: ListingStatus.ACTIVE,
  salePrice: 1500000,
  rentalPrice: 8000,
  rentalPeriod: RentalPeriod.MONTHLY,
  features: {
    parkingSpaces: 10,
    amenities: ['Street frontage', 'Storage basement'],
    utilities: ['Electric', 'Gas', 'Water', 'HVAC'],
  },
  commercialDetails: {
    squareFootage: 3000,
    zoningType: 'C-2',
  },
  mlsNumber: 'MLS-2024-12345',
  isActive: true,
});

console.log('Commercial property created:', commercial.id);
```

### Get Property

```typescript
const property = await client.propertyConfig.get('prop_123');

console.log('Title:', property.title);
console.log('Price:', property.salePrice, property.salePriceCurrency);
console.log('Status:', property.listingStatus);
console.log('Features:', property.features);
console.log('Bedrooms:', property.residentialDetails?.bedrooms);
```

### List Properties

```typescript
const result = await client.propertyConfig.list({
  page: 1,
  pageSize: 20,
  includeDeleted: false,
});

console.log('Properties:', result.data.length);
console.log('Total:', result.meta.totalCount);

result.data.forEach(prop => {
  console.log('-', prop.title, `$${prop.salePrice || prop.rentalPrice}`);
});
```

### Get Properties by Category

```typescript
const luxuryHomes = await client.propertyConfig.getByCategory('cat_luxury', {
  page: 1,
  pageSize: 20,
});

console.log('Luxury homes:', luxuryHomes.data.length);
luxuryHomes.data.forEach(prop => {
  console.log('-', prop.title, `$${prop.salePrice}`);
});
```

### Get Property by Address

```typescript
const property = await client.propertyConfig.getByAddress('addr_123');

console.log('Property at address:', property.title);
```

### Search Properties

```typescript
const results = await client.propertyConfig.search('oceanfront villa', {
  page: 1,
  pageSize: 10,
});

console.log('Search results:', results.data.length);
results.data.forEach(prop => {
  console.log('-', prop.title);
});
```

### Update Property

```typescript
const updated = await client.propertyConfig.update({
  id: 'prop_123',
  salePrice: 725000,
  listingStatus: ListingStatus.UNDER_OFFER,
  priceNegotiable: false,
});

console.log('Updated price:', updated.salePrice);
console.log('Status:', updated.listingStatus);
```

### Mark Property as Sold

```typescript
const sold = await client.propertyConfig.update({
  id: 'prop_123',
  listingStatus: ListingStatus.SOLD,
  isActive: false,
});

console.log('Property sold');
```

### Delete Property

```typescript
const deleted = await client.propertyConfig.delete('prop_123');

console.log('Deleted:', deleted);
```

---

## Batch Operations

Batch operations allow you to create multiple resources in a single API request, improving performance for bulk data imports.

### Batch Create Categories

Create up to 50 property categories in a single request:

```typescript
const categories = await client.propertyConfig.createCategoryBatch([
  {
    name: 'Luxury Homes',
    propertyType: PropertyType.RESIDENTIAL,
    displayOrder: 1,
  },
  {
    name: 'Waterfront Properties',
    propertyType: PropertyType.RESIDENTIAL,
    displayOrder: 2,
  },
  {
    name: 'Commercial Offices',
    propertyType: PropertyType.COMMERCIAL,
    displayOrder: 3,
  },
]);

console.log(`Created ${categories.data.length} categories`);
```

### Batch Create Addresses

Create up to 50 property addresses in a single request:

```typescript
const addresses = await client.propertyConfig.createAddressBatch([
  {
    street: '123 Ocean Drive',
    city: 'Miami',
    state: 'FL',
    postalCode: '33139',
    country: 'USA',
  },
  {
    street: '456 Park Avenue',
    city: 'New York',
    state: 'NY',
    postalCode: '10022',
    country: 'USA',
  },
  {
    street: '789 Rodeo Drive',
    city: 'Beverly Hills',
    state: 'CA',
    postalCode: '90210',
    country: 'USA',
  },
]);

console.log(`Created ${addresses.data.length} addresses`);
```

### Batch Create Properties

Create up to 50 properties in a single request:

```typescript
const properties = await client.propertyConfig.createBatch([
  {
    categoryId: 'cat_luxury',
    addressId: 'addr_001',
    title: 'Oceanfront Villa',
    propertyType: PropertyType.RESIDENTIAL,
    propertySubType: PropertySubType.VILLA,
    listingType: ListingType.SALE,
    salePrice: 2500000,
    residentialDetails: { bedrooms: 5, bathrooms: 4, squareFootage: 4500 },
    isActive: true,
  },
  {
    categoryId: 'cat_luxury',
    addressId: 'addr_002',
    title: 'Penthouse Suite',
    propertyType: PropertyType.RESIDENTIAL,
    propertySubType: PropertySubType.CONDO,
    listingType: ListingType.SALE,
    salePrice: 3200000,
    residentialDetails: { bedrooms: 3, bathrooms: 3, squareFootage: 3200 },
    isActive: true,
  },
]);

console.log(`Created ${properties.data.length} properties`);
properties.data.forEach(prop => {
  console.log(`- ${prop.title}: $${prop.salePrice?.toLocaleString()}`);
});
```

### Batch Limits

| Resource   | Maximum per Batch |
|------------|-------------------|
| Categories | 50                |
| Addresses  | 50                |
| Properties | 50                |

**Note:** The SDK validates each item before sending the batch. If any item fails validation, or the batch has more than 50 items, it throws a `WiilValidationError` and nothing is sent; the message names the index of the failing item.

```typescript
import { WiilValidationError } from 'wiil-js';
import { CreateProperty } from 'wiil-core-js';

const propertyList: CreateProperty[] = [/* ... */];

try {
  const properties = await client.propertyConfig.createBatch(propertyList);
} catch (error) {
  if (error instanceof WiilValidationError) {
    // Message includes the index: "Validation failed for item at index 2"
    console.error('Batch creation failed:', error.message, error.details);
  }
}
```

---

## Property Inquiries

Property inquiries track customer interest, viewings, and lead management. An inquiry links to a customer record through `customerId`; the `customer` object on a returned inquiry is populated by the API and is not accepted on create or update.

### Inquiry Types

```typescript
enum PropertyInquiryType {
  OFFER = 'offer',
  GENERAL = 'general'
}
```

### Inquiry Status

```typescript
enum PropertyInquiryStatus {
  NEW = 'new',
  CONTACTED = 'contacted',
  VIEWING_SCHEDULED = 'viewing_scheduled',
  FOLLOW_UP = 'follow_up',
  CONVERTED = 'converted',
  CLOSED = 'closed'
}
```

### Create Inquiry

```typescript
import { PropertyInquiryType, PreferredContactMethod } from 'wiil-core-js';

// Create (or look up) the customer first, then link it by ID
const customer = await client.customers.create({
  firstname: 'John',
  lastname: 'Smith',
  email: 'john.smith@example.com',
  phone_number: '+15551234567', // E.164, no dashes or spaces
  preferred_contact_method: PreferredContactMethod.EMAIL,
});

const inquiry = await client.propertyInquiries.create({
  propertyId: 'prop_456',
  customerId: customer.id,
  inquiryType: PropertyInquiryType.GENERAL,
  message: 'I am interested in scheduling a viewing for this property.',
  source: 'website',
  preferredViewingDate: Math.floor(Date.now() / 1000) + (3 * 24 * 60 * 60), // 3 days
  preferredViewingTime: '10:00 AM',
  interestedInBuying: true,
  budgetMin: 500000,
  budgetMax: 800000,
});

console.log('Inquiry created:', inquiry.id);
console.log('Status:', inquiry.status);
```

### Create Offer Inquiry

```typescript
const offer = await client.propertyInquiries.create({
  propertyId: 'prop_789',
  customerId: 'cust_existing',
  inquiryType: PropertyInquiryType.OFFER,
  message: 'I would like to make an offer of $720,000 on this property.',
  source: 'agent_referral',
  interestedInBuying: true,
  budgetMax: 720000,
  notes: 'Pre-approved buyer, motivated to close quickly',
});

console.log('Offer inquiry created:', offer.id);
```

### Get Inquiry

```typescript
const inquiry = await client.propertyInquiries.get('inq_123');

console.log('Property:', inquiry.propertyId);
// customer is populated by the API and may be null or absent
console.log('Customer:', inquiry.customer?.firstname, inquiry.customer?.lastname);
console.log('Status:', inquiry.status);
console.log('Type:', inquiry.inquiryType);
```

### Get Inquiries by Property

```typescript
const result = await client.propertyInquiries.getByProperty('prop_456', {
  page: 1,
  pageSize: 20,
});

console.log('Inquiries for property:', result.data.length);
result.data.forEach(inq => {
  console.log('-', inq.customer?.firstname, inq.customer?.lastname, inq.status);
});
```

### Get Inquiries by Customer

```typescript
const result = await client.propertyInquiries.getByCustomer('cust_123', {
  page: 1,
  pageSize: 20,
});

console.log('Customer inquiries:', result.data.length);
result.data.forEach(inq => {
  console.log('-', inq.propertyId, inq.inquiryType, inq.status);
});
```

### List Inquiries

```typescript
const result = await client.propertyInquiries.list({
  page: 1,
  pageSize: 20,
});

console.log('All inquiries:', result.data.length);
console.log('Total:', result.meta.totalCount);
```

### Update Inquiry

```typescript
const updated = await client.propertyInquiries.update({
  id: 'inq_123',
  assignedAgentId: 'agent_456',
  scheduledViewingDate: Math.floor(Date.now() / 1000) + (2 * 24 * 60 * 60),
  notes: 'Client prefers morning viewings',
});

console.log('Updated, assigned to agent:', updated.assignedAgentId);
```

### Update Inquiry Status

```typescript
import { PropertyInquiryStatus } from 'wiil-core-js';

const updated = await client.propertyInquiries.updateStatus('inq_123', {
  id: 'inq_123',
  status: PropertyInquiryStatus.VIEWING_SCHEDULED,
  scheduledViewingDate: Math.floor(Date.now() / 1000) + (2 * 24 * 60 * 60),
});

console.log('Status updated:', updated.status);
```

### Complete Viewing

```typescript
const updated = await client.propertyInquiries.updateStatus('inq_123', {
  id: 'inq_123',
  status: PropertyInquiryStatus.FOLLOW_UP,
  viewingCompleted: true,
  viewingNotes: 'Client loved the property, interested in making an offer',
  followUpDate: Math.floor(Date.now() / 1000) + (1 * 24 * 60 * 60),
  followUpNotes: 'Call to discuss offer terms',
});

console.log('Viewing completed, follow-up scheduled');
```

### Convert to Transaction

```typescript
const converted = await client.propertyInquiries.update({
  id: 'inq_123',
  convertedToTransaction: true,
  transactionId: 'txn_789',
  transactionType: 'purchase',
});

// Update status to converted
await client.propertyInquiries.updateStatus('inq_123', {
  id: 'inq_123',
  status: PropertyInquiryStatus.CONVERTED,
});

console.log('Inquiry converted to transaction:', converted.transactionId);
```

### Delete Inquiry

```typescript
const deleted = await client.propertyInquiries.delete('inq_123');

console.log('Deleted:', deleted);
```

---

## Viewing Slots

Query available viewing slots for a property and schedule viewings using the slot's UTC timestamp.

### Get Available Viewing Slots

```typescript
const slotsResponse = await client.propertyInquiries.getViewingSlots(
  'prop_123',
  '2026-06-25'
);

console.log('Timezone:', slotsResponse.timezone);
console.log('Available slots for', slotsResponse.localDate);

for (const slot of slotsResponse.slots) {
  console.log(`  ${slot.startTimeOfDay} - Provider: ${slot.providerId}`);
  console.log(`    UTC start: ${slot.startTimeUtcSec}`);
}
```

### Schedule a Viewing from Available Slots

```typescript
import { PropertyInquiryType, PropertyInquiryStatus } from 'wiil-core-js';

// Get available slots
const slotsResponse = await client.propertyInquiries.getViewingSlots(
  'prop_123',
  '2026-06-25'
);

if (slotsResponse.slots.length > 0) {
  const selectedSlot = slotsResponse.slots[0];

  // Create inquiry with slot's UTC timestamp (use directly, no conversion)
  const inquiry = await client.propertyInquiries.create({
    propertyId: 'prop_123',
    customerId: 'cust_456',
    inquiryType: PropertyInquiryType.GENERAL,
    message: "I'd like to schedule a viewing",
    scheduledViewingDate: selectedSlot.startTimeUtcSec,
    assignedAgentId: selectedSlot.providerId,
  });

  // Update status to scheduled
  await client.propertyInquiries.updateStatus(inquiry.id, {
    id: inquiry.id,
    status: PropertyInquiryStatus.VIEWING_SCHEDULED,
    scheduledViewingDate: selectedSlot.startTimeUtcSec,
  });

  // For display only, convert to Date (multiply by 1000)
  const viewingTime = new Date(selectedSlot.startTimeUtcSec * 1000);
  console.log('Viewing scheduled for:', viewingTime.toISOString());
}
```

**Timestamp Format:** All timestamps use UTC seconds. The `startTimeUtcSec` value from slots passes directly to API calls—no conversion needed. Only multiply by 1000 when converting to JavaScript `Date` for display.

---

## Complete Example: Real Estate Agency Workflow

```typescript
import { WiilClient } from 'wiil-js';
import {
  PropertyType,
  PropertySubType,
  ListingType,
  ListingStatus,
  PropertyCondition,
  PropertyInquiryType,
  PropertyInquiryStatus,
  PreferredContactMethod
} from 'wiil-core-js';

async function realEstateWorkflow() {
  const client = new WiilClient({
    apiKey: process.env.WIIL_API_KEY!,
  });

  // 1. Create property categories
  const luxuryCategory = await client.propertyConfig.createCategory({
    name: 'Luxury Homes',
    description: 'Premium properties over $1M',
    propertyType: PropertyType.RESIDENTIAL,
    displayOrder: 1,
    isDefault: false,
  });

  console.log('Category created:', luxuryCategory.name);

  // 2. Create property address
  const address = await client.propertyConfig.createAddress({
    street: '100 Billionaire Row',
    city: 'Palm Beach',
    state: 'FL',
    postalCode: '33480',
    country: 'USA',
    neighborhood: 'Estates Section',
    coordinates: {
      latitude: 26.7056,
      longitude: -80.0364,
    },
    isVerified: false,
  });

  console.log('Address created:', address.street);

  // 3. Verify the address
  const verifiedAddress = await client.propertyConfig.verifyAddress(address.id);
  console.log('Address verified:', verifiedAddress.isVerified);

  // 4. Create property listing
  const property = await client.propertyConfig.create({
    categoryId: luxuryCategory.id,
    addressId: address.id,
    title: 'Oceanfront Estate with Private Beach',
    description: `
      Magnificent 8-bedroom estate on 2 acres with 200 feet of ocean frontage.
      Features include infinity pool, tennis court, and private dock.
    `,
    propertyType: PropertyType.RESIDENTIAL,
    propertySubType: PropertySubType.VILLA,
    listingType: ListingType.SALE,
    listingStatus: ListingStatus.ACTIVE,
    salePrice: 45000000,
    salePriceCurrency: 'USD',
    priceNegotiable: true,
    residentialDetails: {
      bedrooms: 8,
      bathrooms: 10,
      squareFootage: 15000,
      lotSize: 2,
      lotSizeUnit: 'acres',
      yearBuilt: 2020,
      floors: 3,
      hasPool: true,
    },
    features: {
      parkingSpaces: 6,
      amenities: [
        'Private beach',
        'Infinity pool',
        'Tennis court',
        'Home theater',
        'Wine cellar',
        'Smart home',
        'Private dock',
      ],
      utilities: ['Electric', 'Gas', 'Water', 'Fiber internet'],
    },
    condition: PropertyCondition.EXCELLENT,
    furnished: false,
    images: [
      'https://example.com/estate-exterior.jpg',
      'https://example.com/estate-pool.jpg',
      'https://example.com/estate-interior.jpg',
    ],
    virtualTourUrl: 'https://tour.example.com/estate-100',
    isActive: true,
    isFeatured: true,
    mlsNumber: 'MLS-FL-2024-00001',
  });

  console.log('Property listed:', property.title);
  console.log('Price: $', property.salePrice?.toLocaleString());

  // 5. Register the interested buyer as a customer
  const buyer = await client.customers.create({
    firstname: 'Richard',
    lastname: 'Branson',
    email: 'richard@example.com',
    phone_number: '+15550000001',
    preferred_contact_method: PreferredContactMethod.PHONE,
  });

  // 6. Receive inquiry from the buyer
  const inquiry = await client.propertyInquiries.create({
    propertyId: property.id,
    customerId: buyer.id,
    inquiryType: PropertyInquiryType.GENERAL,
    message: 'Interested in a private showing of this estate.',
    source: 'agent_referral',
    preferredViewingDate: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60),
    preferredViewingTime: '2:00 PM',
    interestedInBuying: true,
    budgetMin: 40000000,
    budgetMax: 50000000,
  });

  console.log('Inquiry received from:', buyer.firstname, buyer.lastname);

  // 7. Contact client and schedule viewing using available slots
  await client.propertyInquiries.updateStatus(inquiry.id, {
    id: inquiry.id,
    status: PropertyInquiryStatus.CONTACTED,
  });

  // Get available viewing slots for the property
  const viewingDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const localDate = viewingDate.toISOString().split('T')[0]; // YYYY-MM-DD
  const slotsResponse = await client.propertyInquiries.getViewingSlots(property.id, localDate);

  if (slotsResponse.slots.length === 0) {
    throw new Error('No viewing slots available');
  }

  // Select first available slot and use its UTC timestamp directly
  const selectedSlot = slotsResponse.slots[0];
  const scheduledInquiry = await client.propertyInquiries.updateStatus(inquiry.id, {
    id: inquiry.id,
    status: PropertyInquiryStatus.VIEWING_SCHEDULED,
    scheduledViewingDate: selectedSlot.startTimeUtcSec,
  });

  console.log('Viewing scheduled for:', new Date(selectedSlot.startTimeUtcSec * 1000));

  // 8. Complete viewing with positive feedback
  await client.propertyInquiries.updateStatus(inquiry.id, {
    id: inquiry.id,
    status: PropertyInquiryStatus.FOLLOW_UP,
    viewingCompleted: true,
    viewingNotes: 'Client very interested. Loved the private beach and dock.',
    followUpDate: Math.floor(Date.now() / 1000) + (1 * 24 * 60 * 60),
    followUpNotes: 'Client consulting with advisors, will call tomorrow.',
  });

  console.log('Viewing completed successfully');

  // 9. Client makes an offer
  const offerInquiry = await client.propertyInquiries.create({
    propertyId: property.id,
    customerId: buyer.id,
    inquiryType: PropertyInquiryType.OFFER,
    message: 'Offering $43,000,000 with 30-day close.',
    interestedInBuying: true,
    budgetMax: 43000000,
    notes: 'Buyer pre-qualified, cash offer',
  });

  console.log('Offer received: $', (43000000).toLocaleString());

  // 10. Update property status
  await client.propertyConfig.update({
    id: property.id,
    listingStatus: ListingStatus.UNDER_OFFER,
  });

  console.log('Property marked as under offer');

  // 11. Convert inquiry to transaction
  await client.propertyInquiries.update({
    id: offerInquiry.id,
    convertedToTransaction: true,
    transactionId: 'txn_estate_001',
    transactionType: 'purchase',
  });

  await client.propertyInquiries.updateStatus(offerInquiry.id, {
    id: offerInquiry.id,
    status: PropertyInquiryStatus.CONVERTED,
  });

  // 12. Mark property as sold
  await client.propertyConfig.update({
    id: property.id,
    listingStatus: ListingStatus.SOLD,
    isActive: false,
  });

  console.log('Property sold!');

  // 13. View inquiry history for the property
  const allInquiries = await client.propertyInquiries.getByProperty(property.id);
  console.log(`Property had ${allInquiries.data.length} inquiries`);

  // 14. Search for similar properties
  const similar = await client.propertyConfig.search('oceanfront', {
    page: 1,
    pageSize: 5,
  });

  console.log('Similar properties available:', similar.data.length);
}
```

---

## Best Practices

### Property Categories
- Create specific categories to organize listings effectively
- Use `displayOrder` to control category presentation
- Set one category as default for quick listing creation

### Property Addresses
- Always verify addresses before creating property listings
- Include coordinates for map-based property searches
- Store neighborhood information for local search filtering

### Property Listings
- Use descriptive titles that highlight key features
- Include `features` and the type-specific details (`residentialDetails`, `commercialDetails` or `landDetails`) for search filtering
- Upload multiple high-quality images
- Add virtual tour URLs for remote buyers
- Keep MLS numbers updated for syndication
- Set appropriate listing status throughout the sales cycle

### Property Inquiries
- Create or look up the customer first and link it with `customerId`
- Assign inquiries to agents promptly
- Track all customer interactions in notes
- Use status updates to manage pipeline
- Schedule follow-ups to maintain engagement
- Record viewing feedback for property improvements
- Convert inquiries to transactions when deals close

### Lead Management Workflow
Follow this typical lifecycle:
1. Inquiry received → 'new'
2. Agent contacts client → 'contacted'
3. Viewing scheduled → 'viewing_scheduled'
4. Post-viewing follow-up → 'follow_up'
5. Deal closed → 'converted'
6. Or no longer interested → 'closed'

---

## Troubleshooting

### Problem: Category not found

**Error:** `getCategory` (and `create` with an unknown `categoryId`) throws a `WiilAPIError` from the API, with `statusCode` 404 when the category does not exist.

**Solution:**
Look up the category before creating a property and handle the not-found case:
```typescript
import { WiilAPIError } from 'wiil-js';

try {
  const category = await client.propertyConfig.getCategory('cat_123');
  await client.propertyConfig.create({
    categoryId: category.id,
    // ... other fields
  });
} catch (error) {
  if (error instanceof WiilAPIError && error.statusCode === 404) {
    console.error('Category not found:', error.message);
  }
}
```

### Problem: Address not verified

The SDK does not check an address's verification status before creating a listing. If your workflow requires verified addresses, or the API rejects a listing because its address is unverified, verify it first:
```typescript
const address = await client.propertyConfig.getAddress('addr_123');
if (!address.isVerified) {
  await client.propertyConfig.verifyAddress('addr_123');
}
```

### Problem: Property type and sub-type don't match

The SDK accepts any `PropertySubType` with any `PropertyType`, so a mismatched pair is not caught client-side. Keep the pair consistent, and use the details object that matches the type:
```typescript
// Correct
propertyType: PropertyType.RESIDENTIAL,
propertySubType: PropertySubType.HOUSE, // residential subtype
residentialDetails: { bedrooms: 3, bathrooms: 2, squareFootage: 1800 },

// Incorrect
propertyType: PropertyType.RESIDENTIAL,
propertySubType: PropertySubType.WAREHOUSE, // commercial subtype
```

### Problem: Inquiry rejected for customer fields

**Error:**
TypeScript reports that `customer` does not exist on the inquiry create input, or `customers.create` throws a `WiilValidationError` whose `details` include "Invalid phone number format".

**Solution:**
`propertyInquiries.create` takes a `customerId`, not a nested `customer` object; the `customer` on a returned inquiry is populated by the API. Find or create the customer with `client.customers` first. Customer fields use the customer schema names (`firstname`, `lastname`, `phone_number`, `preferred_contact_method`), and `phone_number` must be in E.164 form (`+15551234567`, no dashes or spaces):
```typescript
const existing = await client.customers.getByEmail('john@example.com');
const customer = existing ?? await client.customers.create({
  firstname: 'John',
  lastname: 'Doe',
  email: 'john@example.com',
  phone_number: '+15551234567',
  preferred_contact_method: PreferredContactMethod.EMAIL,
});

const inquiry = await client.propertyInquiries.create({
  propertyId: 'prop_123',
  customerId: customer.id,
  inquiryType: PropertyInquiryType.GENERAL,
  // ... other fields
});
```

### Problem: Listing status transition rejected

The SDK accepts any `ListingStatus` on update; it does not enforce an order. If the API rejects a status change, follow the standard lifecycle:
- DRAFT → ACTIVE → UNDER_OFFER → SOLD/LEASED
- Any status → WITHDRAWN
