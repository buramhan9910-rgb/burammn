import admin from 'firebase-admin';

export function firebaseReady() {
  return Boolean(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
}

export function getAdmin() {
  if (!firebaseReady()) {
    const error = new Error('firebase_not_configured');
    error.status = 503;
    throw error;
  }
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'burammn-7389c.firebasestorage.app',
    });
  }
  return admin;
}

export async function signedDownload(storagePath) {
  if (!storagePath) return null;
  const bucket = getAdmin().storage().bucket();
  const [url] = await bucket.file(storagePath).getSignedUrl({
    action: 'read',
    expires: Date.now() + 24 * 60 * 60 * 1000,
  });
  return url;
}
