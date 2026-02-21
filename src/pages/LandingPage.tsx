import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useNavigate } from 'react-router-dom';
import SplitText from '../components/SplitText';
import logo from '../assets/logo.png';
import './LandingPage.css';

export default function LandingPage() {
  const navigate = useNavigate();
  const logoRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [showName, setShowName] = useState(false);
  const [showMotto, setShowMotto] = useState(false);
  const [showCta, setShowCta] = useState(false);

  useEffect(() => {
    const tl = gsap.timeline();

    // 1. Logo bounces in
    tl.fromTo(
      logoRef.current,
      { scale: 0, opacity: 0, y: -30 },
      { scale: 1, opacity: 1, y: 0, duration: 0.8, ease: 'back.out(1.7)' }
    )
    // 2. Small pause then reveal name
    .call(() => setShowName(true), [], '+=0.2')
    // 3. After name finishes (~1.4s), show motto
    .call(() => setShowMotto(true), [], '+=1.4')
    // 4. After motto finishes, show CTA
    .call(() => setShowCta(true), [], '+=1.2')
    .fromTo(
      ctaRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' },
      '<'
    );
  }, []);

  return (
    <div className="landing-page">
      {/* Decorative blobs */}
      <div className="lp-blob lp-blob-1" />
      <div className="lp-blob lp-blob-2" />
      <div className="lp-blob lp-blob-3" />

      <main className="lp-center">
        {/* Logo */}
        <div ref={logoRef} className="lp-logo-wrap" style={{ opacity: 0 }}>
          <img src={logo} alt="Sahayathrika logo" className="lp-logo" />
        </div>

        {/* App name — SplitText */}
        <div className="lp-name-wrap">
          {showName && (
            <SplitText
              text="Sahayathrika"
              tag="h1"
              className="lp-app-name"
              splitType="chars"
              duration={1.1}
              delay={60}
              ease="power4.out"
              from={{ opacity: 0, y: 60, rotationX: -40 }}
              to={{ opacity: 1, y: 0, rotationX: 0 }}
              threshold={0}
              rootMargin="0px"
              textAlign="center"
            />
          )}
        </div>

        {/* Motto — SplitText */}
        <div className="lp-motto-wrap">
          {showMotto && (
            <SplitText
              text="The Strength of a Sister, The Trust of a Professional."
              tag="p"
              className="lp-motto-styled"
              splitType="words"
              duration={0.9}
              delay={50}
              ease="power3.out"
              from={{ opacity: 0, y: 30 }}
              to={{ opacity: 1, y: 0 }}
              threshold={0}
              rootMargin="0px"
              textAlign="center"
            />
          )}
        </div>

        {/* CTA buttons */}
        <div ref={ctaRef} className="lp-cta" style={{ opacity: 0 }}>
          <button className="btn-primary lp-btn lp-btn-register" onClick={() => navigate('/auth')}>
            Get Started
          </button>
          <button className="btn-outline lp-btn" onClick={() => navigate('/about')}>
            About Us
          </button>
        </div>

        {/* Trust row */}
        {showCta && (
          <div className="lp-trust">
            <span>🔒 Aadhaar-Verified</span>
            <span className="lp-dot">•</span>
            <span>🛡️ 100% Private</span>
            <span className="lp-dot">•</span>
            <span>✅ Judgment-Free</span>
          </div>
        )}
      </main>
    </div>
  );
}
