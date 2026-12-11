import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAHoiuRlfPp74EhbbtFm37PDpWDYA7dnQY",
  authDomain: "flutter-web-splendid-67.firebaseapp.com",
  projectId: "flutter-web-splendid-67",
  storageBucket: "flutter-web-splendid-67.firebasestorage.app",
  messagingSenderId: "760227197233",
  appId: "1:760227197233:web:71305d2620ebb6e9084010",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);
