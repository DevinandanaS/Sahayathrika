const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Patient = require('../models/Patient');
const Companion = require('../models/Companion');

// Middleware: verify admin JWT (simple check — you can add a proper admin model later)
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authorization required.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access only.' });
    }
    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/patients
// Returns all registered patients (without sensitive fields)
// ─────────────────────────────────────────────────────────────────────────────
router.get('/patients', requireAdmin, async (req, res) => {
  try {
    const patients = await Patient.find({}, { password: 0, aadhaar: 0 }).sort({ createdAt: -1 });
    return res.json({ success: true, count: patients.length, data: patients });
  } catch (err) {
    console.error('admin/patients error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/companions
// Returns all registered companions with their status
// ─────────────────────────────────────────────────────────────────────────────
router.get('/companions', requireAdmin, async (req, res) => {
  try {
    const companions = await Companion.find({}, { password: 0, 'documents.photo': 0, 'documents.clearance': 0, 'documents.govId': 0, 'documents.instIdPhoto': 0 }).sort({ createdAt: -1 });
    return res.json({ success: true, count: companions.length, data: companions });
  } catch (err) {
    console.error('admin/companions error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/companions/:id
// Returns full companion details including document URLs for admin review
// ─────────────────────────────────────────────────────────────────────────────
router.get('/companions/:id', requireAdmin, async (req, res) => {
  try {
    const companion = await Companion.findById(req.params.id, { password: 0 });
    if (!companion) {
      return res.status(404).json({ success: false, message: 'Companion not found.' });
    }
    return res.json({ success: true, data: companion });
  } catch (err) {
    console.error('admin/companions/:id error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/admin/companions/:id/status
// Body: { status: 'approved' | 'rejected', adminNote }
// ─────────────────────────────────────────────────────────────────────────────
router.patch('/companions/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    const companion = await Companion.findByIdAndUpdate(
      req.params.id,
      { status, adminNote: adminNote || null },
      { new: true, select: '-password -documents' }
    );

    if (!companion) {
      return res.status(404).json({ success: false, message: 'Companion not found.' });
    }

    console.log(`👨‍💼 Admin ${status} companion: ${companion.name} (+91${companion.phone})`);

    return res.json({ success: true, message: `Companion ${status} successfully.`, data: companion });
  } catch (err) {
    console.error('admin/companions/:id/status error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/stats
// Quick dashboard stats
// ─────────────────────────────────────────────────────────────────────────────
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const [totalPatients, totalCompanions, pendingCompanions, approvedCompanions] = await Promise.all([
      Patient.countDocuments(),
      Companion.countDocuments(),
      Companion.countDocuments({ status: 'pending' }),
      Companion.countDocuments({ status: 'approved' }),
    ]);

    return res.json({
      success: true,
      data: { totalPatients, totalCompanions, pendingCompanions, approvedCompanions },
    });
  } catch (err) {
    console.error('admin/stats error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/admin/login  (temporary admin login — no proper admin model yet)
// Body: { username, password }
// ─────────────────────────────────────────────────────────────────────────────
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  // Hardcoded admin credentials for now — replace with proper admin model later
  const ADMIN_USER = process.env.ADMIN_USERNAME || 'admin';
  const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'admin@sahayathrika';

  if (username !== ADMIN_USER || password !== ADMIN_PASS) {
    return res.status(401).json({ success: false, message: 'Invalid admin credentials.' });
  }

  const token = jwt.sign({ role: 'admin', username }, process.env.JWT_SECRET, { expiresIn: '1d' });

  return res.json({ success: true, message: 'Admin login successful.', token });
});

module.exports = router;
