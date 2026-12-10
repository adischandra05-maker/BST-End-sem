# AttritionLens Security Specification & Dirty Dozen Matrix

## 1. Data Invariants
- **PII & Profile Isolation (`/users/{userId}`)**: User documents contain `email`, `displayName`, and `photoURL`. Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, `update`, or `delete` their own document. Collection `list` queries on `/users` are strictly denied (`allow list: if false`).
- **Identity Binding**: `uid` must match `{userId}` and `request.auth.uid`, and `email` must match `request.auth.token.email`. Neither `uid` nor `createdAt` may ever be modified after creation.
- **Temporal Integrity**: `createdAt` (on create) and `updatedAt` (on create and update) must strictly equal `request.time`.
- **Bounded Schema & Allowlisted Enums**: No arbitrary shadow keys; string sizes are capped (`uid <= 128`, `email <= 320`, `displayName <= 120`, `photoURL <= 512`); `role` and `defaultView` must belong to fixed allowlists.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated read/write**: `request.auth == null` reading or writing `/users/uid_123`.
2. **Unverified email token**: `request.auth.token.email_verified == false` attempting `create` or `update`.
3. **Cross-user PII read**: User A (`uid_A`) attempting `get` on `/users/uid_B`.
4. **Collection scraping (`list`)**: Authenticated user querying `/users` collection.
5. **UID spoofing on create**: Writing `uid: "other_uid"` under `/users/uid_A`.
6. **Email spoofing on create/update**: Writing `email: "victim@domain.com"` when token email differs.
7. **Shadow / Ghost field injection**: Adding `isAdmin: true` or `tier: "enterprise"` alongside valid fields.
8. **Privilege/Enum injection**: Setting `role: "SuperAdmin"` or `defaultView: "admin-console"`.
9. **Client timestamp forgery**: Sending a custom past/future timestamp for `createdAt` or `updatedAt` instead of `serverTimestamp()`.
10. **Immutable field mutation**: Attempting `update` that modifies `uid` or `createdAt`.
11. **Oversized string / Denial of Wallet**: Sending a 10KB `displayName` or `photoURL`, or malformed document ID containing invalid characters (`../` or spaces).
12. **Type poisoning**: Sending `enable3DButtons: "true"` (string) or `displayName: 12345` (number) on create or update.
