import { initializeApp } from 'firebase/app';

import { getAuth } from 'firebase/auth';

import { getFirestore } from 'firebase/firestore';

import { getAnalytics } from 'firebase/analytics';

import firebaseConfig from '../../firebase-applet-config.json';

const app =
  initializeApp(firebaseConfig);

export const db =
  getFirestore(
    app,
    (firebaseConfig as any)
      .firestoreDatabaseId
      || '(default)'
  );

// ✅ FIXED
export const auth =
  getAuth(app);

export const analytics =
  typeof window !== 'undefined'
    ? getAnalytics(app)
    : null;