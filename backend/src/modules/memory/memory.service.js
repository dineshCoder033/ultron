const crypto = require('crypto');
const {
  upsertMemory,
  listMemories,
  deleteMemoryById,
  clearUserMemories,
  saveConversationTurn,
  listRecentTurns,
  clearUserConversations,
} = require('../../utils/store');

function extractExplicitFacts(transcript) {
  const facts = [];
  const text = String(transcript || '').trim();

  const rememberMatch = text.match(/^remember\s+(?:that\s+)?(.+)/i);
  if (rememberMatch) {
    facts.push({
      category: 'fact',
      key: `note_${Date.now()}`,
      value: rememberMatch[1].trim(),
      source: 'user_explicit',
      pinned: true,
    });
  }

  const nameMatch = text.match(/(?:my name is|call me)\s+([a-zA-Z\s]{2,30})/i);
  if (nameMatch) {
    facts.push({
      category: 'identity',
      key: 'user_name',
      value: nameMatch[1].trim(),
      source: 'auto_extracted',
      pinned: true,
    });
  }

  const roleMatch = text.match(/i(?:'m| am) a\s+([a-zA-Z0-9\s/-]{3,40})/i);
  if (roleMatch && !/happy|sad|tired|fine|good|ready|here/i.test(roleMatch[1])) {
    facts.push({
      category: 'identity',
      key: 'profession',
      value: roleMatch[1].trim(),
      source: 'auto_extracted',
      pinned: true,
    });
  }

  const cityMatch = text.match(/i (?:live|stay) in\s+([a-zA-Z\s]{2,30})/i);
  if (cityMatch) {
    facts.push({
      category: 'identity',
      key: 'city',
      value: cityMatch[1].trim(),
      source: 'auto_extracted',
      pinned: false,
    });
  }

  return facts;
}

async function saveMemory(userId, { category = 'fact', key, value, source = 'user_explicit', pinned = false }) {
  const cleanKey = String(key || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  return upsertMemory({
    memoryId: `mem_${crypto.randomBytes(5).toString('hex')}`,
    userId,
    category,
    key: cleanKey,
    value: String(value || '').trim(),
    source,
    confidence: 1.0,
    pinned: Boolean(pinned),
  });
}

async function getBrainContext(userId) {
  const [userMemory, conversationContext] = await Promise.all([
    listMemories(userId, 15),
    listRecentTurns(userId, 10),
  ]);
  return { userMemory, conversationContext };
}

async function recordInteraction({ userId, transcript, assistantResponse, intent, taskId }) {
  await saveConversationTurn({
    turnId: `turn_${crypto.randomBytes(6).toString('hex')}`,
    userId,
    role: 'user',
    content: transcript,
    intent,
    taskId,
  });

  if (assistantResponse) {
    await saveConversationTurn({
      turnId: `turn_${crypto.randomBytes(6).toString('hex')}`,
      userId,
      role: 'assistant',
      content: assistantResponse,
      intent,
      taskId,
    });
  }

  const facts = extractExplicitFacts(transcript);
  for (const fact of facts) {
    await saveMemory(userId, fact);
  }
}

module.exports = {
  saveMemory,
  listMemories,
  deleteMemoryById,
  clearUserMemories,
  listRecentTurns,
  clearUserConversations,
  getBrainContext,
  recordInteraction,
};
