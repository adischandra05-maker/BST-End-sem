import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { AppViewId, UserRole, UserSession } from './types/auth';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

const ALLOWED_ROLES: readonly UserRole[] = [
  'HR Head',
  'People Analytics Lead',
  'Department Partner',
];

const ALLOWED_VIEWS: readonly AppViewId[] = [
  'constellation',
  'overview',
  'patterns',
  'deep-dive',
  'high-performers',
  'hr-story',
  'report-generator',
  'data-lab',
];

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function sanitizeRole(value: unknown, fallback: UserRole = 'HR Head'): UserRole {
  return typeof value === 'string' && ALLOWED_ROLES.includes(value as UserRole)
    ? (value as UserRole)
    : fallback;
}

function sanitizeView(value: unknown, fallback: AppViewId = 'constellation'): AppViewId {
  return typeof value === 'string' && ALLOWED_VIEWS.includes(value as AppViewId)
    ? (value as AppViewId)
    : fallback;
}

function sanitizeDisplayName(user: User): string {
  const raw = (user.displayName || user.email?.split('@')[0] || 'HR Leader').trim();
  return raw.slice(0, 120) || 'HR Leader';
}

function sanitizeEmail(user: User): string {
  return (user.email || '').trim().slice(0, 320);
}

function sanitizePhotoUrl(user: User): string {
  return (user.photoURL || '').trim().slice(0, 512);
}

export interface ProfileSyncOptions {
  role: UserRole;
  defaultView: AppViewId;
  enable3DButtons: boolean;
  applyChoicesToExisting?: boolean;
}

export async function signInWithGoogleAccount() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutGoogleAccount() {
  return signOut(auth);
}

export async function syncGoogleUserProfile(
  user: User,
  options: ProfileSyncOptions
): Promise<UserSession> {
  if (!ID_PATTERN.test(user.uid) || user.uid.length > 128) {
    throw new Error('Invalid authenticated user identifier.');
  }

  const displayName = sanitizeDisplayName(user);
  const email = sanitizeEmail(user);
  const photoURL = sanitizePhotoUrl(user);

  const fallbackSession: UserSession = {
    uid: user.uid,
    name: displayName,
    email,
    photoURL,
    role: sanitizeRole(options.role),
    defaultView: sanitizeView(options.defaultView),
    enable3DButtons: Boolean(options.enable3DButtons),
  };

  if (!email || !user.emailVerified) {
    return fallbackSession;
  }

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let existingData: Record<string, unknown> | null = null;
  try {
    const snapshot = await getDoc(userRef);
    if (snapshot.exists()) {
      existingData = snapshot.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingData) {
    const createPayload = {
      uid: user.uid,
      email,
      displayName,
      photoURL,
      role: fallbackSession.role,
      defaultView: fallbackSession.defaultView,
      enable3DButtons: fallbackSession.enable3DButtons,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, createPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }

    return fallbackSession;
  }

  const resolvedRole = options.applyChoicesToExisting
    ? fallbackSession.role
    : sanitizeRole(existingData.role, fallbackSession.role);
  const resolvedView = options.applyChoicesToExisting
    ? fallbackSession.defaultView
    : sanitizeView(existingData.defaultView, fallbackSession.defaultView);
  const resolved3D = options.applyChoicesToExisting
    ? fallbackSession.enable3DButtons
    : typeof existingData.enable3DButtons === 'boolean'
      ? existingData.enable3DButtons
      : fallbackSession.enable3DButtons;

  const needsProfileRefresh =
    existingData.displayName !== displayName ||
    existingData.email !== email ||
    existingData.photoURL !== photoURL ||
    existingData.role !== resolvedRole ||
    existingData.defaultView !== resolvedView ||
    existingData.enable3DButtons !== resolved3D;

  if (needsProfileRefresh) {
    try {
      await updateDoc(userRef, {
        displayName,
        email,
        photoURL,
        role: resolvedRole,
        defaultView: resolvedView,
        enable3DButtons: resolved3D,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  return {
    uid: user.uid,
    name: displayName,
    email,
    photoURL,
    role: resolvedRole,
    defaultView: resolvedView,
    enable3DButtons: resolved3D,
  };
}

export async function persistUserPreferences(
  uid: string,
  patch: Partial<Pick<UserSession, 'role' | 'defaultView' | 'enable3DButtons'>>
): Promise<void> {
  if (!ID_PATTERN.test(uid) || uid.length > 128) return;

  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.role !== undefined) {
    cleanPatch.role = sanitizeRole(patch.role);
  }
  if (patch.defaultView !== undefined) {
    cleanPatch.defaultView = sanitizeView(patch.defaultView);
  }
  if (patch.enable3DButtons !== undefined) {
    cleanPatch.enable3DButtons = Boolean(patch.enable3DButtons);
  }

  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}
