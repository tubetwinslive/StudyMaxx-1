const { allowedCategories } = require('../models/Reminder');

const isValidISODate = (dateStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(dateStr + 'T00:00:00Z');
  return !isNaN(d.getTime());
};

const isValidTime = (timeStr) => {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(timeStr);
};

const validateReminderInput = (body) => {
  const errors = [];
  const { subject, category, date, time } = body;
  if (!subject || typeof subject !== 'string' || subject.trim().length < 2) {
    errors.push('subject must be at least 2 characters');
  }
  if (!category || !allowedCategories.includes(category)) {
    errors.push('category must be one of: exam, homework, reading, general');
  }
  if (!date || !isValidISODate(date)) {
    errors.push('date must be in YYYY-MM-DD format');
  }
  if (!time || !isValidTime(time)) {
    errors.push('time must be in HH:MM 24-hour format');
  }
  return errors;
};

module.exports = {
  validateReminderInput,
  isValidISODate,
  isValidTime
};
