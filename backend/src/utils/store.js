const { getDbStatus } = require('../config/database');
const Task = require('../models/Task');
const Reminder = require('../models/Reminder');
const VoiceProfile = require('../models/VoiceProfile');
const DailyReport = require('../models/DailyReport');

const mem = {
  tasks: [],
  reminders: [],
  voiceProfiles: [],
  dailyReports: [],
};

async function saveTask(doc) {
  if (getDbStatus()) {
    return Task.findOneAndUpdate({ taskId: doc.taskId }, doc, { upsert: true, new: true }).lean();
  }
  const idx = mem.tasks.findIndex((t) => t.taskId === doc.taskId);
  const record = { ...doc, updatedAt: new Date(), createdAt: idx >= 0 ? mem.tasks[idx].createdAt : new Date() };
  if (idx >= 0) mem.tasks[idx] = record;
  else mem.tasks.unshift(record);
  return record;
}

async function getTaskById(taskId) {
  if (getDbStatus()) return Task.findOne({ taskId }).lean();
  return mem.tasks.find((t) => t.taskId === taskId) || null;
}

async function listTasks(userId, limit = 50) {
  if (getDbStatus()) {
    return Task.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
  }
  return mem.tasks.filter((t) => t.userId === userId).slice(0, limit);
}

async function saveReminder(doc) {
  if (getDbStatus()) {
    return Reminder.findOneAndUpdate({ reminderId: doc.reminderId }, doc, { upsert: true, new: true }).lean();
  }
  const idx = mem.reminders.findIndex((r) => r.reminderId === doc.reminderId);
  const record = { ...doc, updatedAt: new Date(), createdAt: idx >= 0 ? mem.reminders[idx].createdAt : new Date() };
  if (idx >= 0) mem.reminders[idx] = record;
  else mem.reminders.unshift(record);
  return record;
}

async function listReminders(userId) {
  if (getDbStatus()) return Reminder.find({ userId }).sort({ dueAt: 1 }).lean();
  return mem.reminders.filter((r) => r.userId === userId);
}

async function listDueReminders(now = new Date()) {
  if (getDbStatus()) {
    return Reminder.find({ status: 'pending', dueAt: { $lte: now } }).lean();
  }
  return mem.reminders.filter((r) => r.status === 'pending' && new Date(r.dueAt) <= now);
}

async function saveVoiceProfile(doc) {
  if (getDbStatus()) {
    await VoiceProfile.updateMany({ userId: doc.userId }, { isActive: false });
    return VoiceProfile.findOneAndUpdate({ profileId: doc.profileId }, doc, { upsert: true, new: true }).lean();
  }
  mem.voiceProfiles = mem.voiceProfiles.map((p) => (p.userId === doc.userId ? { ...p, isActive: false } : p));
  const idx = mem.voiceProfiles.findIndex((p) => p.profileId === doc.profileId);
  const record = { ...doc, updatedAt: new Date(), createdAt: idx >= 0 ? mem.voiceProfiles[idx].createdAt : new Date() };
  if (idx >= 0) mem.voiceProfiles[idx] = record;
  else mem.voiceProfiles.unshift(record);
  return record;
}

async function listVoiceProfiles(userId) {
  if (getDbStatus()) return VoiceProfile.find({ userId }).sort({ createdAt: -1 }).lean();
  return mem.voiceProfiles.filter((p) => p.userId === userId);
}

async function getVoiceProfileById(userId, profileId) {
  if (getDbStatus()) return VoiceProfile.findOne({ userId, profileId }).lean();
  return mem.voiceProfiles.find((p) => p.userId === userId && p.profileId === profileId) || null;
}

async function getActiveVoiceProfile(userId) {
  if (getDbStatus()) return VoiceProfile.findOne({ userId, isActive: true }).lean();
  return mem.voiceProfiles.find((p) => p.userId === userId && p.isActive) || null;
}

async function deleteVoiceProfile(userId, profileId) {
  if (getDbStatus()) return VoiceProfile.findOneAndDelete({ userId, profileId }).lean();
  const idx = mem.voiceProfiles.findIndex((p) => p.userId === userId && p.profileId === profileId);
  if (idx < 0) return null;
  const [removed] = mem.voiceProfiles.splice(idx, 1);
  return removed;
}

async function saveDailyReport(doc) {
  if (getDbStatus()) {
    return DailyReport.findOneAndUpdate({ userId: doc.userId, date: doc.date }, doc, { upsert: true, new: true }).lean();
  }
  const idx = mem.dailyReports.findIndex((r) => r.userId === doc.userId && r.date === doc.date);
  const record = { ...doc, updatedAt: new Date(), createdAt: idx >= 0 ? mem.dailyReports[idx].createdAt : new Date() };
  if (idx >= 0) mem.dailyReports[idx] = record;
  else mem.dailyReports.unshift(record);
  return record;
}

module.exports = {
  saveTask,
  getTaskById,
  listTasks,
  saveReminder,
  listReminders,
  listDueReminders,
  saveVoiceProfile,
  listVoiceProfiles,
  getVoiceProfileById,
  getActiveVoiceProfile,
  deleteVoiceProfile,
  saveDailyReport,
};
