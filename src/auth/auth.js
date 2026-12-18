// src/auth/auth.js
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../firebase/firebase";

export const subscribeAuthState = (callback) =>
  onAuthStateChanged(auth, callback);

export const logoutFirebaseUser = () => signOut(auth);