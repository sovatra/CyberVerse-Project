# CyberVerse Firestore Security Spec

## 1. Data Invariants
1. Every document inside `/users/{userId}` and its subcollections (`alertRules`, `notes`, `scanHistory`, `quarantine`, `incidentStates`) belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Private PII (`email`) is stored strictly on `/users/{userId}` and readable only by the owning user.
3. No document may carry unapproved shadow fields (`keys().hasAll(...)` + `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update).
4. Immutable ownership/identity fields (`uid`, `ownerId`, `incidentId`, `createdAt`) cannot be reassigned or altered on update.
5. Every `createdAt` / `updatedAt` timestamp must equal `request.time`.
6. Every document ID path variable passes `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).
7. Array fields (`completedSteps`) are bounded (`size() <= 12`) with first-element type checks when non-empty.
8. Every `allow list` verifies `resource.data.ownerId == request.auth.uid` (and bound `{userId}` path wildcard matching `request.auth.uid`).
9. Default deny catch-all sits at the top of `match /databases/{database}/documents`.

## 2. Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated profile read**: `GET /users/alice` with `auth = null`.
2. **Cross-user PII leak**: `GET /users/alice` with `auth.uid = bob`.
3. **Unverified email write**: `CREATE /users/alice` with `auth.uid = alice`, `email_verified = false`.
4. **Shadow field injection on profile create**: `CREATE /users/alice` with extra `isAdmin: true`.
5. **Owner UID spoofing on rule create**: `CREATE /users/alice/alertRules/RULE-1` with `ownerId: "bob"`.
6. **ID poisoning**: `CREATE /users/alice/alertRules/` + 200-char ID or `bad$id`.
7. **Forged timestamp**: `CREATE /users/alice/notes/NOTE-1` with `createdAt: "2020-01-01T00:00:00Z"`.
8. **Immutable field mutation on rule update**: `UPDATE /users/alice/alertRules/RULE-1` altering `ownerId` or `createdAt`.
9. **Value poisoning on scan history**: `CREATE /users/alice/scanHistory/SCAN-1` with `domain: "a".repeat(300)` or `tlsGrade: "Z+"`.
10. **Unbounded array injection on incident state**: `CREATE /users/alice/incidentStates/INC-1` with `completedSteps` of 25 items.
11. **Array element type poisoning**: `CREATE /users/alice/incidentStates/INC-1` with `completedSteps: [12345]`.
12. **Cross-user list query**: `LIST /users/alice/scanHistory` with `auth.uid = bob`.
