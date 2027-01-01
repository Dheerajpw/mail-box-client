
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDSx-F8T0obNCxwedoF_Fn2bM9qu589a1U",
  authDomain: "mail-box-client-b8eb2.firebaseapp.com",
  projectId: "mail-box-client-b8eb2",
  storageBucket: "mail-box-client-b8eb2.firebasestorage.app",
  messagingSenderId: "953968187595",
  appId: "1:953968187595:web:50c9e69c7c7cdcb442234e"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
