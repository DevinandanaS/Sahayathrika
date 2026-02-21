import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AuthPage.css';
import logo from '../assets/logo.png';

type Role = 'patient' | 'companion';
type Step = 'role' | 'auth' | 'otp' | 'companion_profile' | 'success';

const PatientIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
    <circle cx="12" cy="7" r="4"></circle>
    <path d="M12 14v4"></path>
    <path d="M10 16h4"></path>
  </svg>
);

const CompanionIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
    <circle cx="9" cy="7" r="4"></circle>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
  </svg>
);

const EyeIcon = ({ off }: { off?: boolean }) => (
  off ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  )
);

export default function AuthPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role | null>(null);
  const [step, setStep] = useState<Step>('role');
  const [isLogin, setIsLogin] = useState(false);

  // Form state
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [otp, setOtp] = useState('');

  // Companion-specific
  const [profession, setProfession] = useState('');
  const [ashaId, setAshaId] = useState('');
  const [instName, setInstName] = useState('');
  
  // File states
  const [photo, setPhoto] = useState<File | null>(null);
  const [clearance, setClearance] = useState<File | null>(null);
  const [govId, setGovId] = useState<File | null>(null);
  const [instIdPhoto, setInstIdPhoto] = useState<File | null>(null);

  const [error, setError] = useState('');

  const isAbove18 = (d: string): boolean => {
    if (!d) return false;
    const bd = new Date(d);
    const today = new Date();
    const age = today.getFullYear() - bd.getFullYear();
    const m = today.getMonth() - bd.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) {
      return age - 1 >= 18;
    }
    return age >= 18;
  };

  const handleRoleSelect = (r: Role) => {
    setRole(r);
    setIsLogin(false); // default to register
    setStep('auth');
    setError('');
  };

  const handleBack = () => {
    if (step === 'auth') {
      setStep('role');
      setError('');
    } else if (step === 'otp') {
      setStep('auth');
      setOtp('');
      setError('');
    } else if (step === 'companion_profile') {
      setStep('otp');
      setError('');
    } else {
      navigate('/');
    }
  };

  const handleAuthSubmit = () => {
    setError('');
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!password) {
      setError('Please enter a password.');
      return;
    }

    if (isLogin) {
      // Login requires only mobile and password!
      setStep('success');
      return;
    }

    // Register flow Validation
    if (!name.trim()) { setError('Please enter your full name.'); return; }
    if (!dob) { setError('Please enter your date of birth.'); return; }
    if (!isAbove18(dob)) { setError('You must be 18+ to register.'); return; }
    
    if (role === 'patient') {
      if (!/^\d{12}$/.test(aadhaar)) { setError('Please enter a valid 12-digit Aadhaar number.'); return; }
    }

    setStep('otp'); // OTP verify for mobile ownership during registration
  };

  const handleVerifyOtp = () => {
    setError('');
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    if (role === 'companion' && !isLogin) {
      setStep('companion_profile');
    } else {
      setStep('success'); // Registration complete
    }
  };

  const toggleAuthMode = () => {
    setIsLogin(!isLogin);
    setError('');
  };

  return (
    <div className="auth-page">
      {/* Background decorations */}
      <div className="auth-bg-circle auth-bg-circle-1" />
      <div className="auth-bg-circle auth-bg-circle-2" />

      <div className="auth-card yip-card">
        {step !== 'success' && (
          <div className="yip-header" style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
            <button className="yip-back" onClick={handleBack} style={{fontSize: '1.5rem', padding: '4px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent'}}>←</button>
            <img src={logo} alt="Sahayathrika" className="yip-small-logo" />
          </div>
        )}

        {/* STEP 1: Role Selection */}
        {step === 'role' && (
          <div className="auth-step yip-step">
            <h2 className="step-title yip-title">Welcome to Sahayathrika</h2>
            <p className="step-sub yip-sub">Select your account type to continue</p>
            
            <div className="yip-role-list">
              <div className="yip-role-card" onClick={() => handleRoleSelect('patient')}>
                <div className="yip-role-icon-bg" style={{color: '#c2185b'}}>
                  <PatientIcon />
                </div>
                <span className="yip-role-label">Patient</span>
                <div className="yip-action-btn">Continue →</div>
              </div>

              <div className="yip-role-card" onClick={() => handleRoleSelect('companion')}>
                <div className="yip-role-icon-bg" style={{color: '#7b1fa2'}}>
                  <CompanionIcon />
                </div>
                <span className="yip-role-label">Companion</span>
                <div className="yip-action-btn">Continue →</div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Auth Form (Login or Register) */}
        {step === 'auth' && (
          <div className="auth-step">
            <h2 className="step-title yip-title">
              {role === 'patient' ? 'Patient' : 'Companion'} {isLogin ? 'Login' : 'Registration'}
            </h2>
            <p className="step-sub yip-sub">
              {isLogin ? 'Welcome back! Login to your account.' : 'Create your secure account to get started.'}
            </p>

            <div className="yip-form">
              {!isLogin && (
                <div className="form-group yip-form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="yip-input"
                  />
                </div>
              )}

              <div className="form-group yip-form-group">
                <label>Mobile Number {!isLogin && <span className="label-note">(Aadhaar-linked)</span>}</label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  value={mobile}
                  onChange={e => setMobile(e.target.value.replace(/\D/g, ''))}
                  className="yip-input"
                />
              </div>

              <div className="form-group yip-form-group">
                <label>Password</label>
                <div className="password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={isLogin ? "Enter your password" : "Create a strong password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="yip-input yip-input-pass"
                  />
                  <button tabIndex={-1} type="button" className="pass-toggle" onClick={() => setShowPassword(!showPassword)}>
                    <EyeIcon off={!showPassword} />
                  </button>
                </div>
              </div>

              {!isLogin && (
                <>
                  <div className="form-group yip-form-group">
                    <label>Date of Birth <span className="label-note">(18+)</span></label>
                    <input
                      type="date"
                      value={dob}
                      max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                      onChange={e => setDob(e.target.value)}
                      className="yip-input"
                    />
                  </div>

                  {role === 'patient' && (
                    <div className="form-group yip-form-group">
                      <label>Aadhaar Number</label>
                      <input
                        type="text"
                        placeholder="12-digit Aadhaar number"
                        maxLength={12}
                        value={aadhaar}
                        onChange={e => setAadhaar(e.target.value.replace(/\D/g, ''))}
                        className="yip-input"
                      />
                    </div>
                  )}
                </>
              )}

              {isLogin && (
                <div className="forgot-pass-wrap">
                  <span className="forgot-pass">Forgot Password?</span>
                </div>
              )}

              {error && <p className="auth-error">⚠️ {error}</p>}

              <button className="btn-primary auth-btn yip-main-btn" onClick={handleAuthSubmit}>
                {isLogin ? 'Login' : 'Register'}
              </button>

              <div className="yip-divider">
                <span>Or</span>
              </div>

              <button className="btn-outline auth-btn yip-sec-btn" onClick={toggleAuthMode}>
                {isLogin ? 'Register' : 'Login'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: OTP Verification (Register only) */}
        {step === 'otp' && (
          <div className="auth-step">
            <h2 className="step-title yip-title">Verify Mobile</h2>
            <p className="step-sub yip-sub">Enter the 6-digit OTP sent to +91 {mobile}</p>

            <div className="otp-boxes" style={{ marginTop: '10px' }}>
              {[0, 1, 2, 3, 4, 5].map(i => (
                <input
                  key={i}
                  type="text"
                  maxLength={1}
                  className="otp-box yip-otp-box"
                  value={otp[i] || ''}
                  onChange={e => {
                    const val = e.target.value.replace(/\D/g, '');
                    const otpArr = otp.split('');
                    otpArr[i] = val;
                    setOtp(otpArr.join(''));
                    if (val && e.target.nextSibling) {
                      (e.target.nextSibling as HTMLInputElement).focus();
                    }
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Backspace' && !otp[i] && e.target !== (e.target as HTMLInputElement).parentElement?.firstChild) {
                      ((e.target as HTMLInputElement).previousSibling as HTMLInputElement).focus();
                    }
                  }}
                />
              ))}
            </div>

            {error && <p className="auth-error" style={{ marginTop: '16px' }}>⚠️ {error}</p>}

            <button className="btn-primary auth-btn yip-main-btn" style={{ marginTop: '32px' }} onClick={handleVerifyOtp}>
              Verify & Complete
            </button>
          </div>
        )}

        {/* STEP 3.5: Companion Profile Completion */}
        {step === 'companion_profile' && (
          <div className="auth-step">
            <h2 className="step-title yip-title">Complete Profile</h2>
            <p className="step-sub yip-sub">Submit credentials for admin approval.</p>

            <div className="yip-form yip-scroll-form">
              <div className="form-group yip-form-group">
                <label>Profession / Role</label>
                <select value={profession} onChange={e => setProfession(e.target.value)} className="yip-input">
                  <option value="">Select your role</option>
                  <option value="ASHA Worker">ASHA Worker</option>
                  <option value="Nursing Student">Nursing Student</option>
                  <option value="Medical Student">Medical Student</option>
                  <option value="NGO Volunteer">NGO Volunteer</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group yip-form-group">
                <label>Upload Clear Photo</label>
                <input type="file" accept="image/*" className="yip-file-input" onChange={e => setPhoto(e.target.files?.[0] || null)} />
              </div>

              <div className="form-group yip-form-group">
                <label>Police Clearance Certificate</label>
                <input type="file" accept=".pdf,image/*" className="yip-file-input" onChange={e => setClearance(e.target.files?.[0] || null)} />
              </div>

              <div className="form-group yip-form-group">
                <label>Government ID (Aadhaar / Voter ID)</label>
                <input type="file" accept=".pdf,image/*" className="yip-file-input" onChange={e => setGovId(e.target.files?.[0] || null)} />
              </div>

              {profession === 'ASHA Worker' && (
                <div className="form-group yip-form-group">
                  <label>Goverment ASHA ID Number</label>
                  <input type="text" placeholder="Enter ID number" className="yip-input" value={ashaId} onChange={e => setAshaId(e.target.value)} />
                </div>
              )}

              {(profession === 'Nursing Student' || profession === 'Medical Student' || profession === 'NGO Volunteer') && (
                <>
                  <div className="form-group yip-form-group">
                    <label>Institution / NGO Name</label>
                    <input type="text" placeholder="e.g., AIIMS, Snehi" className="yip-input" value={instName} onChange={e => setInstName(e.target.value)} />
                  </div>
                  <div className="form-group yip-form-group">
                    <label>Institution ID Card</label>
                    <input type="file" accept="image/*,.pdf" className="yip-file-input" onChange={e => setInstIdPhoto(e.target.files?.[0] || null)} />
                  </div>
                </>
              )}

              {error && <p className="auth-error">⚠️ {error}</p>}
              
              <button 
                className="btn-primary auth-btn yip-main-btn" 
                onClick={() => {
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
                  setStep('success'); // Move to pending approval success
                }}
              >
                Submit for Approval
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Success */}
        {step === 'success' && (
          <div className="auth-step auth-success">
            <div className="success-icon">{(!isLogin && role === 'companion') ? '⏳' : '🎉'}</div>
            <h2 className="step-title yip-title">
              {isLogin ? 'Welcome back!' : (role === 'companion' ? 'Pending Approval' : 'Registration Complete!')}
            </h2>
            <p className="step-sub yip-sub" style={{marginBottom: 24}}>
              {isLogin
                ? 'You are now securely logged in.'
                : (role === 'companion' 
                    ? 'Your profile documents have been submitted and are pending admin approval.' 
                    : 'Your patient account has been created securely.')}
            </p>
            <div className="success-badge">
              {role === 'patient' 
                ? '🌸 Patient Account Active' 
                : (isLogin ? '🤝 Companion Account Active' : '⏳ Companion Pending')
              }
            </div>
            <button 
              className="btn-primary auth-btn yip-main-btn" 
              style={{marginTop: 32}}
              onClick={() => navigate(role === 'companion' ? '/companion' : '/patient')}
            >
              Go to Dashboard →
            </button>
          </div>
        )}

        {/* Trust footer */}
        {step !== 'success' && step !== 'role' && (
          <div className="auth-trust">
            <span>🔒 Aadhaar-secured</span>
            <span>•</span>
            <span>🛡️ 100% Private</span>
          </div>
        )}
      </div>
    </div>
  );
}
