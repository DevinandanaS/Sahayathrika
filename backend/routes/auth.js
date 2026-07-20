const express = require('express');
const router = express.Router();
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { verifyFirebaseToken } = require('../config/firebase');
const { sendOtpSms } = require('../services/sms');
const OtpSession = require('../models/OtpSession');
const Patient = require('../models/Patient');
const Companion = require('../models/Companion');

// Multer: memory storage for file uploads (convert to base64 for MongoDB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per file
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    allowed.includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error('Only JPEG, PNG, and PDF files are allowed'), false);
  },
});

// Helper: sign JWT (for our own session after Firebase verification)
function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// Helper: generate 6-digit OTP
function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/send-otp
// Body: { phone, role }
// Sends OTP via SMS (or console in dev mode)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/send-otp', async (req, res) => {
  try {
    const { phone, role } = req.body;

    if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ success: false, message: 'Invalid phone number.' });
    }
    if (!['patient', 'companion'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);

    // Delete any existing OTP sessions for this phone
    await OtpSession.deleteMany({ phone, role });

    // Create new OTP session with hashed OTP
    await OtpSession.create({ phone, role, otpHash });

    // Send OTP via SMS
    const smsResult = await sendOtpSms(phone, otp);

    console.log(`📤 OTP sent to +91${phone} for ${role} registration`);

    return res.json({
      success: true,
      message: 'OTP sent successfully.',
      devOtp: smsResult.devMode ? otp : undefined, // Only return OTP in dev mode
    });
  } catch (err) {
    console.error('send-otp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP. Please try again.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/resend-otp
// Body: { phone, role }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/resend-otp', async (req, res) => {
  try {
    const { phone, role } = req.body;

    if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ success: false, message: 'Invalid phone number.' });
    }

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);

    await OtpSession.deleteMany({ phone, role });
    await OtpSession.create({ phone, role, otpHash });

    const smsResult = await sendOtpSms(phone, otp);

    console.log(`🔁 OTP resent to +91${phone}`);

    return res.json({
      success: true,
      message: 'OTP resent successfully.',
      devOtp: smsResult.devMode ? otp : undefined,
    });
  } catch (err) {
    console.error('resend-otp error:', err);
    return res.status(500).json({ success: false, message: 'Failed to resend OTP.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/verify-otp
// Body: { phone, otp, role }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, otp, role } = req.body;

    if (!phone || !otp || !role) {
      return res.status(400).json({ success: false, message: 'Phone, OTP, and role are required.' });
    }

    const session = await OtpSession.findOne({ phone, role });

    if (!session) {
      return res.status(401).json({ success: false, message: 'No OTP session found. Please request a new OTP.' });
    }

    // Check attempt limit
    if (session.attempts >= 5) {
      await OtpSession.deleteOne({ _id: session._id });
      return res.status(401).json({ success: false, message: 'Too many failed attempts. Please request a new OTP.' });
    }

    // Verify OTP using bcrypt
    const isValid = await bcrypt.compare(otp, session.otpHash);

    if (!isValid) {
      session.attempts += 1;
      await session.save();
      return res.status(401).json({ success: false, message: `Invalid OTP. ${5 - session.attempts} attempts remaining.` });
    }

    // Mark as verified (keep session for registration step)
    session.verified = true;
    await session.save();

    console.log(`✅ OTP verified for +91${phone}`);

    return res.json({
      success: true,
      message: 'OTP verified successfully.',
    });
  } catch (err) {
    console.error('verify-otp error:', err);
    return res.status(500).json({ success: false, message: 'Verification failed.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/verify-firebase-token
//
// Called AFTER Firebase phone OTP is verified on the frontend.
// Frontend sends the Firebase idToken → we verify it server-side → extract phone.
// Returns { verified: true, phone } so the client can proceed with registration.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/verify-firebase-token', async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Firebase ID token is required.' });
    }

    const decoded = await verifyFirebaseToken(idToken);

    // Firebase phone auth puts the phone number in decoded.phone_number
    const phone = decoded.phone_number;
    if (!phone) {
      return res.status(400).json({ success: false, message: 'No phone number found in token.' });
    }

    // Strip +91 prefix to get the 10-digit number
    const localPhone = phone.replace(/^\+91/, '');

    return res.json({
      success: true,
      message: 'Phone verified via Firebase.',
      phone: localPhone,
      firebaseUid: decoded.uid,
    });
  } catch (err) {
    console.error('verify-firebase-token error:', err.message);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired Firebase token. Please try OTP again.',
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/register/patient
// Body: { phone, name, password, dob, aadhaar }
// Phone must have been OTP-verified first
// ─────────────────────────────────────────────────────────────────────────────
router.post('/register/patient', async (req, res) => {
  try {
    const { phone, name, password, dob, aadhaar } = req.body;

    if (!phone || !name || !password || !dob || !aadhaar) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    if (!/^\d{12}$/.test(aadhaar)) {
      return res.status(400).json({ success: false, message: 'Aadhaar must be 12 digits.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ success: false, message: 'Invalid phone number.' });
    }

    // Check if OTP was verified
    const otpSession = await OtpSession.findOne({ phone, role: 'patient', verified: true });
    if (!otpSession) {
      return res.status(401).json({ success: false, message: 'Phone not verified. Please verify OTP first.' });
    }

    // Check if already registered
    const existing = await Patient.findOne({ phone });
    if (existing) {
      return res.status(409).json({ success: false, message: 'This phone number is already registered.' });
    }

    const patient = await Patient.create({
      name: name.trim(),
      phone,
      password,
      dob: new Date(dob),
      aadhaar,
    });

    // Delete OTP session after successful registration
    await OtpSession.deleteOne({ _id: otpSession._id });

    const token = signToken({ id: patient._id, role: 'patient', phone });
    console.log(`✅ Patient registered: ${name} (+91${phone})`);

    return res.status(201).json({
      success: true,
      message: 'Patient registration successful!',
      token,
      user: patient.toJSON(),
      role: 'patient',
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'This phone number is already registered.' });
    }
    console.error('register/patient error:', err);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/register/companion
// Multipart: phone + profile fields + files (photo, clearance, govId, instIdPhoto)
// ─────────────────────────────────────────────────────────────────────────────
router.post(
  '/register/companion',
  upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'clearance', maxCount: 1 },
    { name: 'govId', maxCount: 1 },
    { name: 'instIdPhoto', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { phone, name, password, dob, profession, ashaId, instName } = req.body;
      const files = req.files || {};

      if (!phone || !name || !password || !dob || !profession) {
        return res.status(400).json({ success: false, message: 'phone, name, password, dob, and profession are required.' });
      }
      if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
      }

      const validProfessions = ['ASHA Worker', 'Nursing Student', 'Medical Student', 'NGO Volunteer', 'Other'];
      if (!validProfessions.includes(profession)) {
        return res.status(400).json({ success: false, message: 'Invalid profession.' });
      }

      // Check if OTP was verified
      const otpSession = await OtpSession.findOne({ phone, role: 'companion', verified: true });
      if (!otpSession) {
        return res.status(401).json({ success: false, message: 'Phone not verified. Please verify OTP first.' });
      }

      // File validation
      if (!files.photo) return res.status(400).json({ success: false, message: 'Profile photo is required.' });
      if (!files.clearance) return res.status(400).json({ success: false, message: 'Police clearance certificate is required.' });
      if (!files.govId) return res.status(400).json({ success: false, message: 'Government ID is required.' });
      if (profession === 'ASHA Worker' && !ashaId) {
        return res.status(400).json({ success: false, message: 'ASHA ID is required.' });
      }
      if (['Nursing Student', 'Medical Student', 'NGO Volunteer'].includes(profession)) {
        if (!instName) return res.status(400).json({ success: false, message: 'Institution name is required.' });
        if (!files.instIdPhoto) return res.status(400).json({ success: false, message: 'Institution ID card is required.' });
      }

      const existing = await Companion.findOne({ phone });
      if (existing) {
        return res.status(409).json({ success: false, message: 'This phone number is already registered.' });
      }

      const toBase64 = (file) => file ? file.buffer.toString('base64') : null;
      const getMime = (file) => file ? file.mimetype : null;

      const companion = await Companion.create({
        name: name.trim(),
        phone,
        password,
        dob: new Date(dob),
        profession,
        ashaId: ashaId || null,
        instName: instName || null,
        documents: {
          photo: toBase64(files.photo?.[0]),
          photoMimeType: getMime(files.photo?.[0]),
          clearance: toBase64(files.clearance?.[0]),
          clearanceMimeType: getMime(files.clearance?.[0]),
          govId: toBase64(files.govId?.[0]),
          govIdMimeType: getMime(files.govId?.[0]),
          instIdPhoto: toBase64(files.instIdPhoto?.[0]),
          instIdPhotoMimeType: getMime(files.instIdPhoto?.[0]),
        },
        status: 'pending',
      });

      // Delete OTP session
      await OtpSession.deleteOne({ _id: otpSession._id });

      const token = signToken({ id: companion._id, role: 'companion', phone });
      console.log(`✅ Companion registered (pending): ${name} (+91${phone}) — ${profession}`);

      return res.status(201).json({
        success: true,
        message: 'Companion registration submitted! Pending admin approval.',
        token,
        user: companion.toJSON(),
        role: 'companion',
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ success: false, message: 'This phone number is already registered.' });
      }
      console.error('register/companion error:', err);
      return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    }
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// Two modes:
//   a) Firebase login: { idToken, role } — phone already verified by Firebase
//   b) Password login: { phone, password, role } — classic credentials
// ─────────────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { idToken, phone: rawPhone, password, role } = req.body;

    if (!role || !['patient', 'companion'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }

    let phone;

    if (idToken) {
      // Firebase phone login — no password needed
      try {
        const decoded = await verifyFirebaseToken(idToken);
        phone = decoded.phone_number?.replace(/^\+91/, '');
        if (!phone) throw new Error('No phone in token');
      } catch {
        return res.status(401).json({ success: false, message: 'Phone verification failed.' });
      }
    } else if (rawPhone && password) {
      // Password-based login
      phone = rawPhone;
    } else {
      return res.status(400).json({ success: false, message: 'Provide either idToken or phone + password.' });
    }

    const Model = role === 'patient' ? Patient : Companion;
    const user = await Model.findOne({ phone });

    if (!user) {
      return res.status(401).json({ success: false, message: 'No account found with this phone number.' });
    }

    // If password login, verify it
    if (password) {
      const ok = await user.comparePassword(password);
      if (!ok) {
        return res.status(401).json({ success: false, message: 'Incorrect password.' });
      }
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken({ id: user._id, role, phone });
    console.log(`🔐 Login: ${user.name} (+91${phone}) as ${role}`);

    return res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: user.toJSON(),
      role,
    });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

module.exports = router;
