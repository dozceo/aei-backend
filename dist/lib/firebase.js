"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FIRESTORE_DATABASE_ID = void 0;
exports.getFirebaseApp = getFirebaseApp;
exports.getFirebaseAuth = getFirebaseAuth;
exports.getFirestoreDb = getFirestoreDb;
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const logger_1 = require("./logger");
const FIRESTORE_DATABASE_ID = process.env.FIRESTORE_DATABASE_ID || 'zero2dev';
exports.FIRESTORE_DATABASE_ID = FIRESTORE_DATABASE_ID;
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;
let app;
let auth;
let db;
function parseServiceAccount() {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw)
        return undefined;
    try {
        return JSON.parse(raw);
    }
    catch {
        logger_1.logger.warn('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON');
        return undefined;
    }
}
function initFirebase() {
    if ((0, app_1.getApps)().length) {
        return (0, app_1.getApps)()[0];
    }
    const serviceAccount = parseServiceAccount();
    const options = serviceAccount
        ? { credential: (0, app_1.cert)(serviceAccount) }
        : {};
    if (FIREBASE_PROJECT_ID) {
        options.projectId = FIREBASE_PROJECT_ID;
    }
    const initialized = (0, app_1.initializeApp)(options);
    logger_1.logger.info('Firebase Admin initialized', {
        projectId: FIREBASE_PROJECT_ID || 'adc',
        databaseId: FIRESTORE_DATABASE_ID,
    });
    return initialized;
}
function getFirebaseApp() {
    if (!app)
        app = initFirebase();
    return app;
}
function getFirebaseAuth() {
    if (!auth)
        auth = (0, auth_1.getAuth)(getFirebaseApp());
    return auth;
}
function getFirestoreDb() {
    if (!db)
        db = (0, firestore_1.getFirestore)(getFirebaseApp(), FIRESTORE_DATABASE_ID);
    return db;
}
//# sourceMappingURL=firebase.js.map