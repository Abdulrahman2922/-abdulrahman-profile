# Security Specification — Personal Biography Website

## 1. Data Invariants
1. **Owner-Only Mutations**: Only the verified owner account (`request.auth.token.email == 'jjjsj8453@gmail.com' && request.auth.token.email_verified == true`) or an allowlisted UID in `/admins/{uid}` may create, update, or delete any document in any collection.
2. **Zero Public Access to Private Admin Config**: `/private_admin/{docId}` (holding only the salted PBKDF2-SHA256 hash of the 4-digit PIN) and `/admins/{uid}` are strictly inaccessible to unauthenticated visitors and non-admin accounts.
3. **Public Read Filtering**: List queries on `site_sections` require `resource.data.isVisible == true` for non-admin callers. List queries on `education_stages`, `sports_entries`, `achievements`, `english_levels`, `ambition_paths`, and `gallery_photos` require `resource.data.isPublic == true` for non-admin callers.
4. **No Blanket Reads on Media Assets**: `/media_assets/{assetId}` allows public `get` by exact ID only; `list` is restricted to admins.
5. **Strict Schema & Size Enforcement**: Every create/update validates required and allowed keys, ID regex (`^[a-zA-Z0-9_\-]+$`, max 128 chars), string length bounds, numeric bounds, array size caps, `updatedBy == request.auth.uid`, and `updatedAt == request.time`.
6. **No Plaintext Secrets**: Neither HTML, client bundles, nor Firestore documents store plaintext PINs. Server-side `process.env.ADMIN_PIN` (optional) is checked exclusively via `crypto.timingSafeEqual` on Express routes.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated write to `/site_config/main` modifying `ownerNameAr`.
2. Authenticated non-owner write to `/site_sections/childhood`.
3. Spoofed email write where `email == 'jjjsj8453@gmail.com'` and `email_verified == false`.
4. Shadow field injection on `/gallery_photos/p1` with extra key `isSuperAdmin: true`.
5. Poisoned oversized document ID (`'a'.repeat(300)`) on `/achievements/{id}`.
6. Spoofed `updatedBy` UID not matching `request.auth.uid` on `/sports_entries/s1`.
7. Spoofed client timestamp (`updatedAt: "2020-01-01"`) instead of `request.time`.
8. Unauthenticated `get` or `list` on `/private_admin/pin_config`.
9. Unauthenticated `list` on `/media_assets`.
10. Unauthenticated `list` on `/site_sections` without `where('isVisible', '==', true)`.
11. Oversized `dataUrl` (> 700,000 bytes) or non-image mimeType (`text/html`) on `/media_assets/m1`.
12. Invalid hex color injection (`"javascript:alert(1)"`) into `site_config.goldColor`.
13. Unauthenticated `list` on `/guest_messages` without `where('isApproved', '==', true)` exposing pending visitor messages.
14. Unauthenticated `create` on `/guest_messages/m1` attempting `isApproved: true` or `isRead: true` self-approval.
15. Admin/visitor update altering original `senderName`, `message`, or `createdAt` of a submitted guest message.
16. Oversized `message` (> 800 chars) or `senderName` (> 80 chars) submitted to `/guest_messages`.

