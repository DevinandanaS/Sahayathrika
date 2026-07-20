import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  signInWithPhoneNumber,
  RecaptchaVerifier,
  type ConfirmationResult,
} from 'firebase/auth';
import { auth } from '../firebase';
import './AuthPage.css';
import logo from '../assets/logo.png';
import {
  registerPatient,
  registerCompanion,
  login,
  setToken,
  setUser,
} from '../api';

type Role = 'patient' | 'companion';
type Step = 'role' | 'phone' | 'otp' | 'details' | 'companion_profile' | 'success';

/* ── Icons ──────────────────────────────────────────────────────────────── */
const PatientIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    <path d="M12 14v4" /><path d="M10 16h4" />
  </svg>
);

const CompanionIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const EyeIcon = ({ off }: { off?: boolean }) => (
  off
    ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
);

const Spinner = () => <span className="btn-spinner" aria-label="Loading" />;

export default function AuthPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role | null>(null);
  const [step, setStep] = useState<Step>('role');
  const [isLogin, setIsLogin] = useState(false);
  const [loading, setLoading] = useState(false);

  // Firebase state
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [firebaseIdToken, setFirebaseIdToken] = useState<string>('');
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  // Phone & OTP
  const [mobile, setMobile] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [resendTimer, setResendTimer] = useState(0);

  // Details
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [dob, setDob] = useState('');
  const [aadhaar, setAadhaar] = useState('');

  // Login
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Companion profile
  const [profession, setProfession] = useState('');
  const [ashaId, setAshaId] = useState('');
  const [instName, setInstName] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [clearance, setClearance] = useState<File | null>(null);
  const [govId, setGovId] = useState<File | null>(null);
  const [instIdPhoto, setInstIdPhoto] = useState<File | null>(null);

  const [error, setError] = useState('');

  const otp = otpDigits.join('');

  // Resend countdown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer(t => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  // Initialize reCAPTCHA (Firebase requirement for phone auth)
  const initRecaptcha = () => {
    if (recaptchaVerifierRef.current) return recaptchaVerifierRef.current;

    const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'normal', // Changed from 'invisible' to 'normal' for debugging
      callback: () => { /* reCAPTCHA solved */ },
      'expired-callback': () => {
        console.log('reCAPTCHA expired');
      },
    });
    recaptchaVerifierRef.current = verifier;
    return verifier;
  };

  const isAbove18 = (d: string) => {
    if (!d) return false;
    const bd = new Date(d);
    const today = new Date();
    const age = today.getFullYear() - bd.getFullYear();
    const m = today.getMonth() - bd.getMonth();
    return (m < 0 || (m === 0 && today.getDate() < bd.getDate())) ? age - 1 >= 18 : age >= 18;
  };

  const handleRoleSelect = (r: Role) => {
    setRole(r);
    setIsLogin(false);
    setStep('phone');
    setError('');
  };

  const handleBack = () => {
    setError('');
    if (step === 'phone') setStep('role');
    else if (step === 'otp') { setStep('phone'); setOtpDigits(['', '', '', '', '', '']); }
    else if (step === 'details') setStep('phone');
    else if (step === 'companion_profile') setStep('details');
    else navigate('/');
  };

  // ── SEND OTP via Backend (Development Mode) ───────────────────────────────
  const handleSendOtp = async () => {
    setError('');
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (isLogin) {
      setStep('details');
      return;
    }

    setLoading(true);
    try {
      console.log('Sending OTP via backend to:', mobile);
      const res = await fetch('http://localhost:5000/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: mobile, role: role! }),
      });
      
      const data = await res.json();
      console.log('Backend response:', data);
      
      if (!data.success) {
        setError(data.message || 'Failed to send OTP');
        return;
      }
      
      // In dev mode, backend returns the OTP in response
      if (data.devOtp) {
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📱 DEV MODE - OTP:', data.devOtp);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      }
      
      setResendTimer(30);
      setOtpDigits(['', '', '', '', '', '']);
      setStep('otp');
    } catch (err: unknown) {
      console.error('Backend OTP error:', err);
      setError('Could not connect to server. Make sure backend is running on port 5000.');
    } finally {
      setLoading(false);
    }
  };

  // ── VERIFY OTP via Backend ────────────────────────────────────────────────
  const handleVerifyOtp = async () => {
    setError('');
    if (otp.length !== 6) { setError('Please enter the complete 6-digit OTP.'); return; }

    setLoading(true);
    try {
      console.log('Verifying OTP via backend...');
      const res = await fetch('http://localhost:5000/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: mobile, otp, role: role! }),
      });
      
      const data = await res.json();
      console.log('Verification response:', data);
      
      if (!data.success) {
        setError(data.message || 'Verification failed');
        return;
      }
      
      // OTP verified, proceed to details
      setStep('details');
    } catch (err: unknown) {
      console.error('Verification error:', err);
      setError('Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── RESEND OTP via Backend ────────────────────────────────────────────────
  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: mobile, role: role! }),
      });
      
      const data = await res.json();
      
      if (!data.success) {
        setError(data.message || 'Failed to resend OTP');
        return;
      }
      
      if (data.devOtp) {
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📱 DEV MODE - NEW OTP:', data.devOtp);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      }
      
      setResendTimer(30);
      setOtpDigits(['', '', '', '', '', '']);
    } catch {
      setError('Failed to resend OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── DETAILS STEP ──────────────────────────────────────────────────────────
  const handleDetailsSubmit = async () => {
    setError('');

    if (isLogin) {
      if (!loginPassword) { setError('Please enter your password.'); return; }
      setLoading(true);
      try {
        const res = await login(mobile, loginPassword, role!);
        if (!res.success) { setError(res.message || 'Login failed.'); return; }
        if (res.token) setToken(res.token);
        if (res.user && res.role) setUser(res.user as object, res.role);
        setStep('success');
      } catch { setError('Could not reach the server.'); }
      finally { setLoading(false); }
      return;
    }

    // Register validation
    if (!name.trim()) { setError('Please enter your full name.'); return; }
    if (!dob) { setError('Please enter your date of birth.'); return; }
    if (!isAbove18(dob)) { setError('You must be 18 or older to register.'); return; }
    if (!password || password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (role === 'patient' && !/^\d{12}$/.test(aadhaar)) {
      setError('Please enter a valid 12-digit Aadhaar number.'); return;
    }
    if (role === 'patient') {
      setLoading(true);
      try {
        const res = await registerPatient({ 
          phone: mobile,  // Changed from idToken to phone
          name: name.trim(), 
          password, 
          dob, 
          aadhaar 
        });
        if (!res.success) { setError(res.message || 'Registration failed.'); return; }
        if (res.token) setToken(res.token);
        if (res.user && res.role) setUser(res.user as object, res.role);
        setStep('success');
      } catch { setError('Could not reach the server.'); }
      finally { setLoading(false); }
    } else {
      setStep('companion_profile');
    }
  };

  // ── COMPANION PROFILE SUBMIT ──────────────────────────────────────────────
  const handleCompanionSubmit = async () => {
    setError('');
    if (!profession) { setError('Please select your profession.'); return; }
    if (!photo) { setError('Please upload a clear profile photo.'); return; }
    if (!clearance) { setError('Please upload your police clearance certificate.'); return; }
    if (!govId) { setError('Please upload a Government ID.'); return; }
    if (profession === 'ASHA Worker' && !ashaId.trim()) { setError('ASHA ID is required.'); return; }
    if (['Nursing Student', 'Medical Student', 'NGO Volunteer'].includes(profession)) {
      if (!instName.trim()) { setError('Institution name is required.'); return; }
      if (!instIdPhoto) { setError('Institution ID card is required.'); return; }
    }
    const formData = new FormData();
    formData.append('phone', mobile);  // Changed from idToken to phone
    formData.append('name', name.trim());
    formData.append('password', password);
    formData.append('dob', dob);
    formData.append('profession', profession);
    if (ashaId) formData.append('ashaId', ashaId);
    if (instName) formData.append('instName', instName);
    formData.append('photo', photo);
    formData.append('clearance', clearance);
    formData.append('govId', govId);
    if (instIdPhoto) formData.append('instIdPhoto', instIdPhoto);

    setLoading(true);
    try {
      const res = await registerCompanion(formData);
      if (!res.success) { setError(res.message || 'Registration failed.'); return; }
      if (res.token) setToken(res.token);
      if (res.user && res.role) setUser(res.user as object, res.role);
      setStep('success');
    } catch { setError('Could not reach the server.'); }
    finally { setLoading(false); }
  };

  const handleOtpInput = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) otpRefs.current[index - 1]?.focus();
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtpDigits(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-circle auth-bg-circle-1" />
      <div className="auth-bg-circle auth-bg-circle-2" />

      {/* reCAPTCHA container (Firebase requirement) */}
      <div id="recaptcha-container" ref={recaptchaContainerRef} style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }} />

      <div className="auth-card yip-card">
        {step !== 'success' && (
          <div className="yip-header" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button className="yip-back" onClick={handleBack} style={{ fontSize: '1.5rem', padding: '4px 8px', display: 'flex', alignItems: 'center', border: 'none', background: 'transparent' }}>←</button>
            <img src={logo} alt="Sahayathrika" className="yip-small-logo" />
          </div>
        )}

        {/* ── STEP 1: Role ─────────────────────────────────────────── */}
        {step === 'role' && (
          <div className="auth-step yip-step">
            <h2 className="step-title yip-title">Welcome to Sahayathrika</h2>
            <p className="step-sub yip-sub">Select your account type to continue</p>
            <div className="yip-role-list">
              <div className="yip-role-card" onClick={() => handleRoleSelect('patient')}>
                <div className="yip-role-icon-bg" style={{ color: '#c2185b' }}><PatientIcon /></div>
                <span className="yip-role-label">Patient</span>
                <div className="yip-action-btn">Continue →</div>
              </div>
              <div className="yip-role-card" onClick={() => handleRoleSelect('companion')}>
                <div className="yip-role-icon-bg" style={{ color: '#7b1fa2' }}><CompanionIcon /></div>
                <span className="yip-role-label">Companion</span>
                <div className="yip-action-btn">Continue →</div>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 2: Phone ────────────────────────────────────────── */}
        {step === 'phone' && (
          <div className="auth-step">
            <h2 className="step-title yip-title">
              {role === 'patient' ? 'Patient' : 'Companion'} {isLogin ? 'Login' : 'Registration'}
            </h2>
            <p className="step-sub yip-sub">
              {isLogin ? 'Enter your registered mobile number.' : 'Enter your mobile number to receive OTP.'}
            </p>
            <div className="firebase-badge">🔒 Secured OTP Authentication</div>

            <div className="yip-form" style={{ marginTop: '16px' }}>
              <div className="form-group yip-form-group">
                <label>Mobile Number {!isLogin && <span className="label-note">(Aadhaar-linked)</span>}</label>
                <div className="phone-input-wrap">
                  <span className="phone-prefix">+91</span>
                  <input
                    id="phone-input"
                    type="tel"
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    value={mobile}
                    onChange={e => setMobile(e.target.value.replace(/\D/g, ''))}
                    className="yip-input phone-with-prefix"
                    onKeyDown={e => e.key === 'Enter' && handleSendOtp()}
                    autoFocus
                  />
                </div>
              </div>

              {error && <p className="auth-error">⚠️ {error}</p>}

              <button id="send-otp-btn" className="btn-primary auth-btn yip-main-btn" onClick={handleSendOtp} disabled={loading}>
                {loading ? <Spinner /> : (isLogin ? 'Continue →' : 'Send OTP →')}
              </button>

              <div className="yip-divider"><span>Or</span></div>
              <button className="btn-outline auth-btn yip-sec-btn" onClick={() => { setIsLogin(!isLogin); setError(''); }}>
                {isLogin ? 'Create new account' : 'Login to existing account'}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: OTP ──────────────────────────────────────────── */}
        {step === 'otp' && (
          <div className="auth-step">
            <h2 className="step-title yip-title">Enter OTP</h2>
            <p className="step-sub yip-sub">
              A 6-digit code was sent to <strong>+91 {mobile}</strong>
            </p>
            <div className="firebase-badge">🔒 Check backend console for OTP (dev mode)</div>

            <div className="otp-boxes" style={{ marginTop: '24px' }} onPaste={handleOtpPaste}>
              {otpDigits.map((digit, i) => (
                <input
                  key={i}
                  ref={el => { otpRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  className={`otp-box yip-otp-box${digit ? ' otp-filled' : ''}`}
                  value={digit}
                  onChange={e => handleOtpInput(i, e.target.value)}
                  onKeyDown={e => handleOtpKeyDown(i, e)}
                  autoFocus={i === 0}
                />
              ))}
            </div>

            {error && <p className="auth-error" style={{ marginTop: '16px' }}>⚠️ {error}</p>}

            <button
              id="verify-otp-btn"
              className="btn-primary auth-btn yip-main-btn"
              style={{ marginTop: '28px' }}
              onClick={handleVerifyOtp}
              disabled={loading || otp.length !== 6}
            >
              {loading ? <Spinner /> : 'Verify OTP →'}
            </button>

            <div className="resend-wrap">
              {resendTimer > 0
                ? <span className="resend-timer">Resend OTP in {resendTimer}s</span>
                : <button className="resend-btn" onClick={handleResendOtp} disabled={loading}>Resend OTP</button>
              }
            </div>
          </div>
        )}

        {/* ── STEP 4: Details ──────────────────────────────────────── */}
        {step === 'details' && (
          <div className="auth-step">
            <h2 className="step-title yip-title">
              {isLogin ? 'Welcome Back!' : `${role === 'patient' ? 'Patient' : 'Companion'} Details`}
            </h2>
            <p className="step-sub yip-sub">
              {isLogin ? 'Enter your password to login.' : 'Fill in your details to complete registration.'}
            </p>

            <div className="yip-form">
              {isLogin ? (
                <>
                  <div className="form-group yip-form-group">
                    <label>Mobile Number</label>
                    <div className="phone-input-wrap">
                      <span className="phone-prefix">+91</span>
                      <input type="tel" value={mobile} readOnly className="yip-input phone-with-prefix" style={{ opacity: 0.7 }} />
                    </div>
                  </div>
                  <div className="form-group yip-form-group">
                    <label>Password</label>
                    <div className="password-wrapper">
                      <input type={showLoginPassword ? 'text' : 'password'} placeholder="Enter your password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} className="yip-input yip-input-pass" onKeyDown={e => e.key === 'Enter' && handleDetailsSubmit()} autoFocus />
                      <button tabIndex={-1} type="button" className="pass-toggle" onClick={() => setShowLoginPassword(!showLoginPassword)}><EyeIcon off={!showLoginPassword} /></button>
                    </div>
                  </div>
                  <div className="forgot-pass-wrap"><span className="forgot-pass">Forgot Password?</span></div>
                </>
              ) : (
                <>
                  <div className="form-group yip-form-group">
                    <label>Full Name</label>
                    <input type="text" placeholder="Enter your full name" value={name} onChange={e => setName(e.target.value)} className="yip-input" autoFocus />
                  </div>
                  <div className="form-group yip-form-group">
                    <label>Mobile Number <span className="label-note">(verified ✓)</span></label>
                    <div className="phone-input-wrap">
                      <span className="phone-prefix">+91</span>
                      <input type="tel" value={mobile} readOnly className="yip-input phone-with-prefix" style={{ opacity: 0.7 }} />
                    </div>
                  </div>
                  <div className="form-group yip-form-group">
                    <label>Create Password</label>
                    <div className="password-wrapper">
                      <input type={showPassword ? 'text' : 'password'} placeholder="At least 6 characters" value={password} onChange={e => setPassword(e.target.value)} className="yip-input yip-input-pass" />
                      <button tabIndex={-1} type="button" className="pass-toggle" onClick={() => setShowPassword(!showPassword)}><EyeIcon off={!showPassword} /></button>
                    </div>
                  </div>
                  <div className="form-group yip-form-group">
                    <label>Date of Birth <span className="label-note">(18+)</span></label>
                    <input type="date" value={dob} max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]} onChange={e => setDob(e.target.value)} className="yip-input" />
                  </div>
                  {role === 'patient' && (
                    <div className="form-group yip-form-group">
                      <label>Aadhaar Number</label>
                      <input type="text" placeholder="12-digit Aadhaar number" maxLength={12} value={aadhaar} onChange={e => setAadhaar(e.target.value.replace(/\D/g, ''))} className="yip-input" />
                    </div>
                  )}
                </>
              )}

              {error && <p className="auth-error">⚠️ {error}</p>}

              <button id="details-submit-btn" className="btn-primary auth-btn yip-main-btn" onClick={handleDetailsSubmit} disabled={loading}>
                {loading ? <Spinner /> : (isLogin ? 'Login →' : (role === 'companion' ? 'Next: Profile →' : 'Complete Registration →'))}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 5: Companion Profile ─────────────────────────────── */}
        {step === 'companion_profile' && (
          <div className="auth-step">
            <h2 className="step-title yip-title">Complete Profile</h2>
            <p className="step-sub yip-sub">Submit your credentials for admin approval.</p>
            <div className="yip-form yip-scroll-form">
              <div className="form-group yip-form-group">
                <label>Profession / Role</label>
                <select value={profession} onChange={e => setProfession(e.target.value)} className="yip-input">
                  <option value="">Select your role</option>
                  <option>ASHA Worker</option>
                  <option>Nursing Student</option>
                  <option>Medical Student</option>
                  <option>NGO Volunteer</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="form-group yip-form-group">
                <label>Upload Clear Photo <span className="label-note">(JPG/PNG, max 5MB)</span></label>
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
                  <label>Government ASHA ID Number</label>
                  <input type="text" placeholder="Enter your ASHA ID" className="yip-input" value={ashaId} onChange={e => setAshaId(e.target.value)} />
                </div>
              )}
              {['Nursing Student', 'Medical Student', 'NGO Volunteer'].includes(profession) && (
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
              <button id="companion-submit-btn" className="btn-primary auth-btn yip-main-btn" onClick={handleCompanionSubmit} disabled={loading}>
                {loading ? <Spinner /> : 'Submit for Approval →'}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 6: Success ───────────────────────────────────────── */}
        {step === 'success' && (
          <div className="auth-step auth-success">
            <div className="success-icon">{(!isLogin && role === 'companion') ? '⏳' : '🎉'}</div>
            <h2 className="step-title yip-title">
              {isLogin ? 'Welcome back!' : (role === 'companion' ? 'Submitted for Approval' : 'Registration Complete!')}
            </h2>
            <p className="step-sub yip-sub" style={{ marginBottom: 24 }}>
              {isLogin ? 'You are now securely logged in.' : (role === 'companion' ? 'Your profile is pending admin approval.' : 'Your patient account has been saved securely.')}
            </p>
            <div className="success-badge">
              {role === 'patient' ? '🌸 Patient Account Active' : (isLogin ? '🤝 Companion Account Active' : '⏳ Companion Pending Approval')}
            </div>
            <button className="btn-primary auth-btn yip-main-btn" style={{ marginTop: 32 }} onClick={() => navigate(role === 'companion' ? '/companion' : '/patient')}>
              Go to Dashboard →
            </button>
          </div>
        )}

        {step !== 'success' && step !== 'role' && (
          <div className="auth-trust">
            <span>🔒 Secure OTP</span>
            <span>•</span>
            <span>🛡️ Aadhaar-verified</span>
            <span>•</span>
            <span>🔐 100% Private</span>
          </div>
        )}
      </div>
    </div>
  );
}
