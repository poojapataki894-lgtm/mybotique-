# BoutiqueEase Security Specification (Phase 0)

## 1. Data Invariants
1. **Role Integrity**: Only a verified administrator (`request.auth.token.email_verified == true` matching the configured `ADMIN_EMAIL` or an entry in `/admins/{uid}`) may manage business records (`customers`, `orders`, `measurements`, `fabrics`, `inventoryTransactions`, `productionUpdates`, `invoices`, `payments`).
2. **No Self-Assigned Admin**: Public customer registration under `/users/{userId}` can only create `role == "customer"`. Customers cannot modify their own `role` field.
3. **Owner-Scoped Reads**: Customers may `get` and `list` only their own `/users/{userId}`, `/customers/{customerId}`, `/orders/{orderId}`, `/measurements/{measurementId}`, `/productionUpdates/{productionId}`, `/invoices/{invoiceId}`, and `/payments/{paymentId}` documents (matched via `customerUid == request.auth.uid` or verified `customerEmail == request.auth.token.email`).
4. **Customer Write Restrictions**: Customers cannot create, update, or delete orders, measurements, fabrics, inventoryTransactions, productionUpdates, invoices, or payments. Customers may only update permitted profile fields (`displayName`, `phone`, `address`, `updatedAt`) on their own `/users/{userId}` and `/customers/{customerId}` documents.
5. **Strict Payload & Path Validation**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings enforce explicit `.size()` bounds, all numbers enforce domain ranges (`>= 0`), and `createdAt`/`updatedAt` strictly equal `request.time`.
6. **Relational Integrity**: Creating an order, measurement, production update, invoice, or payment verifies that the referenced parent `customerId` (and `orderId` / `invoiceId` / `fabricId` where applicable) exists in Firestore.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Assigned Admin Registration**: Unprivileged user attempts `setDoc(/users/cust1, { uid: "cust1", role: "admin", ... })`.
2. **Role Escalation Update**: Existing customer attempts `updateDoc(/users/cust1, { role: "admin", updatedAt: serverTimestamp() })`.
3. **Spoofed Unverified Admin Email**: User with unverified email (`email_verified: false`) matching `ADMIN_EMAIL` attempts to list `/customers` or write `/orders`.
4. **Cross-Customer Order Read**: Customer A attempts `getDoc(/orders/order_of_customer_B)`.
5. **Blanket Collection Query Scrape**: Customer A attempts `getDocs(collection(db, "orders"))` without a `where("customerUid", "==", uid)` or verified email filter.
6. **Customer Modifying Official Measurements**: Customer A attempts `updateDoc(/measurements/meas1, { bust: 99, updatedAt: serverTimestamp() })`.
7. **Customer Modifying Order Price/Status**: Customer A attempts `updateDoc(/orders/ord1, { totalAmount: 0, status: "Delivered", updatedAt: serverTimestamp() })`.
8. **Customer Fabric Inventory Tampering**: Customer A attempts `setDoc(/fabrics/fab1, { availableQuantity: 9999, ... })`.
9. **Ghost Shadow Field Injection**: Authenticated user sends `{ ..., isSuperAdmin: true }` in `/users/cust1` create/update.
10. **ID Poisoning**: Attacker writes document with 500-character or slash-containing document ID (`invalid$id!...`).
11. **Temporal Forgery**: Attacker attempts `create` with a backdated `createdAt` timestamp instead of `request.time`.
12. **Orphaned Payment Creation**: Admin or attacker attempts to create a `/payments/{id}` referencing a non-existent `invoiceId` or `orderId`.
