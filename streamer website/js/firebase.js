import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
    getFirestore
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

import {
    getAuth
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyAEjAdFUBXgoahWGDcaETyUKftxp4u-NKY",
    authDomain: "launcher-f90d4.firebaseapp.com",
    projectId: "launcher-f90d4",
    storageBucket: "launcher-f90d4.firebasestorage.app",
    messagingSenderId: "744471326470",
    appId: "1:744471326470:web:b8989cdfea07d24ad77887",
    measurementId: "G-PXK1TWLMND"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };