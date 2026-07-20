const mongoose = require('mongoose');

/**
 * Hospital Model - Stores hospital/clinic information
 * with location data for geolocation-based search
 */
const hospitalSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  address: {
    type: String,
    required: true,
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      index: '2dsphere', // For geospatial queries
    },
  },
  city: {
    type: String,
    required: true,
  },
  state: {
    type: String,
    default: 'Tamil Nadu',
  },
  pincode: {
    type: String,
  },
  phone: {
    type: String,
  },
  // Safety features
  safetyRating: {
    type: String,
    enum: ['green', 'yellow', 'red'],
    default: 'yellow',
  },
  safetyFeatures: {
    womenOnlyStaff: { type: Boolean, default: false },
    privateRooms: { type: Boolean, default: false },
    femaleDoctor: { type: Boolean, default: false },
    security: { type: Boolean, default: false },
  },
  safetyNote: {
    type: String,
    default: '',
  },
  // Hospital details
  specialties: [{
    type: String,
  }],
  imageUrls: [{
    type: String,
  }],
  verified: {
    type: Boolean,
    default: false,
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0,
  },
  reviewCount: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Create 2dsphere index for geolocation queries
hospitalSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Hospital', hospitalSchema);
