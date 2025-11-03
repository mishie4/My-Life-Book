import db from './firebase.js';
import { doc, setDoc, deleteDoc, getDoc } from 'firebase/firestore';

async function main() {
  console.log('Starting write-delete test...');
  try {
    const id = 'temp-' + Date.now();
    const ref = doc(db, 'test-temp', id);

    await setDoc(ref, { createdAt: new Date().toISOString(), note: 'temp write test' });
    console.log('Wrote doc id', id);

    const snapshot = await getDoc(ref);
    console.log('Read back exists:', snapshot.exists());

    await deleteDoc(ref);
    console.log('Deleted doc id', id);
  } catch (err) {
    console.error('Write/Delete failed (likely security rules or network issue):', err && err.message ? err.message : err);
  }
}

main();
