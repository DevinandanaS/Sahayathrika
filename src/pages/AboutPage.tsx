import { useNavigate } from 'react-router-dom';
import './AboutPage.css';
import logo from '../assets/logo.png';

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="ap-layout">
      {/* Background decorations similar to AuthPage/LandingPage */}
      <div className="ap-bg-circle ap-bg-circle-1" />
      <div className="ap-bg-circle ap-bg-circle-2" />

      <div className="ap-card">
        <div className="ap-header">
           <button className="ap-back-btn" onClick={() => navigate(-1)}>
             ←
           </button>
           <img src={logo} alt="Sahayathrika" className="ap-logo" />
        </div>

        <h1 className="ap-title ap-gradient-text">About Sahayathrika</h1>
        
        <div className="ap-content-body">
          <p>
            <strong>Sahayathrika</strong> was born from a simple but powerful need: ensuring every woman and vulnerable individual has a safe, trusted, and judgment-free companion when navigating healthcare spaces.
          </p>
          <p>
            For <span className="ap-highlight">single working women and solo travelers</span> living away from home, visiting a clinic or diagnostic center alone can be intimidating and unsafe. Without a reliable support system, many postpone essential checkups due to concerns over privacy and physical safety.
          </p>
          <p>
            Additionally, <span className="ap-highlight">married women in conservative households</span> often delay necessary checkups because medical facilities and transportation lack adequate privacy, or they require same-gender accompaniment that would allow them to visit clinics independently without male family escorts.
          </p>
          <p>
            Similarly, <span className="ap-highlight">elderly parents</span> whose children live far away face immense anxiety and logistical nightmares when attending routine hospital visits alone, struggling to navigate complex facilities and communicate with doctors.
          </p>
          <p>
            To solve this, Sahayathrika connects you with verified, empathetic female companions—bridging the gap in healthcare accessibility by providing the <em>strength of a sister and the trust of a professional</em>.
          </p>
        </div>
      </div>
    </div>
  );
}
