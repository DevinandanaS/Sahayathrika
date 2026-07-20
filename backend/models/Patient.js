const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const patientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
    },
    dob: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    aadhaar: {
      type: String,
      required: [true, 'Aadhaar number is required'],
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
patientSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Hash aadhaar before saving (for privacy)
patientSchema.pre('save', async function (next) {
  if (!this.isModified('aadhaar')) return next();
  this.aadhaar = await bcrypt.hash(this.aadhaar, 10);
  next();
});

// Method to compare password
patientSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Remove sensitive fields when converting to JSON
patientSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.aadhaar;
  return obj;
};

module.exports = mongoose.model('Patient', patientSchema);
