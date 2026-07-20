const mongoose = require('mongoose');

/**
 * OTP Session Model
 * - OTP is stored as a bcrypt hash (never plaintext)
 * - Auto-expires in 10 minutes via MongoDB TTL index
 * - Tracks attempt count to block brute-force attacks
 */
const otpSessionSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    index: true,
  },
  // Stored as bcrypt hash — the raw OTP is never persisted
  otpHash: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['patient', 'companion'],
    required: true,
  },
  verified: {
    type: Boolean,
    default: false,
  },
  // Number of failed verification attempts
  attempts: {
    type: Number,
    default: 0,
    max: 5,
  },
  // MongoDB TTL index — document auto-deleted after 10 minutes
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 600,
  },
});

module.exports = mongoose.model('OtpSession', otpSessionSchema);
