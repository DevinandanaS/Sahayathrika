const admin = require('firebase-admin');

/**
 * Firebase Admin SDK initializer
 *
 * Requires these in your backend/.env:
 *   FIREBASE_PROJECT_ID=your-project-id
 *   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
 *   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
 *
 * HOW TO GET THESE (one-time setup):
 *   1. Go to https://console.firebase.google.com
 *   2. Create a project (or open existing one)
 *   3. Project Settings → Service Accounts
 *   4. Click "Generate new private key" → download JSON file
 *   5. Copy the values from JSON into your .env
 */

let initialized = false;

function initFirebaseAdmin() {
  if (initialized || admin.apps.length > 0) return admin;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKey) {
    console.warn('⚠️  Firebase Admin SDK not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY in .env');
    return null;
  }

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      // The private key in .env has literal \n — convert to actual newlines
      privateKey: privateKey.replace(/\\n/g, '\n'),
    }),
  });

  initialized = true;
  console.log(`✅ Firebase Admin SDK initialized (project: ${projectId})`);
  return admin;
}

/**
 * Verify a Firebase ID token and return the decoded payload.
 * @param {string} idToken - Token from client after phone OTP verification
 * @returns {Promise<import('firebase-admin').auth.DecodedIdToken>}
 */
async function verifyFirebaseToken(idToken) {
  const app = initFirebaseAdmin();
  if (!app) {
    throw new Error('Firebase Admin not configured. Add Firebase credentials to .env');
  }
  const decoded = await app.auth().verifyIdToken(idToken, true);
  return decoded;
}

module.exports = { initFirebaseAdmin, verifyFirebaseToken };
