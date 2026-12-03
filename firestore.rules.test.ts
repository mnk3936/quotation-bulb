// Security Rules Verification Specification for Lumina Atelier
// Documents the 12 Dirty Dozen adversarial assertions enforced by firestore.rules.

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile access',
    operation: 'get',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
    reason: 'request.auth is null',
  },
  {
    id: 2,
    name: 'Cross-tenant quote list',
    operation: 'list',
    path: '/users/userA/quotes',
    expected: 'PERMISSION_DENIED',
    reason: 'request.auth.uid !== userA',
  },
  {
    id: 3,
    name: 'Cross-tenant product create',
    operation: 'create',
    path: '/users/userA/products/prod_1',
    expected: 'PERMISSION_DENIED',
    reason: 'request.auth.uid !== userA',
  },
  {
    id: 4,
    name: 'UID spoofing in payload',
    operation: 'create',
    path: '/users/userA/quotes/q_1',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().uid !== request.auth.uid',
  },
  {
    id: 5,
    name: 'Unverified email write',
    operation: 'create',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
    reason: 'request.auth.token.email_verified !== true',
  },
  {
    id: 6,
    name: 'Ghost field injection (isAdmin)',
    operation: 'update',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
    reason: 'blocked by keys().hasOnly() and affectedKeys().hasOnly()',
  },
  {
    id: 7,
    name: 'Invalid oversized document ID',
    operation: 'create',
    path: '/users/userA/products/' + 'x'.repeat(200),
    expected: 'PERMISSION_DENIED',
    reason: 'fails isValidId(productId)',
  },
  {
    id: 8,
    name: 'Client-forged updatedAt timestamp',
    operation: 'update',
    path: '/users/userA/quotes/q_1',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().updatedAt !== request.time',
  },
  {
    id: 9,
    name: 'Immutable createdAt tampering',
    operation: 'update',
    path: '/users/userA/products/prod_1',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().createdAt !== existing().createdAt',
  },
  {
    id: 10,
    name: 'Oversized imageDataUrl poisoning',
    operation: 'create',
    path: '/users/userA/products/prod_2',
    expected: 'PERMISSION_DENIED',
    reason: 'imageDataUrl.size() > 120000',
  },
  {
    id: 11,
    name: 'Negative price or invalid GST mode',
    operation: 'create',
    path: '/users/userA/products/prod_3',
    expected: 'PERMISSION_DENIED',
    reason: 'unitPriceInr < 0 violates numeric bounds',
  },
  {
    id: 12,
    name: 'Silent mutation of Approved quote items',
    operation: 'update',
    path: '/users/userA/quotes/q_approved',
    expected: 'PERMISSION_DENIED',
    reason: 'existing().status == Approved requires explicit reopen to Draft',
  },
];
