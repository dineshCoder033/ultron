const memoryService = require('./memory.service');

async function getMemories(req, res, next) {
  try {
    const memories = await memoryService.listMemories(req.user.id, Number(req.query.limit || 100));
    return res.json({ success: true, memories });
  } catch (err) {
    return next(err);
  }
}

async function createOrUpdateMemory(req, res, next) {
  try {
    const memory = await memoryService.saveMemory(req.user.id, req.validatedBody);
    return res.status(201).json({ success: true, memory });
  } catch (err) {
    return next(err);
  }
}

async function removeMemory(req, res, next) {
  try {
    const removed = await memoryService.deleteMemoryById(req.user.id, req.params.memoryId);
    if (!removed) return res.status(404).json({ success: false, error: 'Memory not found' });
    return res.json({ success: true, removed });
  } catch (err) {
    return next(err);
  }
}

async function clearMemories(req, res, next) {
  try {
    const result = await memoryService.clearUserMemories(req.user.id);
    return res.json({ success: true, deletedCount: result.deletedCount || 0 });
  } catch (err) {
    return next(err);
  }
}

async function getRecentConversations(req, res, next) {
  try {
    const turns = await memoryService.listRecentTurns(req.user.id, Number(req.query.limit || 30));
    return res.json({ success: true, turns });
  } catch (err) {
    return next(err);
  }
}

async function clearConversations(req, res, next) {
  try {
    const result = await memoryService.clearUserConversations(req.user.id);
    return res.json({ success: true, deletedCount: result.deletedCount || 0 });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMemories,
  createOrUpdateMemory,
  removeMemory,
  clearMemories,
  getRecentConversations,
  clearConversations,
};
