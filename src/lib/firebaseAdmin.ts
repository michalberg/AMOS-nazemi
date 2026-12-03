import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getAuth, type Auth } from "firebase-admin/auth";

let _app: App | null = null;

function getAdminApp(): App {
  if (_app) return _app;
  if (getApps().length) {
    _app = getApp();
    return _app;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  // Explicitní credentials (typicky lokálně). Na Firebase App Hosting se použijí
  // Application Default Credentials (service account Cloud Run).
  if (projectId && clientEmail && privateKey) {
    _app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  } else {
    _app = initializeApp();
  }
  return _app;
}

let _db: Firestore | null = null;

function getDb(): Firestore {
  if (_db) return _db;
  const db = getFirestore(getAdminApp());
  // - ignoreUndefinedProperties: prázdná volitelná pole se ignorují
  // - preferRest: použít REST místo gRPC (gRPC v některých prostředích selhává
  //   chybou UNAUTHENTICATED; REST funguje spolehlivě)
  //   S emulátorem (FIRESTORE_EMULATOR_HOST) se REST nepoužije: klient by pak
  //   emulátor ignoroval a hledal Google credentials.
  // settings() lze volat jen jednou; při hot-reloadu už může být inicializováno.
  try {
    db.settings({ ignoreUndefinedProperties: true, preferRest: !process.env.FIRESTORE_EMULATOR_HOST });
  } catch {
    // už inicializováno – ignorujeme
  }
  _db = db;
  return _db;
}

// Líné proxy – Admin SDK se inicializuje až při prvním skutečném použití za běhu,
// nikoli při importu modulu (aby `next build` nepotřeboval credentials).
export const adminDb: Firestore = new Proxy({} as Firestore, {
  get(_t, prop) {
    const db = getDb();
    // @ts-expect-error - dynamický přístup k metodám Firestore
    const value = db[prop];
    return typeof value === "function" ? value.bind(db) : value;
  },
});

export const adminAuth: Auth = new Proxy({} as Auth, {
  get(_t, prop) {
    const auth = getAuth(getAdminApp());
    // @ts-expect-error - dynamický přístup k metodám Auth
    const value = auth[prop];
    return typeof value === "function" ? value.bind(auth) : value;
  },
});
