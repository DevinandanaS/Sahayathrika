const axios = require('axios');

/**
 * SMS Service — Sahayathrika
 *
 * Priority order:
 *  1. Twilio (if TWILIO_* vars are set) — most reliable, free $15 trial
 *  2. Fast2SMS (if FAST2SMS_API_KEY is set) — free Indian SMS
 *  3. Dev mode fallback — OTP shown on screen + printed to console
 *
 * ─── HOW TO GET FREE SMS ───────────────────────────────────────────────────
 *
 * OPTION A — Twilio (recommended, free trial gives ~$15 credits):
 *   1. Go to https://www.twilio.com/try-twilio
 *   2. Sign up with your email
 *   3. Verify your own phone number during signup
 *   4. In Console → Account Info, copy:
 *       - Account SID  → TWILIO_ACCOUNT_SID in .env
 *       - Auth Token   → TWILIO_AUTH_TOKEN in .env
 *   5. Get a free Twilio phone number → TWILIO_FROM_NUMBER in .env
 *      (format: +1XXXXXXXXXX)
 *
 * OPTION B — Fast2SMS (Indian, easiest for Indian devs, free ₹50 credits):
 *   1. Go to https://www.fast2sms.com
 *   2. Sign up with your phone number
 *   3. Dashboard → Dev API → copy API Key
 *   4. Paste as FAST2SMS_API_KEY in .env
 *
 * ──────────────────────────────────────────────────────────────────────────
 */

// ── Twilio ──────────────────────────────────────────────────────────────────
async function sendViaTwilio(phone, otp) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!accountSid || !authToken || !from) {
    throw new Error('Twilio credentials not fully configured');
  }

  const message = `Your Sahayathrika OTP is: ${otp}. Valid for 10 minutes. Do not share with anyone.`;

  const response = await axios.post(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    new URLSearchParams({
      To: `+91${phone}`,
      From: from,
      Body: message,
    }),
    {
      auth: { username: accountSid, password: authToken },
      timeout: 10000,
    }
  );

  if (response.data.status === 'failed' || response.data.status === 'undelivered') {
    throw new Error(`Twilio delivery failed: ${response.data.error_message}`);
  }

  return response.data;
}

// ── Fast2SMS ─────────────────────────────────────────────────────────────────
async function sendViaFast2SMS(phone, otp) {
  const apiKey = process.env.FAST2SMS_API_KEY;

  if (!apiKey) {
    throw new Error('FAST2SMS_API_KEY not set');
  }

  const message = `Your Sahayathrika OTP is ${otp}. Valid for 10 minutes. Do not share with anyone.`;

  const response = await axios.post(
    'https://www.fast2sms.com/dev/bulkV2',
    {
      route: 'v3',
      sender_id: 'TXTIND',
      message: message,
      language: 'english',
      flash: 0,
      numbers: phone,
    },
    {
      headers: {
        'authorization': apiKey,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    }
  );

  if (!response.data || response.data.return !== true) {
    throw new Error(response.data?.message || 'Fast2SMS request failed');
  }

  return response.data;
}

// ── Main export ──────────────────────────────────────────────────────────────
/**
 * Sends OTP to the given phone number.
 * Tries Twilio → Fast2SMS → console (dev fallback).
 *
 * @param {string} phone - 10-digit Indian number (no +91)
 * @param {string} otp   - The raw 6-digit OTP to send
 * @returns {{ sent: boolean, provider: string, devMode: boolean }}
 */
async function sendOtpSms(phone, otp) {
  // Always log to console regardless of provider
  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`📱 OTP for +91${phone}: ${otp}`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

  // Try Twilio first
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) {
    try {
      await sendViaTwilio(phone, otp);
      console.log(`✅ SMS sent via Twilio to +91${phone}`);
      return { sent: true, provider: 'twilio', devMode: false };
    } catch (err) {
      console.error(`⚠️  Twilio failed: ${err.message} — trying Fast2SMS...`);
    }
  }

  // Try Fast2SMS as fallback
  if (process.env.FAST2SMS_API_KEY) {
    try {
      await sendViaFast2SMS(phone, otp);
      console.log(`✅ SMS sent via Fast2SMS to +91${phone}`);
      return { sent: true, provider: 'fast2sms', devMode: false };
    } catch (err) {
      console.error(`⚠️  Fast2SMS failed: ${err.message} — falling back to dev mode`);
    }
  }

  // Dev mode fallback — OTP shown on screen
  console.log('ℹ️  No SMS provider configured. OTP will be shown on screen (dev mode).');
  return { sent: false, provider: 'none', devMode: true };
}

module.exports = { sendOtpSms };
