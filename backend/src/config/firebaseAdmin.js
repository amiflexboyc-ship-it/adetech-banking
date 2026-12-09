import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

let adminAuth;

const getFirebaseAdminAuth = () => {
  if (adminAuth) return adminAuth;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error('FIREBASE_PROJECT_ID must match the Firebase client project.');
  }

  let app = getApps().find((candidate) => candidate.name === 'adetech-firebase-admin');
  if (!app) {
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    let credential = applicationDefault();
    if (serviceAccountJson) {
      let serviceAccount;
      try {
        serviceAccount = JSON.parse(serviceAccountJson);
      } catch {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must contain valid service-account JSON.');
      }
      if (serviceAccount.project_id !== projectId) {
        const error = new Error('FIREBASE_PROJECT_ID must exactly match the service-account project_id.');
        error.code = 'FIREBASE_ADMIN_PROJECT_MISMATCH';
        throw error;
      }
      credential = cert(serviceAccount);
    }
    app = initializeApp(
      { credential, projectId },
      'adetech-firebase-admin'
    );
  }

  adminAuth = getAuth(app);
  return adminAuth;
};

export const firebaseAdminAuth = {
  verifyIdToken(token) {
    return getFirebaseAdminAuth().verifyIdToken(token, true);
  }
};

export default firebaseAdminAuth;
