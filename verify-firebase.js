import * as fb from './firebase.js';
import { collection, getDocs } from 'firebase/firestore';

async function main() {
  console.log('Module exports:', Object.keys(fb));
  const db = fb.db;
  console.log('Firebase DB object present:', !!db);
  if (!db) return;
  try {
    const col = collection(db, 'test');
    const snapshot = await getDocs(col);
    console.log('Retrieved', snapshot.size, 'documents from `test` collection');
  } catch (err) {
    console.error('Could not read `test` collection (might be blocked by security rules):', err && err.message ? err.message : err);
  }
}

main();
