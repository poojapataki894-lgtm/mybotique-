/**
 * Security Rules Specification & Verification Matrix for BoutiqueEase
 * Covers the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
  payloadSummary: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Admin Registration',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Public user registration rejects role == "admin" unless bootstrapped verified admin.',
    payloadSummary: { uid: 'cust_1', email: 'cust@example.com', role: 'admin' },
  },
  {
    id: 2,
    name: 'Role Escalation Update',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Customers cannot modify role via affectedKeys().hasOnly(["displayName","phone","address","customerId","updatedAt"]).',
    payloadSummary: { role: 'admin' },
  },
  {
    id: 3,
    name: 'Spoofed Unverified Admin Email',
    collection: 'customers',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'isAdmin() requires request.auth.token.email_verified == true.',
    payloadSummary: { authEmail: 'poojapataki894@gmail.com', emailVerified: false },
  },
  {
    id: 4,
    name: 'Cross-Customer Order Read',
    collection: 'orders',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'isRecordOwner() blocks reads unless customerUid == auth.uid or verified email matches.',
    payloadSummary: { docCustomerUid: 'cust_B', requesterUid: 'cust_A' },
  },
  {
    id: 5,
    name: 'Blanket Collection Query Scrape',
    collection: 'orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list requires isAdmin() or isRecordOwner(existing()), blocking unscoped queries.',
    payloadSummary: { query: 'collection(db, "orders") without owner filter' },
  },
  {
    id: 6,
    name: 'Customer Modifying Official Measurements',
    collection: 'measurements',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only isAdmin() can write official measurement documents.',
    payloadSummary: { bust: 99 },
  },
  {
    id: 7,
    name: 'Customer Modifying Order Price or Status',
    collection: 'orders',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only isAdmin() can create/update/delete orders.',
    payloadSummary: { totalAmount: 0, status: 'Delivered' },
  },
  {
    id: 8,
    name: 'Customer Fabric Inventory Tampering',
    collection: 'fabrics',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Fabrics collection is strictly admin-only.',
    payloadSummary: { fabricId: 'fab_hack', availableQuantity: 9999 },
  },
  {
    id: 9,
    name: 'Ghost Shadow Field Injection',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidUser() enforces keys().hasOnly([...]) rejecting unknown fields.',
    payloadSummary: { uid: 'cust_1', role: 'customer', isSuperAdmin: true },
  },
  {
    id: 10,
    name: 'ID Poisoning',
    collection: 'customers',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId() rejects IDs longer than 128 chars or outside ^[a-zA-Z0-9_\\-]+$.',
    payloadSummary: { customerId: 'bad$id!'.repeat(30) },
  },
  {
    id: 11,
    name: 'Temporal Forgery',
    collection: 'orders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Rules enforce incoming().createdAt == request.time.',
    payloadSummary: { createdAt: '1999-01-01T00:00:00Z' },
  },
  {
    id: 12,
    name: 'Orphaned Payment Creation',
    collection: 'payments',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Payment creation verifies parent invoiceId and orderId exist via exists().',
    payloadSummary: { invoiceId: 'missing_inv', orderId: 'missing_ord' },
  },
];
