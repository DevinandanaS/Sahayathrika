import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './CompanionDashboard.css';

// Mock types for our UI
type ProfileStatus = 'incomplete' | 'pending' | 'approved';
type Tab = 'bookings' | 'history' | 'profile';

interface Booking {
  id: string;
  patientName: string;
  patientAge: number;
  date: string;
  time: string;
  clinicName: string;
  purpose: string;
  location: string;
  landmark: string;
  status: 'upcoming' | 'completed';
}

const initialMockBookings: Booking[] = [
  {
    id: 'BKG-001',
    patientName: 'Priya Sharma',
    patientAge: 28,
    date: 'Oct 24, 2026',
    time: '10:30 AM',
    clinicName: 'Apollo Cradle Wellness',
    purpose: 'Routine Checkup',
    location: '14, Greams Road, Thousand Lights, Chennai',
    landmark: 'Opposite to MRF Building',
    status: 'upcoming'
  },
  {
    id: 'BKG-002',
    patientName: 'Anjali Desai',
    patientAge: 45,
    date: 'Oct 25, 2026',
    time: '02:00 PM',
    clinicName: 'Dr. Mehta\'s Women Care',
    purpose: 'Gynaecology Consultation',
    location: '2 Mc Nichols Road, Chetpet, Chennai',
    landmark: 'Near Chetpet Eco Park',
    status: 'upcoming'
  }
];

const mockHistory: Booking[] = [
  {
    id: 'BKG-003',
    patientName: 'Radhika Menon',
    patientAge: 62,
    date: 'Sep 15, 2026',
    time: '09:00 AM',
    clinicName: 'Madras Medical Mission',
    purpose: 'Cardiology Follow-up',
    location: '4-A, Dr. J Jayalalithaa Nagar, Mogappair, Chennai',
    landmark: 'Near Mogappair East Bus Terminus',
    status: 'completed'
  },
  {
    id: 'BKG-004',
    patientName: 'Kavitha Iyer',
    patientAge: 34,
    date: 'Aug 22, 2026',
    time: '11:15 AM',
    clinicName: 'Kauvery Hospital',
    purpose: 'Physiotherapy',
    location: '199, Luz Church Road, Mylapore, Chennai',
    landmark: 'Next to Alwarpet Signal',
    status: 'completed'
  }
];

export default function CompanionDashboard() {
  const navigate = useNavigate();
  // Profile data - Get from localStorage
  const [companionData] = useState(() => {
    const userData = localStorage.getItem('sahayathrika_user');
    if (userData) {
      try {
        return JSON.parse(userData);
      } catch {
        return null;
      }
    }
    return null;
  });
  
  const companionName = companionData?.name || 'Companion';
  const companionMobile = companionData?.phone || '';
  const companionStatus = companionData?.status || 'pending';
  
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>(
    companionStatus === 'approved' ? 'approved' : 
    companionStatus === 'pending' ? 'pending' : 
    'incomplete'
  );
  
  const [activeTab, setActiveTab] = useState<Tab>('bookings');
  
  // Bookings State
  const [bookings, setBookings] = useState<Booking[]>(initialMockBookings);

  const [emergencyContact, setEmergencyContact] = useState('');
  const [isEditingEmergency, setIsEditingEmergency] = useState(false);

  // Form states for profile completion
  const [profession, setProfession] = useState(companionData?.profession || '');
  const [ashaId, setAshaId] = useState(companionData?.ashaId || '');
  const [instName, setInstName] = useState(companionData?.instName || '');
  
  const [photo, setPhoto] = useState<File | null>(null);
  const [clearance, setClearance] = useState<File | null>(null);
  const [govId, setGovId] = useState<File | null>(null);
  const [instIdPhoto, setInstIdPhoto] = useState<File | null>(null);
  
  const [error, setError] = useState('');

  const handleProfileSubmit = () => {
    setError('');
    if (!profession) return setError('Please select your profession.');
    if (!photo) return setError('Please upload a photo.');
    if (!clearance) return setError('Please upload your police clearance cert.');
    if (!govId) return setError('Please upload a Government ID.');
    if (profession === 'ASHA Worker' && !ashaId) return setError('ASHA ID is required.');
    if (['Nursing Student', 'Medical Student', 'NGO Volunteer'].includes(profession)) {
      if (!instName.trim()) return setError('Institution name is required.');
      if (!instIdPhoto) return setError('Institution ID is required.');
    }
    setProfileStatus('pending'); // Move to pending approval
  };

  const handleCancelBooking = (id: string) => {
    if (window.confirm("Are you sure you want to cancel this booking? The patient will be notified and another companion will be reassigned.")) {
      setBookings(prev => prev.filter(b => b.id !== id));
    }
  };

  const toggleEmergencyEdit = () => {
    setIsEditingEmergency(!isEditingEmergency);
  };

  const handleContactSelect = () => {
    // In a real mobile app, this would open the native contact picker
    // We mock it here with a prompt or a simulated delay.
    setIsEditingEmergency(false);
    
    // Simulate picking a contact
    setTimeout(() => {
      setEmergencyContact('9876500001'); // Mock picked number
      alert("Selected 'Mom' from Contacts.");
    }, 400);
  };

  // --- RENDERS ---

  if (profileStatus === 'incomplete') {
    return (
      <div className="cd-page">
        {/* Back Button */}
        <div className="cd-back-header">
           <button className="cd-back-btn" onClick={() => navigate('/auth')} style={{fontSize: '1.2rem', padding: '4px 8px', display: 'flex', alignItems: 'center', border: 'none', background: 'transparent'}}>
             ←
           </button>
        </div>

        <div className="cd-card">
          <h2 className="cd-title">Complete Your Profile</h2>
          <p className="cd-sub">Submit credentials for admin approval to activate your account.</p>

          <div className="cd-form">
            <div className="cd-form-group">
              <label>Profession / Role</label>
              <select value={profession} onChange={e => setProfession(e.target.value)} className="cd-input">
                <option value="">Select your role</option>
                <option value="ASHA Worker">ASHA Worker</option>
                <option value="Nursing Student">Nursing Student</option>
                <option value="Medical Student">Medical Student</option>
                <option value="NGO Volunteer">NGO Volunteer</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="cd-form-group">
              <label>Upload Clear Photo</label>
              <input type="file" accept="image/*" className="cd-file-input" onChange={e => setPhoto(e.target.files?.[0] || null)} />
            </div>

            <div className="cd-form-group">
              <label>Police Clearance Certificate</label>
              <input type="file" accept=".pdf,image/*" className="cd-file-input" onChange={e => setClearance(e.target.files?.[0] || null)} />
            </div>

            <div className="cd-form-group">
              <label>Government ID (Aadhaar / Voter ID)</label>
              <input type="file" accept=".pdf,image/*" className="cd-file-input" onChange={e => setGovId(e.target.files?.[0] || null)} />
            </div>

            {profession === 'ASHA Worker' && (
              <div className="cd-form-group">
                <label>Goverment ASHA ID Number</label>
                <input type="text" placeholder="Enter ID number" className="cd-input" value={ashaId} onChange={e => setAshaId(e.target.value)} />
              </div>
            )}

            {(profession === 'Nursing Student' || profession === 'Medical Student' || profession === 'NGO Volunteer') && (
              <>
                <div className="cd-form-group">
                  <label>Institution / NGO Name</label>
                  <input type="text" placeholder="e.g., AIIMS, Snehi" className="cd-input" value={instName} onChange={e => setInstName(e.target.value)} />
                </div>
                <div className="cd-form-group">
                  <label>Institution ID Card</label>
                  <input type="file" accept="image/*,.pdf" className="cd-file-input" onChange={e => setInstIdPhoto(e.target.files?.[0] || null)} />
                </div>
              </>
            )}

            {error && <p className="cd-error">⚠️ {error}</p>}
            
            <button className="btn-primary cd-main-btn" onClick={handleProfileSubmit}>
              Submit for Approval
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (profileStatus === 'pending') {
    return (
      <div className="cd-page">
        {/* Back Button */}
        <div className="cd-back-header">
          <button className="cd-back-btn" onClick={() => navigate('/auth')} style={{fontSize: '1.2rem', padding: '4px 8px', display: 'flex', alignItems: 'center', border: 'none', background: 'transparent'}}>
            ←
          </button>
        </div>

        <div className="cd-card cd-pending-card">
          <div className="cd-pending-icon">⏳</div>
          <h2 className="cd-title">Under Review</h2>
          <p className="cd-sub">Your documents have been submitted securely and are currently pending admin verification. You will be notified once approved.</p>
          <div className="cd-trust-badge">
            <span className="cd-badge pending">Status: Pending Admin Approval</span>
          </div>

          {/* DEMO BUTTON TO SIMULATE ADMIN APPROVING */}
          <div className="demo-actions" style={{marginTop: 40, paddingTop: 20, borderTop: '1px dashed #ccc'}}>
            <p style={{fontSize: '0.8rem', color: '#888', marginBottom: 8}}>Demo Action:</p>
            <button className="btn-outline" onClick={() => setProfileStatus('approved')}>
              Simulate Admin Approval ✓
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Dashboard (Status: Approved)
  return (
    <div className="cd-layout">
      {/* Top Mobile/Desktop Header with Back to Home */}
      <div className="cd-top-bar">
        <button className="cd-back-btn" onClick={() => navigate('/')} style={{fontSize: '1.2rem', padding: '4px 8px', display: 'flex', alignItems: 'center', border: 'none', background: 'transparent'}}>
          ←
        </button>
      </div>

      <div className="cd-layout-inner">
        {/* Sidebar / Tabs */}
        <div className="cd-sidebar">
        <div className="cd-profile-summary">
          <div className="cd-avatar">👩🏽‍⚕️</div>
          <h3>{companionName}</h3>
          <span className="cd-badge active">Verified</span>
        </div>
        <nav className="cd-nav">
          <button className={`cd-nav-btn ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>
            📅 Upcoming Bookings
          </button>
          <button className={`cd-nav-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
            ⏱️ History
          </button>
          <button className={`cd-nav-btn ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
            👤 My Profile
          </button>
        </nav>
      </div>

      {/* Main Content */}
      <div className="cd-main">
        {activeTab === 'bookings' && (
          <div className="cd-tab-content">
            <h2 className="cd-page-title">Your Upcoming Assignments</h2>
            
            <div className="cd-bookings-list">
              {bookings.length === 0 ? (
                <p className="cd-empty-state">No upcoming assignments.</p>
              ) : (
                bookings.map(bkg => (
                  <div key={bkg.id} className="cd-booking-card">
                  <div className="bkg-header">
                    <div className="bkg-time-block">
                      <span className="bkg-date">{bkg.date}</span>
                      <span className="bkg-time">{bkg.time}</span>
                    </div>
                    <span className="bkg-status">Upcoming</span>
                  </div>
                  
                  <div className="bkg-body">
                    <div className="bkg-info-row">
                      <div className="bkg-info-col">
                        <span className="info-label">Patient Details</span>
                        <span className="info-value">{bkg.patientName} (Age: {bkg.patientAge})</span>
                      </div>
                      <div className="bkg-info-col">
                        <span className="info-label">Purpose of Visit</span>
                        <span className="info-value purpose">{bkg.purpose}</span>
                        <span className="info-sub-value">at {bkg.clinicName}</span>
                      </div>
                    </div>

                    <div className="bkg-location-block">
                      <div className="location-icon">📍</div>
                      <div className="location-details">
                        <span className="loc-address">{bkg.location}</span>
                        <span className="loc-landmark">Landmark: {bkg.landmark}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bkg-footer" style={{ justifyContent: 'space-between' }}>
                    <button className="btn-outline bkg-cancel-btn" onClick={() => handleCancelBooking(bkg.id)}>
                      Cancel Booking ❌
                    </button>
                    <button className="btn-primary bkg-action-btn" onClick={() => window.open(`https://maps.google.com/?q=${encodeURIComponent(bkg.location)}`, '_blank')}>
                      Get Directions ↗
                    </button>
                  </div>
                </div>
              )))}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="cd-tab-content">
            <h2 className="cd-page-title">Past Bookings</h2>
            
            <div className="cd-bookings-list">
              {mockHistory.length === 0 ? (
                <p className="cd-empty-state">No past bookings found.</p>
              ) : (
                mockHistory.map(bkg => (
                  <div key={bkg.id} className="cd-booking-card history-card">
                    <div className="bkg-header">
                      <div className="bkg-time-block">
                        <span className="bkg-date">{bkg.date}</span>
                        <span className="bkg-time">{bkg.time}</span>
                      </div>
                      <span className="bkg-status" style={{color: '#4CAF50'}}>Completed</span>
                    </div>
                    
                    <div className="bkg-body">
                      <div className="bkg-info-row">
                        <div className="bkg-info-col">
                          <span className="info-label">Patient Details</span>
                          <span className="info-value">{bkg.patientName} (Age: {bkg.patientAge})</span>
                        </div>
                        <div className="bkg-info-col">
                          <span className="info-label">Purpose of Visit</span>
                          <span className="info-value purpose" style={{color: '#555'}}>{bkg.purpose}</span>
                          <span className="info-sub-value">at {bkg.clinicName}</span>
                        </div>
                      </div>

                      <div className="bkg-location-block">
                        <div className="location-icon">📍</div>
                        <div className="location-details">
                          <span className="loc-address" style={{color: '#555'}}>{bkg.location}</span>
                          <span className="loc-landmark">Landmark: {bkg.landmark}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="cd-tab-content">
            <h2 className="cd-page-title">My Profile</h2>
            
            <div className="cd-profile-grid">
              {/* Personal Details Card */}
              <div className="cd-profile-card">
                <h3 className="profile-section-title">Personal Details</h3>
                <div className="profile-detail-row">
                  <span className="profile-label">Full Name</span>
                  <span className="profile-val">{companionName}</span>
                </div>
                <div className="profile-detail-row">
                  <span className="profile-label">Registered Mobile</span>
                  <span className="profile-val">+91 {companionMobile}</span>
                </div>
                <div className="profile-detail-row">
                  <span className="profile-label">Profession</span>
                  <span className="profile-val">{profession || 'Confirmed at Registration'}</span>
                </div>
                
                <hr className="profile-divider" />
                
                <div className="profile-emergency">
                  <div className="emergency-header">
                    <span className="profile-label" style={{color: '#d32f2f', fontWeight: 600}}>🚨 Emergency Contact</span>
                  </div>
                  
                  {isEditingEmergency ? (
                    <div className="emergency-edit-mode">
                      <input 
                        type="tel" 
                        className="cd-input emergency-input" 
                        placeholder="Enter 10-digit number"
                        value={emergencyContact}
                        onChange={e => setEmergencyContact(e.target.value.replace(/\D/g, ''))}
                        maxLength={10}
                      />
                      <div className="emergency-actions" style={{display: 'flex', gap: '12px', justifyContent: 'flex-end'}}>
                        <button className="btn-outline cd-sec-btn" onClick={handleContactSelect} style={{padding: '8px 16px', fontSize: '0.85rem'}}>
                          📖 Choose from Contacts
                        </button>
                        <button className="btn-primary cd-sec-btn" onClick={toggleEmergencyEdit} style={{padding: '8px 24px', fontSize: '0.85rem'}}>
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="emergency-view-mode" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8}}>
                      <span className="profile-val emergency-val" style={{marginBottom: 0}}>
                        {emergencyContact ? `+91 ${emergencyContact}` : 'Not set. Please add for your safety.'}
                      </span>
                      <button className="emergency-edit-btn" onClick={toggleEmergencyEdit}>
                        Edit
                      </button>
                    </div>
                  )}
                  <p className="emergency-note">Sahayathrika monitors your journey for unsafe deviations and will alert this number if needed.</p>
                </div>
              </div>

              {/* Performance & Ratings Card */}
              <div className="cd-profile-card rating-card">
                <h3 className="profile-section-title">Performance & Trust</h3>
                <p className="rating-info">Higher ratings and positive patient feedback result in a small increase in your remuneration per journey.</p>
                
                <div className="rating-score-block">
                  <div className="rating-score">4.8</div>
                  <div className="rating-stars">⭐⭐⭐⭐★</div>
                  <div className="rating-count">Based on 12 journeys</div>
                </div>

                <div className="improvement-section">
                  <span className="profile-label">Areas of Improvement (Feedback)</span>
                  <div className="improvement-tags">
                    <span className="imp-tag positive">Punctuality</span>
                    <span className="imp-tag positive">Empathy</span>
                    <span className="imp-tag warning">Hospital Navigation</span>
                  </div>
                </div>

                <div className="vouched-section">
                  <span className="profile-label">Patients Who Vouched For You ❤️</span>
                  <div className="vouched-list">
                    <span className="vouch-name">Anjali</span>
                    <span className="vouch-name">Priya</span>
                    <span className="vouch-name">Sneha</span>
                    <span className="vouch-name">Meera</span>
                  </div>
                  <p className="vouched-note">These patients marked you as an exceptional companion!</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
