# Security Specification — Lumina Atelier

## 1. Data Invariants
1. **User Isolation**: Every studio profile (`/users/{userId}`), custom fixture (`/users/{userId}/products/{productId}`), and quotation (`/users/{userId}/quotes/{quoteId}`) is strictly owned by `userId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. **Parent Master Gate**: Products and quotations under `/users/{userId}/...` can only be read or written after the parent `/users/{userId}` studio profile document exists, and `uid` inside every document must equal both `{userId}` and `request.auth.uid`.
3. **Immutable Ownership & Temporal Integrity**: `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **Bounded Payloads & Image Size Guard**: String fields, numeric ranges, array lengths (`items.size() <= 25`), and compressed base64 image URLs (`<= 120000` characters) are bounded at the rule layer to prevent resource poisoning and Denial of Wallet attacks.
5. **Approved Quote Lock**: Once a quotation reaches `status == 'Approved'`, line items and pricing cannot be silently mutated unless explicitly reopened to `'Draft'`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read/write to `/users/userA`.
2. Cross-tenant `get` or `list` of `/users/userA/quotes` while signed in as `userB`.
3. Cross-tenant `create` under `/users/userA/products/p1` by `userB`.
4. Identity spoofing: `userA` creating `/users/userA/quotes/q1` with `uid: "userB"`.
5. Unverified email write (`email_verified: false`).
6. Shadow / Ghost field injection (`isAdmin: true`, `discountOverride: 999`) on create or update.
7. Oversized path ID (`productId` > 128 chars or containing invalid symbols).
8. Temporal forgery (`createdAt` or `updatedAt` set to a client-supplied past timestamp instead of `request.time`).
9. Immutable field mutation (`uid` or `createdAt` modified during an `update`).
10. Oversized `imageDataUrl` (> 120,000 chars) or `items` array (> 25 items) resource poisoning.
11. Invalid enum or negative pricing (`unitPriceInr: -500`, `status: "Paid"`, `gstMode: "CUSTOM"`).
12. Mutating line items on a locked `status: "Approved"` quote without reopening to `"Draft"`.
