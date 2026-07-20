const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const companionSchema = new mongoose.Schema(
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
    profession: {
      type: String,
      enum: ['ASHA Worker', 'Nursing Student', 'Medical Student', 'NGO Volunteer', 'Other'],
      required: [true, 'Profession is required'],
    },
    ashaId: {
      type: String,
      default: null,
    },
    instName: {
      type: String,
      default: null,
    },
    // Documents stored as base64 strings
    documents: {
      photo: {
        type: String, // base64 encoded
        default: null,
      },
      photoMimeType: {
        type: String,
        default: null,
      },
      clearance: {
        type: String, // base64 encoded
        default: null,
      },
      clearanceMimeType: {
        type: String,
        default: null,
      },
      govId: {
        type: String, // base64 encoded
        default: null,
      },
      govIdMimeType: {
        type: String,
        default: null,
      },
      instIdPhoto: {
        type: String, // base64 encoded
        default: null,
      },
      instIdPhotoMimeType: {
        type: String,
        default: null,
      },
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    adminNote: {
      type: String,
      default: null,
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
companionSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Method to compare password
companionSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Remove sensitive fields when converting to JSON
companionSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('Companion', companionSchema);
