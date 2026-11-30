# Outbound Communications Guide

Enterprise-grade notifications without the infrastructure burden

---

## The Problem You're Not Solving Anymore

Building a production notification system typically means:

- **Weeks of provider integration** — SMTP configuration, SMS gateway contracts, telephony stack setup
- **Template management sprawl** — Hardcoded strings, no version control, developer bottlenecks for copy changes
- **Reliability engineering** — Retry logic, queue management, rate limiting, failure handling
- **Multi-channel fragmentation** — Different APIs, different patterns, different monitoring for each channel
- **Compliance overhead** — Audit trails, unsubscribe handling, delivery confirmation, GDPR considerations

The WIIL Outbound Communications system eliminates this entire layer. Your application sends a single API call. The platform handles everything else.

---

## What You Get

### Unified Multi-Channel Delivery

One SDK, one pattern, three channels. Learn it once:

```typescript
// Email
await client.outboundEmails.create({ to: [{ email }], subject, bodyHtml, templateId, variables });

// SMS
await client.outboundSms.create({ to, body, templateId, variables });

// Voice Call
await client.outboundCalls.create({ to, agentConfigurationId, scheduleType: ScheduleType.IMMEDIATE });
```

Same structure. Same error handling. Same status tracking. Your code stays clean regardless of channel.

Required fields: email needs `to`, `subject` and `bodyHtml` (also when using a template); SMS needs `to` and `body`; a call needs `to`, `scheduleType` and one caller source (`from`, `phoneConfigurationId` or `agentConfigurationId`). `variables` fills `{{placeholders}}`; `scheduledAt` is a Unix timestamp in milliseconds.

### Centralized Template Management

Templates live in the platform, not your codebase:

- **Marketing updates copy** — No developer involvement, no code deploy
- **Brand consistency enforced** — One source of truth across all channels
- **Variable validation** — Required fields caught at send time, not in production
- **Preview before sending** — Render templates with test data to verify output

```typescript
// Create once
const template = await client.outboundTemplates.createEmailTemplate({
  name: 'Order Shipped',
  code: 'order_shipped',
  channel: OutboundTemplateChannel.EMAIL,
  subjectTemplate: 'Your order #{{orderNumber}} is on the way',
  bodyHtmlTemplate: '<h1>{{customerName}}, your order shipped!</h1>',
  variables: [
    { key: 'customerName', required: true },
    { key: 'orderNumber', required: true },
  ],
});

// Use everywhere
await client.outboundEmails.create({
  to: [{ email: customer.email }],
  templateId: template.id,
  subject: template.subjectTemplate,
  bodyHtml: template.bodyHtmlTemplate,
  variables: { customerName: 'Jane', orderNumber: 'ORD-5521' },
});
```

### Production Infrastructure — Already Built

What the platform handles so you don't have to:

| Concern        | Platform Responsibility                                |
| -------------- | ------------------------------------------------------ |
| **Delivery**   | Provider failover, retry with exponential backoff      |
| **Queuing**    | High-volume batching, rate limiting, priority handling |
| **Scheduling** | Future sends, timezone-aware delivery windows          |
| **Tracking**   | Delivery status, bounce handling, engagement metrics   |
| **Compliance** | Audit logs, unsubscribe management, data retention     |
| **Monitoring** | Delivery dashboards, failure alerts, channel health    |

You call `.create()`. The platform ensures it arrives.

---

## Use Cases

The examples below send from templates. `templateId` takes a template ID, and requests still need their content fields (`subject` + `bodyHtml`, or `body`), so these two helpers resolve a template code to a channel-typed template:

```typescript
import { OutboundTemplateChannel, ScheduleType } from 'wiil-core-js';

async function emailTemplate(code: string) {
  const template = await client.outboundTemplates.getByCode(code);
  if (template.channel !== OutboundTemplateChannel.EMAIL) throw new Error(`${code} is not an email template`);
  return template;
}

async function smsTemplate(code: string) {
  const template = await client.outboundTemplates.getByCode(code);
  if (template.channel !== OutboundTemplateChannel.SMS) throw new Error(`${code} is not an SMS template`);
  return template;
}
```

### Transactional Notifications

High-reliability, time-sensitive messages triggered by user actions:

```typescript
// Order confirmation — immediate
const confirmation = await emailTemplate('order_confirmation');
await client.outboundEmails.create({
  to: [{ email: order.customerEmail }],
  templateId: confirmation.id,
  subject: confirmation.subjectTemplate,
  bodyHtml: confirmation.bodyHtmlTemplate,
  variables: {
    orderNumber: order.id,
    total: order.total,
    items: order.items.map(i => i.name).join(', '),
  },
});

// Shipping update — with tracking
const shipping = await smsTemplate('shipping_update');
await client.outboundSms.create({
  to: order.customerPhone,
  from: businessPhone,
  templateId: shipping.id,
  body: shipping.bodyTemplate,
  variables: {
    trackingUrl: shipment.trackingUrl,
  },
});
```

### Appointment & Booking Reminders

Reduce no-shows with automated multi-channel reminders:

```typescript
// 24-hour reminder via SMS (appointment.startsAt is Unix milliseconds)
const reminder = await smsTemplate('appointment_reminder_24h');
await client.outboundSms.create({
  to: appointment.customerPhone,
  from: businessPhone,
  templateId: reminder.id,
  body: reminder.bodyTemplate,
  variables: {
    serviceName: appointment.serviceName,
    dateTime: formatDateTime(appointment.startsAt),
    location: appointment.location,
  },
  scheduledAt: appointment.startsAt - (24 * 60 * 60 * 1000), // 24 hours before
});

// Same-day confirmation call
await client.outboundCalls.create({
  to: appointment.customerPhone,
  from: businessPhone,
  agentConfigurationId: 'appointment_confirmation_agent',
  scheduleType: ScheduleType.SCHEDULED,
  scheduledAt: appointment.startsAt - (2 * 60 * 60 * 1000), // 2 hours before
});
```

### Verification & Security

Two-factor authentication without third-party dependencies:

```typescript
const code = generateVerificationCode();
const verification = await smsTemplate('verification_code');

await client.outboundSms.create({
  to: user.phone,
  from: businessPhone,
  templateId: verification.id,
  body: verification.bodyTemplate,
  variables: { code },
});

// Template: "Your verification code is {{code}}. Valid for 10 minutes."
```

### Reservation Confirmations

Multi-channel confirmation for bookings:

```typescript
// Email with full details
const confirmedEmail = await emailTemplate('reservation_confirmed');
await client.outboundEmails.create({
  to: [{ email: guest.email, name: guest.name }],
  templateId: confirmedEmail.id,
  subject: confirmedEmail.subjectTemplate,
  bodyHtml: confirmedEmail.bodyHtmlTemplate,
  variables: {
    guestName: guest.name,
    checkIn: reservation.checkIn,
    checkOut: reservation.checkOut,
    roomType: reservation.roomType,
    confirmationCode: reservation.code,
  },
});

// SMS with essential info
const confirmedSms = await smsTemplate('reservation_confirmed_sms');
await client.outboundSms.create({
  to: guest.phone,
  from: businessPhone,
  templateId: confirmedSms.id,
  body: confirmedSms.bodyTemplate,
  variables: {
    confirmationCode: reservation.code,
    checkIn: reservation.checkIn,
  },
});
```

### Proactive Customer Outreach

AI-powered outbound calls for follow-ups, surveys, and re-engagement:

```typescript
// Post-service follow-up call
await client.outboundCalls.create({
  to: customer.phone,
  from: businessPhone,
  agentConfigurationId: 'satisfaction_survey_agent',
  scheduleType: ScheduleType.SCHEDULED,
  scheduledAt: serviceCompletedAt + (24 * 60 * 60 * 1000), // Next day (milliseconds)
  maxDuration: 300, // 5 minutes
  maxRetries: 2,
});
```

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────────────┐
│                        YOUR APPLICATION                             │
│                                                                     │
│   client.outboundEmails.create()  ←  Single API call               │
│   client.outboundSms.create()                                       │
│   client.outboundCalls.create()                                     │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     WIIL PLATFORM LAYER                             │
│                                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌────────────┐ │
│  │  Template   │  │   Queue     │  │   Retry     │  │  Status    │ │
│  │  Rendering  │  │  Management │  │   Logic     │  │  Tracking  │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └────────────┘ │
│                                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌────────────┐ │
│  │   Rate      │  │  Provider   │  │  Delivery   │  │   Audit    │ │
│  │  Limiting   │  │  Failover   │  │ Optimization│  │   Logs     │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └────────────┘ │
└───────────────────────────────┬─────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    PROVIDER INTEGRATIONS                            │
│                                                                     │
│      ┌───────────┐      ┌───────────┐      ┌───────────┐           │
│      │   Email   │      │    SMS    │      │ Telephony │           │
│      │ Providers │      │ Gateways  │      │  Stack    │           │
│      └───────────┘      └───────────┘      └───────────┘           │
│                                                                     │
│      SendGrid, SES,     Twilio, Vonage,    SIP, PSTN,              │
│      Mailgun, etc.      MessageBird        WebRTC                   │
└─────────────────────────────────────────────────────────────────────┘
```

**You own the top layer.** The platform owns everything else.

---

## Implementation Reference

### Setup

```typescript
import { WiilClient } from 'wiil-js';
import {
  OutboundTemplateChannel,
  CallRequestStatus,
  EmailStatus,
  ScheduleType,
} from 'wiil-core-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });
```

---

### Templates

Templates are the foundation. Create them once, use them across your entire application.

#### Email Template Creation

```typescript
const template = await client.outboundTemplates.createEmailTemplate({
  name: 'Welcome Email',
  code: 'welcome',
  channel: OutboundTemplateChannel.EMAIL,
  subjectTemplate: 'Welcome to {{companyName}}, {{firstName}}!',
  bodyHtmlTemplate: `
    <h1>Welcome, {{firstName}}!</h1>
    <p>Thank you for joining {{companyName}}.</p>
  `,
  bodyTextTemplate: 'Welcome, {{firstName}}! Thank you for joining {{companyName}}.',
  variables: [
    { key: 'firstName', required: true },
    { key: 'companyName', required: true },
  ],
});
```

#### SMS Template Creation

```typescript
const template = await client.outboundTemplates.createSmsTemplate({
  name: 'Verification Code',
  code: 'verify',
  channel: OutboundTemplateChannel.SMS,
  bodyTemplate: 'Your {{companyName}} code is {{code}}. Valid for 10 minutes.',
  variables: [
    { key: 'code', required: true },
    { key: 'companyName', required: true },
  ],
});
```

#### WhatsApp Template Creation

```typescript
const template = await client.outboundTemplates.createWhatsappTemplate({
  name: 'Shipping Update',
  code: 'shipping_update_whatsapp',
  channel: OutboundTemplateChannel.WHATSAPP,
  bodyTemplate: 'Your order {{orderNumber}} has shipped! Track: {{trackingUrl}}',
  variables: [
    { key: 'orderNumber', required: true },
    { key: 'trackingUrl', required: true },
  ],
  tags: ['shipping'],
});
```

Templates are created active (`isActive` defaults to `true`); `tags` and `variables` default to `[]`.

#### Template Operations

```typescript
// Get by ID
const byId = await client.outboundTemplates.get('template_123');

// Get by code (useful for deployment-independent references)
const template = await client.outboundTemplates.getByCode('welcome');

// Get templates for a channel (paginated: { data, meta })
const emailTemplates = await client.outboundTemplates.getByChannel(
  OutboundTemplateChannel.EMAIL
);

// Get templates by tags (paginated)
const shippingTemplates = await client.outboundTemplates.getByTags(['shipping']);

// List all templates (paginated)
const all = await client.outboundTemplates.list({ page: 1, pageSize: 20 });

// Update email template
await client.outboundTemplates.updateEmailTemplate({
  id: template.id,
  subjectTemplate: 'Updated: Welcome to {{companyName}}!',
});

// Update SMS / WhatsApp template
await client.outboundTemplates.updateSmsTemplate({
  id: 'sms_template_123',
  bodyTemplate: 'Your code: {{code}}. Expires in 5 min.',
});
await client.outboundTemplates.updateWhatsappTemplate({
  id: 'whatsapp_template_123',
  bodyTemplate: 'Order {{orderNumber}} shipped: {{trackingUrl}}',
});

// Activate/deactivate (inactive templates cannot be used)
await client.outboundTemplates.deactivate(template.id);
await client.outboundTemplates.activate(template.id);

// Preview: render(templateId, customerId, variables?)
// customerId resolves customer-scoped variables; variables fills the rest
const preview = await client.outboundTemplates.render(template.id, 'customer_123', {
  firstName: 'Test',
  companyName: 'Acme Corp',
});
console.log(preview.subject, preview.bodyHtml); // email; SMS/WhatsApp render `body`

// Delete
await client.outboundTemplates.delete(template.id);
```

---

### Emails

#### Send with Template

```typescript
const template = await client.outboundTemplates.getByCode('order_confirmation');
if (template.channel !== OutboundTemplateChannel.EMAIL) throw new Error('Not an email template');

const result = await client.outboundEmails.create({
  to: [{ email: 'customer@example.com', name: 'Jane Doe' }],
  templateId: template.id,
  subject: template.subjectTemplate,    // subject and bodyHtml are always required
  bodyHtml: template.bodyHtmlTemplate,
  variables: {
    customerName: 'Jane',
    orderNumber: 'ORD-12345',
    total: '149.99',
  },
});
```

#### Send with Direct Content

```typescript
const result = await client.outboundEmails.create({
  to: [{ email: 'customer@example.com', name: 'Jane Doe' }],
  subject: 'Your receipt',
  bodyHtml: '<h1>Thank you for your purchase!</h1>',
  bodyText: 'Thank you for your purchase!',
  replyTo: 'support@example.com',
});
```

#### Multiple Recipients

```typescript
const result = await client.outboundEmails.create({
  to: [
    { email: 'alice@example.com', name: 'Alice' },
    { email: 'bob@example.com', name: 'Bob' },
  ],
  cc: [{ email: 'manager@example.com' }],
  bcc: [{ email: 'archive@example.com' }],
  subject: 'Team update for {{week}}',
  bodyHtml: '<p>Here is the team update for {{week}}.</p>',
  variables: { week: 'June 23' },
});
```

#### Batch Send

Up to 50 requests per call. Every item is validated before sending (a `WiilValidationError` is thrown for an invalid item or more than 50); the platform then creates each item independently:

```typescript
const batch = await client.outboundEmails.createBatch([
  { to: [{ email: 'alice@example.com' }], subject: 'Hello', bodyHtml: '<p>Hi Alice!</p>' },
  { to: [{ email: 'bob@example.com' }], subject: 'Hello', bodyHtml: '<p>Hi Bob!</p>' },
]);
console.log(`Created ${batch.created.length}, failed ${batch.failed.length}`);
batch.failed.forEach(({ index, error }) => console.log(`Item ${index}: ${error}`));
```

`outboundSms.createBatch()` and `outboundCalls.createBatch()` work the same way.

#### Email Operations

```typescript
// Get by ID
const email = await client.outboundEmails.get('email_123');

// Query by status (paginated: { data, meta })
const pending = await client.outboundEmails.getByStatus(EmailStatus.PENDING);
const sent = await client.outboundEmails.getByStatus(EmailStatus.SENT, { page: 1, pageSize: 50 });

// Query by template
const fromTemplate = await client.outboundEmails.getByTemplate('template_123');

// List all (paginated)
const all = await client.outboundEmails.list({ page: 1, pageSize: 20 });

// Update (before sending)
await client.outboundEmails.update({ id: email.id, subject: 'Updated subject' });

// Delete
await client.outboundEmails.delete(email.id);
```

---

### SMS

#### Send with Template

```typescript
const template = await client.outboundTemplates.getByCode('verification_code');
if (template.channel !== OutboundTemplateChannel.SMS) throw new Error('Not an SMS template');

const result = await client.outboundSms.create({
  to: '+14155551234',
  from: '+14155555678',
  templateId: template.id,
  body: template.bodyTemplate, // body is always required
  variables: { code: '847291' },
});
```

#### Send with Direct Content

```typescript
const result = await client.outboundSms.create({
  to: '+14155551234',
  from: '+14155555678',
  body: 'Your appointment is confirmed for tomorrow at 2 PM.',
  maxRetries: 2,
});
```

#### SMS Operations

```typescript
// Get by ID
const sms = await client.outboundSms.get('sms_123');

// Query by status (SMS requests use the CallRequestStatus lifecycle; paginated)
const pending = await client.outboundSms.getByStatus(CallRequestStatus.PENDING);
const failed = await client.outboundSms.getByStatus(CallRequestStatus.FAILED);

// Query by template
const fromTemplate = await client.outboundSms.getByTemplate('template_123');

// List all (paginated)
const all = await client.outboundSms.list({ page: 1, pageSize: 20 });

// Update (before sending)
await client.outboundSms.update({ id: sms.id, body: 'Updated message' });

// Delete
await client.outboundSms.delete(sms.id);
```

---

### Calls

#### Immediate Call

```typescript
const result = await client.outboundCalls.create({
  to: '+14155551234',
  from: '+14155555678',
  agentConfigurationId: 'support_agent',
  scheduleType: ScheduleType.IMMEDIATE,
  maxDuration: 300, // 5 minutes
  maxRetries: 2,
});
```

#### Scheduled Call

```typescript
const result = await client.outboundCalls.create({
  to: '+14155551234',
  from: '+14155555678',
  agentConfigurationId: 'survey_agent',
  scheduleType: ScheduleType.SCHEDULED,
  scheduledAt: Date.now() + (2 * 60 * 60 * 1000), // 2 hours from now (Unix milliseconds)
  maxDuration: 600,
  maxRetries: 3,
});
```

#### Call Operations

```typescript
// Get by ID
const call = await client.outboundCalls.get('call_123');

// Query by agent
const agentCalls = await client.outboundCalls.getByAgent('agent_config_123');

// Query by status (paginated: { data, meta })
const pending = await client.outboundCalls.getByStatus(CallRequestStatus.PENDING);
const completed = await client.outboundCalls.getByStatus(CallRequestStatus.COMPLETED);

// List all (paginated)
const all = await client.outboundCalls.list({ page: 1, pageSize: 20 });

// Update (reschedule)
await client.outboundCalls.update({
  id: call.id,
  scheduleType: ScheduleType.SCHEDULED,
  scheduledAt: Date.now() + (4 * 60 * 60 * 1000), // 4 hours from now
});

// Set status directly
await client.outboundCalls.updateStatus(call.id, CallRequestStatus.SCHEDULED);

// Cancel (returns the cancelled call request)
const cancelled = await client.outboundCalls.cancel(call.id);

// Delete
await client.outboundCalls.delete(call.id);
```

---

### Status Enums

```typescript
import {
  OutboundTemplateChannel,
  CallRequestStatus,
  EmailStatus,
  ScheduleType,
} from 'wiil-core-js';

// Template channels ('EMAIL', 'SMS', 'WHATSAPP')
OutboundTemplateChannel.EMAIL
OutboundTemplateChannel.SMS
OutboundTemplateChannel.WHATSAPP

// Call schedule types ('immediate', 'scheduled', 'recurring')
ScheduleType.IMMEDIATE
ScheduleType.SCHEDULED
ScheduleType.RECURRING

// Call AND SMS request statuses (default: 'pending')
CallRequestStatus.PENDING       // 'pending'
CallRequestStatus.SCHEDULED     // 'scheduled'
CallRequestStatus.IN_PROGRESS   // 'in_progress'
CallRequestStatus.COMPLETED     // 'completed'
CallRequestStatus.FAILED        // 'failed'
CallRequestStatus.CANCELLED     // 'cancelled'

// Email statuses (default: 'pending')
EmailStatus.PENDING             // 'pending'
EmailStatus.SCHEDULED           // 'scheduled'
EmailStatus.IN_PROGRESS         // 'in_progress'
EmailStatus.QUEUED              // 'queued'
EmailStatus.SENT                // 'sent'
EmailStatus.RECEIVED            // 'received' (inbound email)
EmailStatus.DELIVERED           // 'delivered'
EmailStatus.OPENED              // 'opened'
EmailStatus.CLICKED             // 'clicked'
EmailStatus.BOUNCED             // 'bounced'
EmailStatus.FAILED              // 'failed'
EmailStatus.COMPLAINED          // 'complained'
EmailStatus.CANCELLED           // 'cancelled'
```

`SmsRequest.status` is a `CallRequestStatus`, so query SMS with `outboundSms.getByStatus(CallRequestStatus.…)`. (`wiil-core-js` also exports a `SmsStatus` enum, but SMS requests do not use it.)

---

## Complete Example: Multi-Channel Notification System

```typescript
import { WiilClient } from 'wiil-js';
import { OutboundTemplateChannel } from 'wiil-core-js';

const client = new WiilClient({ apiKey: process.env.WIIL_API_KEY! });
const BUSINESS_PHONE = '+14155555678';

interface Order {
  id: string;
  total: number;
  customer: { name: string; email: string; phone: string };
}
interface Shipment {
  trackingUrl: string;
}

async function initializeNotificationSystem() {
  // 1. Create your template library (templates are created active)
  const templates = {
    orderConfirmation: await client.outboundTemplates.createEmailTemplate({
      name: 'Order Confirmation',
      code: 'order_confirmation',
      channel: OutboundTemplateChannel.EMAIL,
      subjectTemplate: 'Order #{{orderNumber}} Confirmed',
      bodyHtmlTemplate: `
        <h1>Thank you, {{customerName}}!</h1>
        <p>Your order #{{orderNumber}} is confirmed.</p>
        <p><strong>Total:</strong> \${{total}}</p>
      `,
      bodyTextTemplate: 'Order #{{orderNumber}} confirmed. Total: ${{total}}',
      variables: [
        { key: 'customerName', required: true },
        { key: 'orderNumber', required: true },
        { key: 'total', required: true },
      ],
    }),

    shippingUpdate: await client.outboundTemplates.createSmsTemplate({
      name: 'Shipping Update',
      code: 'shipping_update',
      channel: OutboundTemplateChannel.SMS,
      bodyTemplate: 'Your order #{{orderNumber}} shipped! Track: {{trackingUrl}}',
      variables: [
        { key: 'orderNumber', required: true },
        { key: 'trackingUrl', required: true },
      ],
    }),

    verificationCode: await client.outboundTemplates.createSmsTemplate({
      name: 'Verification Code',
      code: 'verification',
      channel: OutboundTemplateChannel.SMS,
      bodyTemplate: 'Your code is {{code}}. Valid for 10 minutes.',
      variables: [{ key: 'code', required: true }],
    }),
  };

  console.log('Notification system initialized');
  return templates;
}

// 2. Resolve template codes at send time (IDs differ per environment)
async function emailTemplate(code: string) {
  const template = await client.outboundTemplates.getByCode(code);
  if (template.channel !== OutboundTemplateChannel.EMAIL) throw new Error(`${code} is not an email template`);
  return template;
}

async function smsTemplate(code: string) {
  const template = await client.outboundTemplates.getByCode(code);
  if (template.channel !== OutboundTemplateChannel.SMS) throw new Error(`${code} is not an SMS template`);
  return template;
}

// Usage in your application
async function onOrderPlaced(order: Order) {
  // Email confirmation
  const template = await emailTemplate('order_confirmation');
  await client.outboundEmails.create({
    to: [{ email: order.customer.email, name: order.customer.name }],
    templateId: template.id,
    subject: template.subjectTemplate,
    bodyHtml: template.bodyHtmlTemplate,
    bodyText: template.bodyTextTemplate ?? undefined,
    variables: {
      customerName: order.customer.name,
      orderNumber: order.id,
      total: order.total.toFixed(2),
    },
  });
}

async function onOrderShipped(order: Order, shipment: Shipment) {
  // SMS notification
  const template = await smsTemplate('shipping_update');
  await client.outboundSms.create({
    to: order.customer.phone,
    from: BUSINESS_PHONE,
    templateId: template.id,
    body: template.bodyTemplate,
    variables: {
      orderNumber: order.id,
      trackingUrl: shipment.trackingUrl,
    },
  });
}

async function sendVerificationCode(phone: string, code: string) {
  const template = await smsTemplate('verification');
  await client.outboundSms.create({
    to: phone,
    from: BUSINESS_PHONE,
    templateId: template.id,
    body: template.bodyTemplate,
    variables: { code },
  });
}
```

---

## Best Practices

### Use Template Codes, Not IDs

Template IDs change between environments. Codes are stable:

```typescript
// Fragile — ID differs per environment
templateId: 'tmpl_abc123'

// Robust — code is consistent
const template = await client.outboundTemplates.getByCode('order_confirmation');
if (template.channel === OutboundTemplateChannel.EMAIL) {
  await client.outboundEmails.create({
    to: [{ email: 'customer@example.com' }],
    templateId: template.id,
    subject: template.subjectTemplate,
    bodyHtml: template.bodyHtmlTemplate,
    variables: { customerName: 'Jane', orderNumber: 'ORD-12345', total: '149.99' },
  });
}
```

### Validate Templates Before Go-Live

```typescript
// render() takes the template ID (not the code) and a customer ID
const template = await client.outboundTemplates.getByCode('order_confirmation');
const preview = await client.outboundTemplates.render(template.id, 'test_customer_id', {
  customerName: 'Test User',
  orderNumber: 'TEST-001',
  total: '99.99',
});

// Verify output before using the template
console.log(preview.subject);
console.log(preview.bodyHtml);
```

### Handle Status Appropriately

```typescript
const result = await client.outboundEmails.create({
  to: [{ email: 'customer@example.com' }],
  subject: 'Your receipt',
  bodyHtml: '<p>Thank you for your purchase!</p>',
});

// create() returns the email request itself; a new request is 'pending', not sent.
// Check delivery later with get() or getByStatus().
if (result.status === EmailStatus.PENDING) {
  console.log(`Email accepted: ${result.id}`);
}
```

### Phone Number Format

Always use E.164 format for phone numbers:

```typescript
// Correct
to: '+14155551234'

// Incorrect
to: '(415) 555-1234'
to: '415-555-1234'
```

---

## Troubleshooting

| Issue                            | Cause                                                     | Solution                                                                                                                  |
| -------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `WiilValidationError` on create  | Missing required field                                    | Email: `subject` + `bodyHtml`; SMS: `body`; call: `scheduleType` and `from`/`phoneConfigurationId`/`agentConfigurationId` |
| "Required variable not provided" | Missing template variable                                 | Include all required variables in `variables`                                                                             |
| "Template not found"             | Code passed as `templateId`, template missing or inactive | Resolve codes with `getByCode()`; verify it exists and call `activate()`                                                  |
| Batch rejected before sending    | More than 50 items or an invalid item                     | Split into batches of at most 50; fix the item at the reported index                                                      |
| "Invalid phone number"           | Wrong format                                              | Use E.164 format: `+[country][number]`                                                                                    |
| Email not delivered              | Various                                                   | Check status via `get()` / `getByStatus()`, verify recipient                                                              |

---

[Back to Examples](./README.md)
