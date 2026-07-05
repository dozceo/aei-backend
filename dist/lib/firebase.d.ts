import { App } from 'firebase-admin/app';
import { Auth } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';
declare const FIRESTORE_DATABASE_ID: string;
export declare function getFirebaseApp(): App;
export declare function getFirebaseAuth(): Auth;
export declare function getFirestoreDb(): Firestore;
export { FIRESTORE_DATABASE_ID };
//# sourceMappingURL=firebase.d.ts.map