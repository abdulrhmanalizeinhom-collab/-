# Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/dailyLogs/{dateKey}`, `/users/{userId}/customAdhkar/{dhikrId}`, and `/users/{userId}/pushSubscriptions/{deviceId}` belongs strictly to the verified authenticated user whose `request.auth.uid == userId` and `data.uid == request.auth.uid`. Optional full-restore sub-objects (`qadaState`, `wirdSettings`, `companionSettings`, `appPrefs`, `mushafTags`, `sunnahCompleted`, `tasbihCount`, `salawatCount`) are key-count and range-bounded.
2. **Email Verification**: All authenticated reads, writes, and owner-admin checks require `request.auth.token.email_verified == true`.
3. **Key Allowlisting & No Shadow Fields**: Every create and update explicitly validates exact allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` + full `isValid*` validation on update).
4. **Temporal & Identity Immutability**: `uid`, `deviceId`, `dateKey`, `firstDateKey`, and `createdAt` cannot be altered after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Volumetric Bounds**: Every string has strict `.size()` bounds (`token <= 512`, `text <= 2000`, `timeZone <= 80`, `cityNameAr <= 120`, `authorName <= 60`, `comment <= 400`); numeric values (`totalTasbihCount`, `khatmaDays`, `khatmaPagesRead`, `target`, `lat`, `lng`, `rating` 1..5 integer, `visitDaysCount` monotonic int) are bounded within safe ranges; map/list sizes are capped (`completedPrayers <= 10`, `adhkarCounts <= 200`, `sunnahCompleted <= 30`, `mushafTags <= 100`).
6. **Public Community Reviews PII Isolation**: `/appReviews/{userId}` stores only `uid`, display `authorName`, `rating`, `highlightCategory`, `comment`, `isPublic == true`, and server timestamps (`createdAt`, `updatedAt`). No email, phone, or private fields are permitted.
7. **Owner-Only Anonymous Visitor Analytics (`/appVisitors/{deviceId}`)**: Anonymous device heartbeats contain zero PII (`deviceId`, `firstDateKey`, `lastDateKey`, `visitDaysCount`, `hasSignedIn`, `isInstalledPwa`, `platform`, `updatedAt == request.time`). Reading/listing `appVisitors` is strictly gated by `isAdmin()` (`abdulrhmanalizeinhom@gmail.com` with `email_verified == true`), and `delete` is unconditionally denied (`false`).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated Read**: Read `/users/userA` or `/appVisitors/dev1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User Read**: Read `/users/userA/pushSubscriptions/dev1` as `userB`, or read `/appVisitors` as non-admin `userB` -> `PERMISSION_DENIED`.
3. **Unverified Email Write / Admin Spoof**: Create `/users/userA` or list `/appVisitors` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **UID Spoofing on Create**: Create `/users/userA/pushSubscriptions/dev1` with `uid: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Create `/users/userA`, `/appReviews/userA`, or `/appVisitors/dev1` with extra `isAdmin: true` or `email: "a@b.c"` -> `PERMISSION_DENIED`.
6. **Client-Spoofed Timestamp**: Create `/users/userA/pushSubscriptions/dev1`, `/appReviews/userA`, or `/appVisitors/dev1` with `updatedAt: 2020-01-01` (`!= request.time`) -> `PERMISSION_DENIED`.
7. **Invalid Enum Value**: Update `/users/userA/pushSubscriptions/dev1` with `methodId: "InvalidMethod"` or `/appVisitors/dev1` with `platform: "unknown"` -> `PERMISSION_DENIED`.
8. **Oversized Fields**: Create `pushSubscriptions/dev1` with 2000-char `token` or `/appReviews/userA` with 600-char `comment` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Create `/users/userA/pushSubscriptions/bad..id` or `/appVisitors/bad..id` -> `PERMISSION_DENIED`.
10. **Mutation of Immutable Fields**: Update `/appVisitors/dev1` changing `firstDateKey` or decrementing `visitDaysCount`, or `/appReviews/userA` changing `createdAt` or `uid` -> `PERMISSION_DENIED`.
11. **Out-of-bounds Numerics / Maps**: Create `pushSubscriptions/dev1` with `lat: 150`, `/appReviews/userA` with `rating: 6`, or `/users/userA` with `qadaState` > 10 keys -> `PERMISSION_DENIED`.
12. **Delete Visitor Analytics**: Delete `/appVisitors/dev1` even as admin -> `PERMISSION_DENIED`.
