const { z } = require('zod');
const { INTENTS, ALLOWED_INTENTS } = require('../../../../shared/constants/intents');

const toolSchemas = {
  [INTENTS.SEND_SMS]: z.object({
    contact_name: z.string().min(1),
    message: z.string().min(1),
  }),
  [INTENTS.SEND_WHATSAPP]: z.object({
    contact_name: z.string().min(1),
    message: z.string().min(1),
  }),
  [INTENTS.READ_EMAILS]: z.object({
    limit: z.number().int().min(1).max(20).optional().default(5),
    query: z.string().optional(),
  }),
  [INTENTS.SEND_EMAIL]: z.object({
    recipient: z.string().min(3),
    subject: z.string().min(1),
    body: z.string().min(1),
  }),
  [INTENTS.REPLY_EMAIL]: z.object({
    email_id: z.string().min(1),
    body: z.string().min(1),
  }),
  [INTENTS.MAKE_CALL]: z.object({
    contact_name: z.string().min(1),
  }),
  [INTENTS.SET_ALARM]: z.object({
    time: z.string().min(1),
    label: z.string().optional().default('Ultron Alarm'),
  }),
  [INTENTS.CREATE_REMINDER]: z.object({
    title: z.string().min(1),
    due_at: z.string().min(1),
  }),
  [INTENTS.CREATE_EVENT]: z.object({
    title: z.string().min(1),
    start_time: z.string().min(1),
    end_time: z.string().optional(),
    attendees: z.array(z.string()).optional().default([]),
    description: z.string().optional().default(''),
  }),
  [INTENTS.GET_WEATHER]: z.object({
    city: z.string().optional(),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
  }),
  [INTENTS.GET_NEWS]: z.object({
    topic: z.string().optional(),
    country: z.string().optional(),
  }),
  [INTENTS.GET_BATTERY]: z.object({}),
  [INTENTS.READ_NOTIFICATIONS]: z.object({
    app_filter: z.string().optional(),
    limit: z.number().int().min(1).max(20).optional().default(5),
  }),
  [INTENTS.DAILY_SUMMARY]: z.object({
    date: z.string().optional(),
  }),
};

const aiResponseSchema = z.object({
  intent: z.enum(ALLOWED_INTENTS),
  parameters: z.record(z.any()).default({}),
  requires_confirmation: z.boolean().optional(),
  confidence: z.number().min(0).max(1).optional(),
});

function validateToolCall(raw) {
  const parsed = aiResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid AI intent structure: ${parsed.error.message}`);
  }
  const paramSchema = toolSchemas[parsed.data.intent];
  const validatedParams = paramSchema.safeParse(parsed.data.parameters || {});
  if (!validatedParams.success) {
    throw new Error(
      `Invalid parameters for ${parsed.data.intent}: ${validatedParams.error.issues
        .map((i) => `${i.path.join('.')} ${i.message}`)
        .join(', ')}`
    );
  }
  return {
    intent: parsed.data.intent,
    parameters: validatedParams.data,
    confidence: parsed.data.confidence ?? 0.85,
  };
}

module.exports = { toolSchemas, validateToolCall, ALLOWED_INTENTS };
