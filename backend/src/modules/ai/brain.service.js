const logger = require('../../utils/logger');
const { ULTRON_SYSTEM_PROMPT } = require('./ultronPrompt');
const { callReasoningLLM, parseWithLocalRules } = require('./aiClient');
const { validatePlan, validateToolCall } = require('./toolRegistry');

function buildLocalFallbackPlan(transcript, errorDetail = '') {
  const local = parseWithLocalRules(transcript);
  if (!local) {
    const shortErr = errorDetail ? ` (${String(errorDetail).slice(0, 140)})` : '';
    return {
      mode: 'clarify',
      summary: `LLM unavailable${shortErr}`,
      response:
        "I couldn't reach my reasoning engine right now, and that request doesn't match a direct offline command. Please check the backend AI provider configuration or try again.",
      confidence: 0.2,
      needsClarification: true,
      steps: [],
      provider: 'local_fallback',
    };
  }

  const validated = validateToolCall(local);
  return {
    mode: 'single_action',
    summary: `Matched offline rule for ${validated.intent}.`,
    response: `Executing ${validated.intent.toLowerCase().replace(/_/g, ' ')}.`,
    confidence: validated.confidence,
    needsClarification: false,
    steps: [
      {
        stepId: 'step_1',
        intent: validated.intent,
        parameters: validated.parameters,
        riskLevel: validated.riskLevel,
        reason: 'Offline rule match',
        status: 'pending',
      },
    ],
    provider: 'local_rules',
  };
}

/**
 * Ultron Central Reasoning Engine:
 * THINK -> UNDERSTAND -> PLAN -> VALIDATE -> (RETURN PLAN FOR EXECUTION)
 */
async function reasonAndPlan({ transcript, locale = 'en-IN', conversationContext = [], userMemory = [] }) {
  const contextLines = [];

  if (userMemory.length > 0) {
    contextLines.push('Known user context:');
    userMemory.slice(0, 10).forEach((m) => contextLines.push(`- ${m.key}: ${m.value}`));
  }

  if (conversationContext.length > 0) {
    contextLines.push('Recent conversation (oldest to newest):');
    conversationContext.slice(-8).forEach((turn) => {
      contextLines.push(`- ${turn.role === 'user' ? 'User' : 'Ultron'}: ${turn.content}`);
    });
  }

  const userPrompt = [
    `Locale: ${locale}`,
    `Current server time (ISO): ${new Date().toISOString()}`,
    ...contextLines,
    '',
    `User request: "${transcript}"`,
  ].join('\n');

  try {
    const { data, provider } = await callReasoningLLM({
      systemPrompt: ULTRON_SYSTEM_PROMPT,
      userPrompt,
      temperature: 0.25,
    });
    const validatedPlan = validatePlan(data);
    return { ...validatedPlan, provider };
  } catch (err) {
    logger.warn({ err: err.message }, 'Ultron Brain LLM planning failed; falling back to local rules');
    return buildLocalFallbackPlan(transcript, err.message);
  }
}

module.exports = { reasonAndPlan };
