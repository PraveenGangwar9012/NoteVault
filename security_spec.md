# NoteVault Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are denied by default.
2. **Note Creation Integrity**: Only verified signed-in users (`email_verified == true`) can create notes, `uploader_id` must strictly equal `request.auth.uid`, initial `status` for non-Class-Reps must be `'Pending'`, and `created_at == request.time && updated_at == request.time`.
3. **Note Moderation Tiering**: Only Class Representatives (`isClassRep()`) may approve or reject notes (`status` transitions) or resolve reports. Contributors may edit their own note title/summary only while status is `'Pending'`, never escalating their own status to `'Approved'`.
4. **Bookmark Ownership & Consistency**: Users can only read, create, and delete their own bookmarks (`user_id == request.auth.uid`), and bookmark creation verifies that the target note document exists (`exists(/databases/$(database)/documents/notes/$(incoming().note_id))`).
5. **Report Integrity & Visibility**: Verified signed-in users can create reports referencing an existing note with `user_id == request.auth.uid` and initial `status == 'Open'`. Only the reporter or a Class Representative can read a report; only Class Representatives can transition a report from `'Open'` to `'Resolved'` (terminal state).
6. **PII Isolation**: User profile preferences live under `/users/{userId}/private/profile` and are readable/writable strictly by `request.auth.uid == userId`, with zero role escalation fields allowed.
7. **Path & Size Hardening**: Every single-document ID uses `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and every string enforces strict `.size()` bounds.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Note Create**: `{ ..., "isVerified": true }` -> blocked by `hasOnly(...)`.
2. **Self-Approval Escalation**: Regular student creating a note with `"status": "Approved"` -> blocked because non-Class-Reps must create with `"status": "Pending"`.
3. **Identity Spoofing on Note Create**: Authenticated user `uid_A` submits `"uploader_id": "uid_B"` -> blocked by `uploader_id == request.auth.uid`.
4. **Status Escalation on Note Update**: Uploader attempts to update `"status": "Approved"` on their own pending note -> blocked by action allowlist.
5. **Immutable Field Tampering**: Attempt to change `uploader_id` or `created_at` on update -> blocked by immutability checks.
6. **Timestamp Spoofing**: Client submits backdated `created_at` instead of `serverTimestamp()` -> blocked by `incoming().created_at == request.time`.
7. **Orphaned Bookmark Create**: Bookmarking a non-existent `note_id: "ghost_note_999"` -> blocked by `exists(...)`.
8. **Cross-User Bookmark Read/Delete**: User `uid_A` attempts to read or delete `uid_B`'s bookmark -> blocked by `existing().user_id == request.auth.uid`.
9. **Report Reopening / Terminal State Bypass**: Attempt to change a `'Resolved'` report back to `'Open'` by a non-admin -> blocked by terminal state lock.
10. **ID Poisoning**: Document ID containing spaces, slashes, or 200+ characters -> blocked by `isValidId()`.
11. **Value Poisoning on Update**: Updating `title` to a boolean or a 2,000-char string -> blocked because `isValidNote(incoming())` wraps the entire update rule.
12. **Unverified Email Admin Spoof**: Token with admin email but `email_verified: false` -> blocked by `request.auth.token.email_verified == true`.
