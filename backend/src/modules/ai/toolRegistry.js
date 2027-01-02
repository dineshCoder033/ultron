const { z } = require('zod');
const { INTENTS, ALLOWED_INTENTS, getRiskLevel } = require('../../../../shared/constants/intents');

const toolSchemas = {
  [INTENTS.GENERAL_ANSWER]: z.object({
    answer: z.string().min(1),
  }),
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
  [INTENTS.OPEN_APP]: z.object({
    app_name: z.string().min(1),
    package_name: z.string().optional(),
  }),
  [INTENTS.OPEN_URL]: z.object({
    url: z.string().min(4),
  }),
  [INTENTS.WEB_SEARCH]: z.object({
    query: z.string().min(1),
  }),
  [INTENTS.OPEN_SETTINGS]: z.object({
    section: z.string().optional().default('general'),
  }),
  [INTENTS.TOGGLE_FLASHLIGHT]: z.object({
    enabled: z.boolean().optional().default(true),
  }),
  [INTENTS.OPEN_CAMERA]: z.object({}),
};

const aiResponseSchema = z.object({
  intent: z.enum(ALLOWED_INTENTS),
  parameters: z.record(z.any()).default({}),
  requires_confirmation: z.boolean().optional(),
  confidence: z.number().min(0).max(1).optional(),
});

const planStepSchema = z.object({
  stepId: z.string().min(1).optional(),
  intent: z.enum(ALLOWED_INTENTS),
  parameters: z.record(z.any()).default({}),
  reason: z.string().optional().default(''),
});

const brainPlanSchema = z.object({
  mode: z.enum(['direct_answer', 'single_action', 'multi_step_plan', 'clarify']),
  summary: z.string().optional().default(''),
  response: z.string().min(1),
  confidence: z.number().min(0).max(1).optional().default(0.85),
  needs_clarification: z.boolean().optional().default(false),
  steps: z.array(planStepSchema).default([]),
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
    riskLevel: getRiskLevel(parsed.data.intent),
  };
}

function validatePlan(rawPlan) {
  const parsed = brainPlanSchema.safeParse(rawPlan);
  if (!parsed.success) {
    throw new Error(`Invalid Ultron plan structure: ${parsed.error.message}`);
  }

  const validatedSteps = parsed.data.steps.map((step, index) => {
    const tool = validateToolCall({
      intent: step.intent,
      parameters: step.parameters,
      confidence: parsed.data.confidence,
    });
    return {
      stepId: step.stepId || `step_${index + 1}`,
      intent: tool.intent,
      parameters: tool.parameters,
      riskLevel: tool.riskLevel,
      reason: step.reason || '',
      status: 'pending',
    };
  });

  return {
    mode: parsed.data.mode,
    summary: parsed.data.summary || '',
    response: parsed.data.response,
    confidence: parsed.data.confidence,
    needsClarification: parsed.data.needs_clarification,
    steps: validatedSteps,
  };
}

module.exports = { toolSchemas, validateToolCall, validatePlan, ALLOWED_INTENTS };
