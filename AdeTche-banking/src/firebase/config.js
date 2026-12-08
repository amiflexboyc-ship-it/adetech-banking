
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCmPgudsw6l4gXgoTg61quV-3Rlsf-_lL4",  
  authDomain: "banking-6e05a.firebaseapp.com",
  projectId: "banking-6e05a",
  storageBucket: "banking-6e05a.firebasestorage.app",
  messagingSenderId: "602756693014",
  appId: "1:602756693014:web:9cc1032dad79c21a670937",
  measurementId: "G-RD3FWGJS2G"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export default app;
