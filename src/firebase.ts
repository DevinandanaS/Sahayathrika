import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

/**
 * Firebase configuration for Sahayathrika
 *
 * HOW TO GET THESE VALUES (one-time setup, ~5 minutes):
 * ─────────────────────────────────────────────────────
 * 1. Go to https://console.firebase.google.com
 * 2. Click "Add project" → name it "sahayathrika" → Continue
 * 3. Disable Google Analytics (not needed) → Create project
 * 4. Click "</>" (Web app) → Register app name → Continue
 * 5. Copy the firebaseConfig object values below
 *
 * ENABLE PHONE AUTH:
 * 6. Left sidebar → Build → Authentication → Get started
 * 7. Sign-in method tab → Phone → Enable → Save
 * 8. (For testing) Add test phone numbers in Authentication → Settings
 *
 * COPY YOUR CONFIG HERE ↓
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Debug: Log Firebase initialization
console.log('Firebase initialized:', {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  hasAuth: !!auth
});
