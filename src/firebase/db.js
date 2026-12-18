// src/firebase/db.js
import {
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export const subscribeCollection = (colName, callback) => {
  return onSnapshot(collection(db, colName), (snapshot) => {
    const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(data);
  });
};

export const addItem = (colName, data) =>
  addDoc(collection(db, colName), { ...data, createdAt: serverTimestamp() });

export const setItem = (colName, id, data) =>
  setDoc(doc(db, colName, id), { ...data, createdAt: serverTimestamp() }, { merge: true });

export const updateItem = (colName, id, data) =>
  updateDoc(doc(db, colName, id), data);

export const deleteItem = (colName, id) =>
  deleteDoc(doc(db, colName, id));