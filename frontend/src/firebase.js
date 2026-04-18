import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyB-WwaaBNcPN2kAhHWKToRX351TQnaP0qs",
  authDomain: "nda-management-system.firebaseapp.com",
  projectId: "nda-management-system",
  storageBucket: "nda-management-system.firebasestorage.app",
  messagingSenderId: "1072871545387",
  appId: "1:1072871545387:web:6a7684ce0177f8ec19a86e",
  measurementId: "G-3XJ4831J77"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;