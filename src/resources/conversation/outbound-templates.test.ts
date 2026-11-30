/**
 * @fileoverview Tests for Outbound Templates resource.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import nock from 'nock';
import { WiilClient } from '../../client/WiilClient';
import {
  EmailTemplate,
  SmsTemplate,
  CreateSmsTemplate,
  OutboundTemplateChannel,
  PaginatedResultType,
} from 'wiil-core-js';
import { RenderedOutboundTemplate } from './outbound-templates';

const BASE_URL = 'https://api.wiil.io/v1';
const API_KEY = 'test-api-key';

const createSmsTemplate = (overrides: Partial<SmsTemplate> = {}): SmsTemplate => ({
  id: 'template_sms',
  name: 'Appointment Reminder',
  code: 'appt_reminder',
  channel: OutboundTemplateChannel.SMS,
  isActive: true,
  variables: [{ key: 'date', required: true }],
  tags: ['reminders'],
  bodyTemplate: 'Reminder: your appointment is on {{date}}.',
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  ...overrides,
});

const createEmailTemplate = (overrides: Partial<EmailTemplate> = {}): EmailTemplate => ({
  id: 'template_email',
  name: 'Welcome Email',
  code: 'welcome email',
  channel: OutboundTemplateChannel.EMAIL,
  isActive: true,
  variables: [{ key: 'name', required: true }],
  tags: ['onboarding'],
  subjectTemplate: 'Welcome, {{name}}!',
  bodyHtmlTemplate: '<h1>Hello {{name}}</h1>',
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  ...overrides,
});

const apiResponse = <T>(data: T) => ({
  success: true,
  data,
  metadata: { timestamp: Date.now(), version: 'v1' },
});

const page = <T>(data: T[]): PaginatedResultType<T> => ({
  data,
  meta: {
    page: 1,
    pageSize: 20,
    totalCount: data.length,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
});

describe('OutboundTemplatesResource', () => {
  let client: WiilClient;

  beforeEach(() => {
    client = new WiilClient({
      apiKey: API_KEY,
      baseUrl: BASE_URL,
    });
  });

  afterEach(() => {
    nock.cleanAll();
  });

  describe('createSmsTemplate', () => {
    it('should post the template to the SMS route', async () => {
      const input: CreateSmsTemplate = {
        name: 'Appointment Reminder',
        code: 'appt_reminder',
        channel: OutboundTemplateChannel.SMS,
        isActive: true,
        variables: [{ key: 'date', required: true }],
        tags: ['reminders'],
        bodyTemplate: 'Reminder: your appointment is on {{date}}.',
      };

      nock(BASE_URL)
        .post('/outbound-templates/sms', input)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createSmsTemplate()));

      const result = await client.outboundTemplates.createSmsTemplate(input);

      expect(result.id).toBe('template_sms');
      expect(result.channel).toBe(OutboundTemplateChannel.SMS);
    });
  });

  describe('getByCode', () => {
    it('should URL-encode the template code', async () => {
      nock(BASE_URL)
        .get('/outbound-templates/by-code/welcome%20email')
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createEmailTemplate()));

      const result = await client.outboundTemplates.getByCode('welcome email');

      expect(result.code).toBe('welcome email');
    });
  });

  describe('getByTags', () => {
    it('should send the tags as one comma-separated value', async () => {
      nock(BASE_URL)
        .get('/outbound-templates/by-tags')
        .query({ tags: 'reminders,onboarding' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(page([createSmsTemplate(), createEmailTemplate()])));

      const result = await client.outboundTemplates.getByTags(['reminders', 'onboarding']);

      expect(result.data).toHaveLength(2);
    });
  });

  describe('updateSmsTemplate', () => {
    it('should patch the template on the SMS route', async () => {
      const updateData = { id: 'template_sms', bodyTemplate: 'Updated: {{date}}' };

      nock(BASE_URL)
        .patch('/outbound-templates/sms/template_sms', updateData)
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(createSmsTemplate({ bodyTemplate: 'Updated: {{date}}' })));

      const result = await client.outboundTemplates.updateSmsTemplate(updateData);

      expect(result.bodyTemplate).toBe('Updated: {{date}}');
    });
  });

  describe('render', () => {
    it('should render a template for a customer with variables', async () => {
      const rendered: RenderedOutboundTemplate = {
        channel: OutboundTemplateChannel.EMAIL,
        subject: 'Welcome, John!',
        bodyHtml: '<h1>Hello John</h1>',
        bodyText: null,
      };

      nock(BASE_URL)
        .post('/outbound-templates/template_email/render', {
          customerId: 'customer_1',
          variables: { name: 'John', visits: 3 },
        })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(rendered));

      const result = await client.outboundTemplates.render('template_email', 'customer_1', {
        name: 'John',
        visits: 3,
      });

      expect(result.channel).toBe(OutboundTemplateChannel.EMAIL);
      expect(result.subject).toBe('Welcome, John!');
    });

    it('should omit variables when none are given', async () => {
      const rendered: RenderedOutboundTemplate = {
        channel: OutboundTemplateChannel.SMS,
        body: 'Reminder: your appointment is on Monday.',
      };

      nock(BASE_URL)
        .post('/outbound-templates/template_sms/render', { customerId: 'customer_1' })
        .matchHeader('X-Wiil-Api-Key', API_KEY)
        .reply(200, apiResponse(rendered));

      const result = await client.outboundTemplates.render('template_sms', 'customer_1');

      expect(result.body).toBe('Reminder: your appointment is on Monday.');
    });
  });
});
