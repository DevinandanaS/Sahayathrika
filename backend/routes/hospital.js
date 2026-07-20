const express = require('express');
const router = express.Router();
const Hospital = require('../models/Hospital');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/hospitals/nearby
// Query params: lat, lng, radius (in km, default 10km), safetyRating (optional)
// Returns hospitals sorted by distance
// ─────────────────────────────────────────────────────────────────────────────
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 10, safetyRating } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required.',
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusInMeters = parseFloat(radius) * 1000; // Convert km to meters

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates.',
      });
    }

    // Build query
    const query = {
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: radiusInMeters,
        },
      },
    };

    // Filter by safety rating if provided
    if (safetyRating && ['green', 'yellow', 'red'].includes(safetyRating)) {
      query.safetyRating = safetyRating;
    }

    const hospitals = await Hospital.find(query).limit(50);

    // Calculate distance for each hospital
    const hospitalsWithDistance = hospitals.map(hospital => {
      const hospitalLng = hospital.location.coordinates[0];
      const hospitalLat = hospital.location.coordinates[1];
      
      // Haversine formula to calculate distance
      const R = 6371; // Earth's radius in km
      const dLat = (hospitalLat - latitude) * Math.PI / 180;
      const dLng = (hospitalLng - longitude) * Math.PI / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(latitude * Math.PI / 180) *
        Math.cos(hospitalLat * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      return {
        ...hospital.toJSON(),
        distance: parseFloat(distance.toFixed(2)), // Distance in km
      };
    });

    return res.json({
      success: true,
      count: hospitalsWithDistance.length,
      hospitals: hospitalsWithDistance,
    });
  } catch (err) {
    console.error('nearby hospitals error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch nearby hospitals.',
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/hospitals/search
// Query params: q (search query), city (optional)
// Search by name, address, or specialties
// ─────────────────────────────────────────────────────────────────────────────
router.get('/search', async (req, res) => {
  try {
    const { q, city } = req.query;

    if (!q || q.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Search query is required.',
      });
    }

    const query = {
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { address: { $regex: q, $options: 'i' } },
        { specialties: { $regex: q, $options: 'i' } },
      ],
    };

    if (city) {
      query.city = { $regex: city, $options: 'i' };
    }

    const hospitals = await Hospital.find(query).limit(50);

    return res.json({
      success: true,
      count: hospitals.length,
      hospitals,
    });
  } catch (err) {
    console.error('search hospitals error:', err);
    return res.status(500).json({
      success: false,
      message: 'Search failed.',
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/hospitals/:id
// Get single hospital details
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found.',
      });
    }

    return res.json({
      success: true,
      hospital,
    });
  } catch (err) {
    console.error('get hospital error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch hospital.',
    });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/hospitals/seed (Development only - add sample data)
// ─────────────────────────────────────────────────────────────────────────────
router.post('/seed', async (req, res) => {
  try {
    // Clear existing data
    await Hospital.deleteMany({});

    // Sample Chennai hospitals with real coordinates
    const sampleHospitals = [
      {
        name: 'Apollo Hospital',
        address: '21, Greams Lane, Off Greams Road, Chennai',
        location: {
          type: 'Point',
          coordinates: [80.2502, 13.0569], // [lng, lat]
        },
        city: 'Chennai',
        pincode: '600006',
        phone: '044 2829 0200',
        safetyRating: 'green',
        safetyFeatures: {
          womenOnlyStaff: true,
          privateRooms: true,
          femaleDoctor: true,
          security: true,
        },
        safetyNote: 'Women-only staff, Private Changing Rooms, Highly Rated',
        specialties: ['Cardiology', 'Oncology', 'Obstetrics & Gynaecology'],
        imageUrls: [
          'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=400&h=250',
        ],
        verified: true,
        rating: 4.7,
        reviewCount: 1250,
      },
      {
        name: 'Fortis Malar Hospital',
        address: '52, 1st Main Road, Gandhi Nagar, Adyar, Chennai',
        location: {
          type: 'Point',
          coordinates: [80.2574, 13.0067],
        },
        city: 'Chennai',
        pincode: '600020',
        phone: '044 4289 2222',
        safetyRating: 'green',
        safetyFeatures: {
          womenOnlyStaff: true,
          privateRooms: true,
          femaleDoctor: true,
          security: true,
        },
        safetyNote: 'Female Technicians, Excellent Security',
        specialties: ['General Medicine', 'Paediatrics', 'Gynaecology'],
        imageUrls: [
          'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&q=80&w=400&h=250',
        ],
        verified: true,
        rating: 4.5,
        reviewCount: 890,
      },
      {
        name: 'Kauvery Hospital',
        address: '199, Luz Church Road, Mylapore, Chennai',
        location: {
          type: 'Point',
          coordinates: [80.2672, 13.0346],
        },
        city: 'Chennai',
        pincode: '600004',
        phone: '044 4000 6000',
        safetyRating: 'yellow',
        safetyFeatures: {
          womenOnlyStaff: false,
          privateRooms: true,
          femaleDoctor: true,
          security: true,
        },
        safetyNote: 'Mixed staff, Crowded waiting area',
        specialties: ['Emergency Care', 'Surgery', 'Internal Medicine'],
        imageUrls: [
          'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&q=80&w=400&h=250',
        ],
        verified: true,
        rating: 4.3,
        reviewCount: 567,
      },
      {
        name: 'MIOT International',
        address: '4/112, Mount Poonamallee Road, Manapakkam, Chennai',
        location: {
          type: 'Point',
          coordinates: [80.1620, 13.0181],
        },
        city: 'Chennai',
        pincode: '600089',
        phone: '044 4200 2288',
        safetyRating: 'green',
        safetyFeatures: {
          womenOnlyStaff: true,
          privateRooms: true,
          femaleDoctor: true,
          security: true,
        },
        safetyNote: 'Women-friendly facilities, Well-maintained',
        specialties: ['Orthopaedics', 'Neurology', 'Cardiology'],
        imageUrls: [
          'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=400&h=250',
        ],
        verified: true,
        rating: 4.6,
        reviewCount: 1023,
      },
      {
        name: 'Vijaya Hospital',
        address: '180, NSK Salai, Vadapalani, Chennai',
        location: {
          type: 'Point',
          coordinates: [80.2126, 13.0524],
        },
        city: 'Chennai',
        pincode: '600026',
        phone: '044 2361 2626',
        safetyRating: 'yellow',
        safetyFeatures: {
          womenOnlyStaff: false,
          privateRooms: true,
          femaleDoctor: true,
          security: false,
        },
        safetyNote: 'Basic facilities, No dedicated female security',
        specialties: ['General Surgery', 'Ophthalmology', 'Dental'],
        imageUrls: [
          'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&q=80&w=400&h=250',
        ],
        verified: true,
        rating: 4.1,
        reviewCount: 432,
      },
    ];

    await Hospital.insertMany(sampleHospitals);

    console.log(`✅ Seeded ${sampleHospitals.length} hospitals to database`);

    return res.json({
      success: true,
      message: `Seeded ${sampleHospitals.length} hospitals successfully.`,
      count: sampleHospitals.length,
    });
  } catch (err) {
    console.error('seed hospitals error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to seed hospitals.',
    });
  }
});

module.exports = router;
