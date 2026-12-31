
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

export const firebaseConfig = {
  apiKey: "AIzaSyDVkYj0tu1ItoADfnTmCkZPOjxhNGw-Jhg",
  authDomain: "mercadinhorpg.firebaseapp.com",
  projectId: "mercadinhorpg",
  storageBucket: "mercadinhorpg.firebasestorage.app",
  messagingSenderId: "209908977023",
  appId: "1:209908977023:web:5f8b26f3f59477f9aede4a",
  measurementId: "G-R124RL25BJ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
