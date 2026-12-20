import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { InputMethod, ThreatAnalysisReport, ThreatStatus } from '../types/cyber';

export interface SavedScanItem {
  id: string;
  ownerId: string;
  scanType: InputMethod;
  status: ThreatStatus;
  threatName: string;
  reason: string;
  preview: string;
  recommendedAction: string;
  createdAtIso: string;
}

export async function saveScanToUserHistory(
  uid: string,
  report: ThreatAnalysisReport
): Promise<void> {
  const path = `users/${uid}/scans`;
  try {
    await addDoc(collection(db, 'users', uid, 'scans'), {
      ownerId: uid,
      scanType: report.inputMethod,
      status: report.status,
      threatName: report.threatName.slice(0, 120),
      reason: report.detectionReason.slice(0, 500),
      preview: report.submittedPreview.slice(0, 240),
      recommendedAction: (report.primarySafetyAction || report.recommendedActions[0] || 'Stay cautious and verify through official channels.').slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadUserScanHistory(uid: string): Promise<SavedScanItem[]> {
  const path = `users/${uid}/scans`;
  try {
    const q = query(
      collection(db, 'users', uid, 'scans'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
      return {
        id: d.id,
        ownerId: String(data.ownerId || uid),
        scanType: (data.scanType as InputMethod) || 'text',
        status: (data.status as ThreatStatus) || 'INCONCLUSIVE',
        threatName: String(data.threatName || 'Unknown Check'),
        reason: String(data.reason || ''),
        preview: String(data.preview || ''),
        recommendedAction: String(data.recommendedAction || ''),
        createdAtIso: ts.toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteUserScanItem(uid: string, scanId: string): Promise<void> {
  const path = `users/${uid}/scans/${scanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'scans', scanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
