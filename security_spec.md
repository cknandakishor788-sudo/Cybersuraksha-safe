# Cyber Suraksha — Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only Isolation (PII & Tokens)**: Every document under `/users/{userId}/private/{docId}` (masked phone label, notification preference, FCM token) is readable and writable **only** by the authenticated owner (`request.auth.uid == userId`).
2. **Owner-Only Scan History**: Every document under `/users/{userId}/scans/{scanId}` must carry `ownerId == request.auth.uid` and may only be read, listed, created, or deleted by that owner. Scan records are immutable once written.
3. **No Shadow Fields**: Both `create` and `update` operations reject unexpected keys via `hasAll` / `hasOnly` and `affectedKeys().hasOnly(...)`.
4. **No Risk Percentages**: Scan records strictly allow only `status` in `['SAFE', 'WARNING', 'DANGEROUS', 'INCONCLUSIVE']` and never store percentage scores.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation/updates.
6. **ID & Size Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars) and every string field enforces explicit `.size()` bounds.

## 2. Threat Payloads Checked ("Dirty Dozen")
1. Unauthenticated read of `/users/u1/private/profile` -> DENIED
2. Cross-user read of `/users/u2/private/profile` by `u1` -> DENIED
3. Cross-user list of `/users/u2/scans` by `u1` -> DENIED
4. Create scan with forged `ownerId: "victim"` -> DENIED
5. Create private profile with shadow field `isAdmin: true` -> DENIED
6. Update profile with shadow field `role: "superadmin"` -> DENIED
7. Create scan with invalid status `"SAFE_90%"` -> DENIED
8. Create scan with invalid scanType `"executable"` -> DENIED
9. Create private profile with 2KB `fcmToken` overflow -> DENIED
10. Create scan with client-forged `createdAt` timestamp -> DENIED
11. Mutate existing scan record (`update`) -> DENIED (immutable audit history)
12. Read/write to any undeclared collection `/secrets/key` -> DENIED (default-deny catch-all)
