
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDSx-F8T0obNCxwedoF_Fn2bM9qu589a1U",
  authDomain: "mail-box-client-b8eb2.firebaseapp.com",
  databaseURL: "https://mail-box-client-b8eb2-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "mail-box-client-b8eb2",
  storageBucket: "mail-box-client-b8eb2.firebasestorage.app",
  messagingSenderId: "953968187595",
  appId: "1:953968187595:web:50c9e69c7c7cdcb442234e"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const database = getDatabase(app);
