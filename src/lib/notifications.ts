import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, firebaseApp, handleFirestoreError, OperationType } from './firebase';
import { InputMethod, ThreatStatus } from '../types/cyber';

export type BrowserPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface NotificationSettingsState {
  enabled: boolean;
  permission: BrowserPermissionState;
  fcmTokenRegistered: boolean;
  statusMessage?: string;
}

export function getBrowserNotificationPermission(): BrowserPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as BrowserPermissionState;
}

export function maskPhoneNumber(rawPhone: string | null | undefined, emailFallback?: string | null): string {
  if (rawPhone && rawPhone.length >= 4) {
    const clean = rawPhone.trim();
    const visible = clean.slice(-4);
    const prefix = clean.startsWith('+') ? clean.slice(0, 3) : '';
    return `${prefix} ••••••${visible}`;
  }
  if (emailFallback) {
    const [name, domain] = emailFallback.split('@');
    if (domain) {
      return `${name.slice(0, 2)}***@${domain}`;
    }
    return emailFallback;
  }
  return 'Verified User';
}

export async function loadUserNotificationSettings(uid: string): Promise<NotificationSettingsState> {
  const browserPerm = getBrowserNotificationPermission();
  const profilePath = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (!snap.exists()) {
      return {
        enabled: false,
        permission: browserPerm,
        fcmTokenRegistered: false,
      };
    }
    const data = snap.data();
    return {
      enabled: Boolean(data.notificationsEnabled) && browserPerm === 'granted',
      permission: browserPerm,
      fcmTokenRegistered: Boolean(data.fcmToken),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }
}

export async function saveUserProfileOnSignIn(params: {
  uid: string;
  maskedPhone: string;
}): Promise<void> {
  const profilePath = `users/${params.uid}/private/profile`;
  const ref = doc(db, 'users', params.uid, 'private', 'profile');
  const perm = getBrowserNotificationPermission();
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: params.uid,
        maskedPhone: params.maskedPhone.slice(0, 64),
        notificationsEnabled: false,
        notificationPermission: perm,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        maskedPhone: params.maskedPhone.slice(0, 64),
        notificationPermission: perm,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

async function tryRegisterFcmToken(): Promise<{ token?: string; note?: string }> {
  try {
    const supported = await isSupported();
    if (!supported) {
      return { note: 'Browser push messaging is active via instant notifications on this device.' };
    }
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();
    if (!vapidKey) {
      return {
        note: 'Instant browser alerts are active. Add VITE_FIREBASE_VAPID_KEY to enable background FCM push tokens.',
      };
    }
    if (!('serviceWorker' in navigator)) {
      return { note: 'Service Worker unavailable; using foreground notifications.' };
    }
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const messaging = getMessaging(firebaseApp);
    const fcmToken = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (fcmToken) {
      return { token: fcmToken };
    }
    return { note: 'Notifications granted; FCM token pending browser support.' };
  } catch {
    return { note: 'Instant scan notifications enabled on this browser.' };
  }
}

export async function enableNotificationsForUser(uid: string): Promise<NotificationSettingsState> {
  const currentPerm = getBrowserNotificationPermission();
  const profilePath = `users/${uid}/private/profile`;
  const ref = doc(db, 'users', uid, 'private', 'profile');

  if (currentPerm === 'unsupported') {
    return {
      enabled: false,
      permission: 'unsupported',
      fcmTokenRegistered: false,
      statusMessage: 'Notifications are not supported by this browser. You can still use all checks.',
    };
  }

  let permission: BrowserPermissionState = currentPerm;
  if (permission !== 'granted') {
    permission = (await Notification.requestPermission()) as BrowserPermissionState;
  }

  if (permission !== 'granted') {
    try {
      await updateDoc(ref, {
        notificationsEnabled: false,
        notificationPermission: permission,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
    return {
      enabled: false,
      permission,
      fcmTokenRegistered: false,
      statusMessage: 'Notification permission was denied. You can continue using Cyber Suraksha normally.',
    };
  }

  const fcm = await tryRegisterFcmToken();
  try {
    const patch: Record<string, unknown> = {
      notificationsEnabled: true,
      notificationPermission: 'granted',
      updatedAt: serverTimestamp(),
    };
    if (fcm.token) {
      patch.fcmToken = fcm.token.slice(0, 512);
    }
    await updateDoc(ref, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }

  return {
    enabled: true,
    permission: 'granted',
    fcmTokenRegistered: Boolean(fcm.token),
    statusMessage: fcm.note || 'Mobile push notifications enabled and linked to your account.',
  };
}

export async function disableNotificationsForUser(uid: string): Promise<NotificationSettingsState> {
  const profilePath = `users/${uid}/private/profile`;
  const ref = doc(db, 'users', uid, 'private', 'profile');
  const perm = getBrowserNotificationPermission();
  try {
    await updateDoc(ref, {
      notificationsEnabled: false,
      notificationPermission: perm,
      fcmToken: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
  return {
    enabled: false,
    permission: perm,
    fcmTokenRegistered: false,
    statusMessage: 'Scan notifications have been turned off.',
  };
}

export function buildScanNotificationCopy(params: {
  status: ThreatStatus;
  scanType: InputMethod;
  reason: string;
}): { title: string; body: string } {
  const typeLabel =
    params.scanType === 'url'
      ? 'Link Check'
      : params.scanType === 'screenshot'
      ? 'Image Check'
      : 'Message Check';
  const shortReason = params.reason.slice(0, 120);

  switch (params.status) {
    case 'SAFE':
      return {
        title: `Cyber Suraksha · ${typeLabel}`,
        body: `Cyber Suraksha: No known security threats detected. ${shortReason}`,
      };
    case 'WARNING':
      return {
        title: `Cyber Suraksha Alert · ${typeLabel}`,
        body: `Cyber Suraksha Alert: Suspicious activity detected. Be careful! ${shortReason}`,
      };
    case 'DANGEROUS':
      return {
        title: `Cyber Suraksha DANGER · ${typeLabel}`,
        body: `Cyber Suraksha DANGER: A malicious threat was detected. Do not open this link. ${shortReason}`,
      };
    default:
      return {
        title: `Cyber Suraksha · ${typeLabel}`,
        body: `Cyber Suraksha: Security check incomplete. Please try again.`,
      };
  }
}

export function dispatchScanPushNotification(params: {
  enabled: boolean;
  status: ThreatStatus;
  scanType: InputMethod;
  reason: string;
}): boolean {
  if (!params.enabled) return false;
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const { title, body } = buildScanNotificationCopy({
    status: params.status,
    scanType: params.scanType,
    reason: params.reason,
  });

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          void reg.showNotification(title, {
            body,
            tag: `cyber-suraksha-${params.scanType}-${Date.now()}`,
          });
        })
        .catch(() => {
          new Notification(title, { body });
        });
    } else {
      new Notification(title, { body });
    }
    return true;
  } catch {
    return false;
  }
}
