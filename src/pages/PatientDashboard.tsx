import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './PatientDashboard.css';

// --- MOCK DATA TYPES ---
type Tab = 'search' | 'bookings' | 'profile';
type SafetyStatus = 'green' | 'yellow' | 'red';
type BookingStatus = 'pending' | 'approved' | 'active' | 'completed';

interface Clinic {
  id: string;
  name: string;
  location: string;
  safety: SafetyStatus;
  safetyNote: string;
  imageUrls: string[];
}

interface Companion {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  profession: string;
  languages: string[];
  registeredId: string;
  bio: string;
  completedJourneys: number;
  vouchedBy: string[];
}

interface BookingRequest {
  id: string;
  clinic: Clinic;
  companion: Companion;
  date: string;
  time: string;
  purpose: string;
  landmark: string;
  status: BookingStatus;
}

// --- MOCK DATA ---
const mockClinics: Clinic[] = [
  {
    id: 'C1',
    name: 'Apollo Cradle Wellness',
    location: '14, Greams Road, Thousand Lights, Chennai',
    safety: 'green',
    safetyNote: 'Women-only staff, Private Changing Rooms, Highly Rated',
    imageUrls: [
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=400&h=250',
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=400&h=250'
    ]
  },
  {
    id: 'C2',
    name: 'City Care Hospital',
    location: 'North T Nagar, Chennai',
    safety: 'yellow',
    safetyNote: 'Mixed staff, Crowded waiting area',
    imageUrls: [
      'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&q=80&w=400&h=250',
      'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&q=80&w=400&h=250'
    ]
  },
  {
    id: 'C3',
    name: 'Dr. Mehta\'s Women Care',
    location: '2 Mc Nichols Road, Chetpet, Chennai',
    safety: 'green',
    safetyNote: 'Female Technicians, Excellent Security',
    imageUrls: [
      'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&q=80&w=400&h=250',
      'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=400&h=250',
      'https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&q=80&w=400&h=250'
    ]
  },
  {
    id: 'C4',
    name: 'Sunrise General Clinic',
    location: 'Anna Salai, Mount Road, Chennai',
    safety: 'red',
    safetyNote: 'No dedicated female facilities reported',
    imageUrls: [
      'https://images.unsplash.com/photo-1504813184591-01572f98c85e?auto=format&fit=crop&q=80&w=400&h=250'
    ]
  }
];

const mockCompanions: Companion[] = [
  { 
    id: 'COMP1', 
    name: 'Sarah Khan', 
    rating: 4.8, 
    reviews: 12, 
    profession: 'ASHA Worker',
    languages: ['English', 'Hindi', 'Tamil'],
    registeredId: 'ASH-88219-TN',
    bio: 'Dedicated ASHA worker with 5 years of experience in maternal and child health. I specialize in navigating large government hospitals.',
    completedJourneys: 42,
    vouchedBy: ['Anjali D.', 'Priya M.', 'Lakshmi S.']
  },
  { 
    id: 'COMP2', 
    name: 'Priya S.', 
    rating: 4.9, 
    reviews: 34, 
    profession: 'Nursing Student',
    languages: ['English', 'Tamil'],
    registeredId: 'NUR-ST-5510-MGM',
    bio: 'Third-year nursing student passionate about women\'s healthcare. I can assist with translation and understanding medical prescriptions.',
    completedJourneys: 89,
    vouchedBy: ['Kavya R.', 'Meera T.']
  },
  { 
    id: 'COMP3', 
    name: 'Lakshmi R.', 
    rating: 4.5, 
    reviews: 8, 
    profession: 'NGO Volunteer',
    languages: ['Tamil', 'Telugu'],
    registeredId: 'NGO-VOL-AWD-01',
    bio: 'Active volunteer for women\'s safety initiatives. Familiar with all major clinics in the T Nagar and Nungambakkam areas.',
    completedJourneys: 15,
    vouchedBy: ['Swathi P.']
  }
];

// --- SUBCOMPONENTS ---
const ClinicCard = ({ clinic, onBook }: { clinic: Clinic, onBook: (c: Clinic) => void }) => {
  const [imgIdx, setImgIdx] = useState(0);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollLeft = e.currentTarget.scrollLeft;
    const width = e.currentTarget.clientWidth;
    const newIdx = Math.round(scrollLeft / width);
    setImgIdx(newIdx);
  };

  return (
    <div className="pd-clinic-card">
       <div className="clinic-gallery-container" onScroll={handleScroll}>
         {clinic.imageUrls.map((url, i) => (
           <div key={i} className="clinic-img-wrapper">
             <img src={url} alt={`${clinic.name} view ${i + 1}`} className="clinic-img" />
           </div>
         ))}
         
         {/* Safety Badge */}
         <div className={`clinic-safety-badge safety-${clinic.safety}`}>
           {clinic.safety === 'green' && '✅ Highly Secure (Women-Friendly)'}
           {clinic.safety === 'yellow' && '⚠️ Moderate Safety'}
           {clinic.safety === 'red' && '🛑 Low Safety Features'}
         </div>
         
         {/* Dots Indicator */}
         {clinic.imageUrls.length > 1 && (
           <div className="gallery-indicators">
             {clinic.imageUrls.map((_, i) => (
               <div key={i} className={`gallery-dot ${i === imgIdx ? 'active' : ''}`}></div>
             ))}
           </div>
         )}
       </div>
       <div className="clinic-info">
          <h4 className="clinic-name">{clinic.name}</h4>
          <p className="clinic-loc" style={{marginBottom: 8}}>📍 {clinic.location}</p>
          <p className="clinic-features">"{clinic.safetyNote}"</p>
          
          <div className="clinic-btn-wrapper">
             <button className="btn-outline" style={{width: '100%'}} onClick={() => onBook(clinic)}>
               Book Companion
             </button>
          </div>
       </div>
    </div>
  );
};

// --- COMPONENT ---
export default function PatientDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('search');
  
  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredClinics, setFilteredClinics] = useState(mockClinics);
  
  // Booking Flow State
  const [selectedClinic, setSelectedClinic] = useState<Clinic | null>(null);
  const [viewingCompanion, setViewingCompanion] = useState<Companion | null>(null);
  const [selectedCompanion, setSelectedCompanion] = useState<Companion | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  
  // Form State
  const [purpose, setPurpose] = useState('');
  const [landmark, setLandmark] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  
  // Bookings State
  const [myBookings, setMyBookings] = useState<BookingRequest[]>(() => {
    const saved = sessionStorage.getItem('patientBookings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });
  
  useEffect(() => {
    sessionStorage.setItem('patientBookings', JSON.stringify(myBookings));
  }, [myBookings]);
  
  // Profile State
  const [patientName] = useState('Anjali Desai');
  const [emergencyContacts, setEmergencyContacts] = useState<{name: string, phone: string}[]>([]);
  const [isAddingContact, setIsAddingContact] = useState(false);
  
  // Handlers
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredClinics(mockClinics);
    } else {
      const q = searchQuery.toLowerCase();
      setFilteredClinics(mockClinics.filter(c => 
        c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q)
      ));
    }
  }, [searchQuery]);

  const handleBookClinic = (clinic: Clinic) => {
    setSelectedClinic(clinic);
    // Move to companion selection step
  };

  const handleSelectCompanion = (comp: Companion) => {
    setViewingCompanion(comp);
  };

  const handleOpenBookingModal = (comp: Companion) => {
    setSelectedCompanion(comp);
    setShowBookingModal(true);
  };

  const handleSubmitBooking = () => {
    if (!purpose || !landmark || !date || !time) {
      alert("Please fill all fields.");
      return;
    }
    
    const newBkg: BookingRequest = {
      id: `BKG-${Math.floor(Math.random() * 10000)}`,
      clinic: selectedClinic!,
      companion: selectedCompanion!,
      date,
      time,
      purpose,
      landmark,
      status: 'pending'
    };
    
    setMyBookings([newBkg, ...myBookings]);
    setShowBookingModal(false);
    setSelectedClinic(null);
    setSelectedCompanion(null);
    
    // Reset Form
    setPurpose(''); setLandmark(''); setDate(''); setTime('');
    setActiveTab('bookings');
  };

  // Simulate Companion Approving Request
  const handleSimulateApproval = (bkgId: string) => {
    setMyBookings(prev => prev.map(b => b.id === bkgId ? { ...b, status: 'approved' } : b));
    alert("Notification: Companion has accepted your request!");
  };

  // Simulate QR Handshake
  const handleQRScan = (bkgId: string) => {
    if (window.confirm("Simulate scanning the Companion's QR code at the clinic?")) {
      setMyBookings(prev => prev.map(b => b.id === bkgId ? { ...b, status: 'active' } : b));
      alert("Handshake Successful! Journey is now marked as Safe & Active.");
    }
  };

  const unreadCount = myBookings.filter(b => b.status === 'approved').length;

  const handleGlobalBack = () => {
    if (activeTab === 'search') {
      if (viewingCompanion) {
        setViewingCompanion(null);
      } else if (selectedClinic) {
        setSelectedClinic(null);
      } else {
        navigate('/');
      }
    } else {
      setActiveTab('search');
    }
  };

  const simulateContactPicker = () => {
    setIsAddingContact(true);
    setTimeout(() => {
      const newContact = emergencyContacts.length === 0 
        ? { name: 'Mom', phone: '+91 9876543210' }
        : { name: 'Husband', phone: '+91 9123456780' };
        
      setEmergencyContacts([...emergencyContacts, newContact]);
      setIsAddingContact(false);
      alert(`Successfully added ${newContact.name} from your contacts!`);
    }, 600);
  };

  return (
    <div className="pd-layout">
      {/* Top Bar */}
      <div className="pd-top-bar">
        <button className="pd-back-btn" onClick={handleGlobalBack} style={{fontSize: '1.2rem', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '8px', border: 'none', background: 'transparent'}}>
          <span>←</span>
        </button>
        <button className="pd-notification" onClick={() => setActiveTab('bookings')} title="Notifications">
          🔔
          {unreadCount > 0 && <div className="pd-notif-dot"></div>}
        </button>
      </div>

      <div className="pd-layout-inner">
        {/* Sidebar */}
        <div className="pd-sidebar">
          <div className="pd-profile-summary">
            <div className="pd-avatar">🌸</div>
            <h3>{patientName}</h3>
            <span className="pd-badge active" style={{background: '#fce4ec', border: '1px solid #f8bbd0', color: '#c2185b'}}>Patient Profile</span>
          </div>
          <nav className="pd-nav">
            <button className={`pd-nav-btn ${activeTab === 'search' ? 'active' : ''}`} onClick={() => { setActiveTab('search'); setSelectedClinic(null); setViewingCompanion(null); }}>
              🏥 Search Clinics
            </button>
            <button className={`pd-nav-btn ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>
              🗓️ My Bookings
            </button>
            <button className={`pd-nav-btn ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
              👤 My Profile
            </button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="pd-main">
          
          {/* TAB: SEARCH CLINICS */}
          {activeTab === 'search' && !selectedClinic && (
            <div>
              <h2 className="pd-page-title">Find Safe Clinics</h2>
              
              <div className="pd-search-bar">
                <input 
                  type="text" 
                  className="pd-search-input" 
                  placeholder="Search by area, hospital name..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                <button className="btn-primary pd-search-btn">Search</button>
              </div>

              <div className="pd-clinic-grid">
                {filteredClinics.map(clinic => (
                  <ClinicCard key={clinic.id} clinic={clinic} onBook={handleBookClinic} />
                ))}
              </div>
            </div>
          )}

          {/* TAB: SEARCH - COMPANION SELECTION STEP */}
          {activeTab === 'search' && selectedClinic && !viewingCompanion && (
            <div>
              <button className="pd-back-btn" onClick={() => setSelectedClinic(null)} style={{fontSize: '1.2rem', padding: '4px 8px', marginBottom: 24, display: 'inline-flex', alignItems: 'center', gap: '8px', border: 'none', background: 'transparent'}}>
                <span>←</span>
              </button>
              
              <h2 className="pd-page-title">Available Companions Near {selectedClinic.name}</h2>
              <p style={{color: '#666', marginBottom: 24}}>Select a verified companion to view their profile and request accompaniment.</p>

              <div className="pd-companion-list">
                {mockCompanions.map(comp => (
                  <div key={comp.id} className="pd-comp-card">
                    <div className="comp-info-block">
                      <div className="comp-avatar">👩🏽‍⚕️</div>
                      <div className="comp-details">
                        <h4>{comp.name} <span style={{fontSize: '0.8rem', color: '#2e7d32'}}>✓ Verified</span></h4>
                        <div className="comp-rating">⭐ {comp.rating} ({comp.completedJourneys} Completed Journeys)</div>
                        <div className="comp-prof">{comp.profession}</div>
                      </div>
                    </div>
                    <button className="btn-primary" onClick={() => handleSelectCompanion(comp)}>
                      View Profile
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: SEARCH - COMPANION PROFILE DETAIL */}
          {activeTab === 'search' && selectedClinic && viewingCompanion && (
            <div>
              <button className="pd-back-btn" onClick={() => setViewingCompanion(null)} style={{fontSize: '1.2rem', padding: '4px 8px', marginBottom: 24, display: 'inline-flex', alignItems: 'center', gap: '8px', border: 'none', background: 'transparent'}}>
                <span>←</span>
              </button>
              
              <div className="pd-companion-profile-view pd-booking-card">
                <div style={{display: 'flex', alignItems: 'center', gap: 24, marginBottom: 24, borderBottom: '1px solid #eee', paddingBottom: 24}}>
                  <div className="comp-avatar" style={{width: 80, height: 80, fontSize: '3.5rem'}}>👩🏽‍⚕️</div>
                  <div>
                    <h2 style={{fontFamily: 'var(--font-heading)', margin: '0 0 8px 0'}}>{viewingCompanion.name}</h2>
                    <div style={{display: 'flex', gap: 12, alignItems: 'center'}}>
                      <span style={{fontSize: '0.9rem', background: '#e8f5e9', color: '#2e7d32', padding: '4px 12px', borderRadius: 20, fontWeight: 600}}>✓ Verified Identity</span>
                      <span style={{fontSize: '0.9rem', color: '#666'}}>ID: {viewingCompanion.registeredId}</span>
                    </div>
                  </div>
                </div>

                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24}}>
                   <div>
                     <h4 style={{marginBottom: 8, color: '#c2185b'}}>Trust & Statistics</h4>
                     <ul style={{listStyle: 'none', padding: 0, margin: 0, fontSize: '0.95rem', color: '#444'}}>
                       <li style={{marginBottom: 8}}>⭐ <strong>{viewingCompanion.rating} / 5.0</strong> ({viewingCompanion.reviews} reviews)</li>
                       <li style={{marginBottom: 8}}>🛑 <strong>{viewingCompanion.completedJourneys}</strong> Safe Journeys Completed</li>
                       <li>👩‍⚕️ <strong>{viewingCompanion.profession}</strong></li>
                     </ul>
                   </div>
                   <div>
                     <h4 style={{marginBottom: 8, color: '#c2185b'}}>Spoken Languages</h4>
                     <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
                       {viewingCompanion.languages.map(lang => (
                         <span key={lang} style={{background: '#f5f5f5', padding: '4px 12px', borderRadius: 16, fontSize: '0.85rem'}}>{lang}</span>
                       ))}
                     </div>
                   </div>
                </div>

                <div style={{marginBottom: 24}}>
                  <h4 style={{marginBottom: 8, color: '#c2185b'}}>About Me</h4>
                  <p style={{fontSize: '0.95rem', color: '#555', lineHeight: 1.5, background: '#fafafa', padding: 16, borderRadius: 8}}>
                    "{viewingCompanion.bio}"
                  </p>
                </div>

                <div style={{marginBottom: 32}}>
                   <h4 style={{marginBottom: 12, color: '#c2185b'}}>Vouched By Women Like You</h4>
                   <div style={{display: 'flex', gap: 12, flexWrap: 'wrap'}}>
                     {viewingCompanion.vouchedBy.map(v => (
                       <span key={v} style={{fontSize: '0.85rem', color: '#666', background: '#fff', border: '1px solid #ddd', padding: '6px 12px', borderRadius: 16}}>
                         💬 {v}
                       </span>
                     ))}
                   </div>
                </div>

                <button className="btn-primary" style={{width: '100%', fontSize: '1.1rem', padding: 16}} onClick={() => handleOpenBookingModal(viewingCompanion)}>
                  Request {viewingCompanion.name} for Accompaniment
                </button>
              </div>
            </div>
          )}

          {/* TAB: MY BOOKINGS */}
          {activeTab === 'bookings' && (
            <div>
              <h2 className="pd-page-title">My Bookings</h2>
              
              {myBookings.length === 0 ? (
                <p className="pd-empty-state">You have no booking requests yet.</p>
              ) : (
                myBookings.map(bkg => (
                  <div key={bkg.id} className="pd-booking-card">
                    <div className="pd-bkg-header">
                      <span className="pd-bkg-clinic" style={{color: '#c2185b'}}>{bkg.clinic.name}</span>
                      <span className={`pd-bkg-status ${bkg.status}`}>
                        {bkg.status === 'pending' && '⏳ Pending Acceptance'}
                        {bkg.status === 'approved' && '✅ Approved by Companion'}
                        {bkg.status === 'active' && '🤝 Secure Check-in Complete'}
                      </span>
                    </div>

                    <div className="pd-bkg-details">
                      <div className="pd-bkg-col">
                        <span className="pd-bkg-label">Companion</span>
                        <span className="pd-bkg-val">{bkg.companion.name} ({bkg.companion.profession})</span>
                      </div>
                      <div className="pd-bkg-col">
                        <span className="pd-bkg-label">Purpose</span>
                        <span className="pd-bkg-val">{bkg.purpose}</span>
                      </div>
                      <div className="pd-bkg-col">
                        <span className="pd-bkg-label">Scheduled For</span>
                        <span className="pd-bkg-val">{bkg.date} at {bkg.time}</span>
                      </div>
                      <div className="pd-bkg-col">
                        <span className="pd-bkg-label">Landmark</span>
                        <span className="pd-bkg-val">{bkg.landmark}</span>
                      </div>
                    </div>

                    {/* STATUS ACTIONS */}
                    {bkg.status === 'pending' && (
                      <div style={{marginTop: 16, paddingTop: 16, borderTop: '1px dashed #eee'}}>
                        <p style={{fontSize: '0.8rem', color: '#888', marginBottom: 8}}>Demo Action:</p>
                        <button className="btn-outline" onClick={() => handleSimulateApproval(bkg.id)}>
                          Simulate Companion Acceptance
                        </button>
                      </div>
                    )}

                    {bkg.status === 'approved' && (
                      <div className="pd-qr-section" style={{marginTop: 16, display: 'flex', gap: 24, background: '#fafafa', padding: 24, borderRadius: 12, border: '1px dashed #ccc', flexWrap: 'wrap'}}>
                        
                        {/* Patient's QR Code */}
                        <div style={{flex: 1, minWidth: 200, textAlign: 'center', borderRight: '1px solid #ddd', paddingRight: 24}}>
                           <h4 style={{color: '#c2185b', marginBottom: 12}}>Step 1: Show My QR</h4>
                           <p className="pd-qr-text">Show this code to <strong>{bkg.companion.name}</strong> to verify your arrival.</p>
                           <div style={{display: 'inline-block', padding: 12, background: 'white', borderRadius: 8, border: '1px solid #eee', marginBottom: 16}}>
                              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=PATIENT_${bkg.id}`} alt="Patient QR Code" style={{width: 130, height: 130, display: 'block'}} />
                           </div>
                        </div>
                
                        {/* Scan Companion's QR */}
                        <div style={{flex: 1, minWidth: 200, textAlign: 'center', paddingLeft: 24, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
                          <h4 style={{color: '#c2185b', marginBottom: 12}}>Step 2: Verify {bkg.companion.name}</h4>
                          <p className="pd-qr-text" style={{marginBottom: 24}}>Scan their QR code to verify identity and activate secure tracking. <strong>Only then can they accompany you.</strong></p>
                          <button className="btn-primary" onClick={() => handleQRScan(bkg.id)} style={{justifyContent: 'center'}}>
                            <span role="img" aria-label="camera" style={{fontSize: '1.2em'}}>📷</span>
                            <span>Scan Companion's QR</span>
                          </button>
                        </div>
                
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB: MY PROFILE */}
          {activeTab === 'profile' && (
            <div>
              <h2 className="pd-page-title" style={{textAlign: 'center'}}>My Profile</h2>
              <div className="pd-booking-card" style={{maxWidth: 400, margin: '0 auto', textAlign: 'center'}}>
                 <div className="pd-bkg-col" style={{marginBottom: 16}}>
                  <span className="pd-bkg-label">Full Name</span>
                  <span className="pd-bkg-val">{patientName}</span>
                </div>
                <div className="pd-bkg-col" style={{marginBottom: 16}}>
                  <span className="pd-bkg-label">Registered Mobile</span>
                  <span className="pd-bkg-val">+91 9000012345</span>
                </div>
                <div className="pd-bkg-col">
                  <span className="pd-bkg-label">Account Type</span>
                  <span className="pd-bkg-val" style={{color: '#c2185b', fontWeight: 600}}>Patient (Verified)</span>
                </div>
              </div>

              <div className="pd-booking-card" style={{maxWidth: 400, margin: '24px auto 0', textAlign: 'center'}}>
                <h3 style={{marginBottom: 16, borderBottom: '1px solid #eee', paddingBottom: 12}}>Emergency Contacts</h3>
                <p style={{fontSize: '0.85rem', color: '#666', marginBottom: 16}}>
                  Add up to 2 trusted contacts. They will receive SMS alerts with tracking links when your companion journey begins.
                </p>

                {emergencyContacts.map((contact, idx) => (
                  <div key={idx} style={{background: '#fafafa', padding: 12, borderRadius: 8, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #eee'}}>
                    <div style={{textAlign: 'left'}}>
                      <div style={{fontWeight: 600}}>{contact.name}</div>
                      <div style={{fontSize: '0.85rem', color: '#666'}}>{contact.phone}</div>
                    </div>
                    <button style={{background: 'none', border: 'none', color: '#c2185b', cursor: 'pointer', fontSize: '0.9rem'}} onClick={() => setEmergencyContacts(emergencyContacts.filter((_, i) => i !== idx))}>
                      Remove
                    </button>
                  </div>
                ))}

                {emergencyContacts.length < 2 && (
                  <button 
                    className="btn-outline" 
                    style={{width: '100%', marginTop: 8}}
                    onClick={simulateContactPicker}
                    disabled={isAddingContact}
                  >
                    {isAddingContact ? 'Opening Contacts...' : '+ Add from Phone Contacts'}
                  </button>
                )}
                {emergencyContacts.length === 2 && (
                  <p style={{fontSize: '0.85rem', color: '#2e7d32', marginTop: 12, textAlign: 'center'}}>
                    ✅ Maximum trusted contacts added.
                  </p>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* BOOKING MODAL */}
      {showBookingModal && (
        <div className="pd-modal-overlay">
          <div className="pd-modal-content">
            <h3>Request Companion</h3>
            <p style={{color: '#666', fontSize: '0.9rem', marginBottom: 24}}>
              Requesting {selectedCompanion?.name} for {selectedClinic?.name}.
            </p>

            <div className="pd-form-group">
              <label>Purpose of Visit</label>
              <input type="text" className="pd-input" value={purpose} onChange={e => setPurpose(e.target.value)} placeholder="e.g. Gynaecology Consultation" />
            </div>

            <div className="pd-form-group">
              <label>Nearest Landmark to Pickup/Meet</label>
              <input type="text" className="pd-input" value={landmark} onChange={e => setLandmark(e.target.value)} placeholder="e.g. Main Gate, Building A" />
            </div>

            <div style={{display: 'flex', gap: 16}}>
              <div className="pd-form-group" style={{flex: 1}}>
                <label>Date</label>
                <input type="date" className="pd-input" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div className="pd-form-group" style={{flex: 1}}>
                <label>Time</label>
                <input type="time" className="pd-input" value={time} onChange={e => setTime(e.target.value)} />
              </div>
            </div>

            <div className="pd-modal-actions">
              <button className="btn-outline" onClick={() => setShowBookingModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSubmitBooking}>Send Request</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
