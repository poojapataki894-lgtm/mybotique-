import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  FIELD_LIMITS,
  type Customer,
  type Fabric,
  type InventoryTransaction,
  type Invoice,
  type Measurement,
  type Order,
  type OrderStatus,
  type Payment,
  type PaymentStatus,
  type ProductionStage,
  type ProductionUpdate,
  type UserProfile,
} from '../types/boutique';

function clampStr(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function clampNum(val: number | undefined | null, min = 0, max = 10000000): number {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `BE-${y}${m}-${suffix}`;
}

export function generateInvoiceNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const suffix = String(Math.floor(10000 + Math.random() * 90000));
  return `INV-${y}-${suffix}`;
}

export function computePaymentStatus(total: number, paid: number): PaymentStatus {
  if (total <= 0 || paid >= total) return 'Paid';
  if (paid > 0) return 'Partially Paid';
  return 'Unpaid';
}

// ---------------------------------------------------------------------------
// Users & Customers Profile Sync
// ---------------------------------------------------------------------------
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(profile: Omit<UserProfile, 'createdAt' | 'updatedAt'>): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    await setDoc(doc(db, 'users', profile.uid), {
      uid: profile.uid,
      email: clampStr(profile.email.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
      displayName: clampStr(profile.displayName, FIELD_LIMITS.NAME_MAX) || 'Boutique Guest',
      role: profile.role,
      customerId: clampStr(profile.customerId, FIELD_LIMITS.ID_MAX),
      phone: clampStr(profile.phone, FIELD_LIMITS.PHONE_MAX),
      address: clampStr(profile.address, FIELD_LIMITS.ADDRESS_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName?: string; phone?: string; address?: string; customerId?: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) payload.displayName = clampStr(updates.displayName, FIELD_LIMITS.NAME_MAX) || 'Boutique Guest';
    if (updates.phone !== undefined) payload.phone = clampStr(updates.phone, FIELD_LIMITS.PHONE_MAX);
    if (updates.address !== undefined) payload.address = clampStr(updates.address, FIELD_LIMITS.ADDRESS_MAX);
    if (updates.customerId !== undefined) payload.customerId = clampStr(updates.customerId, FIELD_LIMITS.ID_MAX);
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertSelfCustomerProfile(params: {
  uid: string;
  name: string;
  email: string;
  phone: string;
  address: string;
}): Promise<void> {
  const path = `customers/${params.uid}`;
  try {
    const ref = doc(db, 'customers', params.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        customerId: params.uid,
        customerUid: params.uid,
        name: clampStr(params.name, FIELD_LIMITS.NAME_MAX) || 'Boutique Client',
        email: clampStr(params.email.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
        phone: clampStr(params.phone, FIELD_LIMITS.PHONE_MAX) || 'Not provided',
        address: clampStr(params.address, FIELD_LIMITS.ADDRESS_MAX),
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: clampStr(params.name, FIELD_LIMITS.NAME_MAX) || 'Boutique Client',
        email: clampStr(params.email.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
        phone: clampStr(params.phone, FIELD_LIMITS.PHONE_MAX) || 'Not provided',
        address: clampStr(params.address, FIELD_LIMITS.ADDRESS_MAX),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Customers (Admin + Customer Self)
// ---------------------------------------------------------------------------
export async function listCustomersAdmin(): Promise<Customer[]> {
  const path = 'customers';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Customer);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listCustomersForClient(uid: string, email: string, emailVerified: boolean): Promise<Customer[]> {
  const path = 'customers';
  try {
    const results = new Map<string, Customer>();
    const qUid = query(collection(db, path), where('customerUid', '==', uid), limit(20));
    const snapUid = await getDocs(qUid);
    snapUid.docs.forEach((d) => results.set(d.id, d.data() as Customer));

    if (emailVerified && email) {
      const qEmail = query(collection(db, path), where('email', '==', email.toLowerCase()), limit(20));
      const snapEmail = await getDocs(qEmail);
      snapEmail.docs.forEach((d) => results.set(d.id, d.data() as Customer));
    }
    return Array.from(results.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomer(
  customer: Omit<Customer, 'customerId' | 'createdAt' | 'updatedAt'> & { customerId?: string }
): Promise<string> {
  const isEdit = Boolean(customer.customerId);
  const id = customer.customerId || generateId('cust');
  const path = `customers/${id}`;
  try {
    if (isEdit) {
      await updateDoc(doc(db, 'customers', id), {
        customerUid: clampStr(customer.customerUid, FIELD_LIMITS.ID_MAX),
        name: clampStr(customer.name, FIELD_LIMITS.NAME_MAX),
        email: clampStr(customer.email.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
        phone: clampStr(customer.phone, FIELD_LIMITS.PHONE_MAX),
        address: clampStr(customer.address, FIELD_LIMITS.ADDRESS_MAX),
        notes: clampStr(customer.notes, FIELD_LIMITS.NOTES_MAX),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'customers', id), {
        customerId: id,
        customerUid: clampStr(customer.customerUid, FIELD_LIMITS.ID_MAX),
        name: clampStr(customer.name, FIELD_LIMITS.NAME_MAX),
        email: clampStr(customer.email.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
        phone: clampStr(customer.phone, FIELD_LIMITS.PHONE_MAX),
        address: clampStr(customer.address, FIELD_LIMITS.ADDRESS_MAX),
        notes: clampStr(customer.notes, FIELD_LIMITS.NOTES_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCustomer(customerId: string): Promise<void> {
  const path = `customers/${customerId}`;
  try {
    await deleteDoc(doc(db, 'customers', customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Scoped Owner Query Helper
// ---------------------------------------------------------------------------
async function queryOwnerCollection<T>(
  collectionName: string,
  uid: string,
  email: string,
  emailVerified: boolean,
  getId: (item: T) => string
): Promise<T[]> {
  try {
    const map = new Map<string, T>();
    const qUid = query(collection(db, collectionName), where('customerUid', '==', uid), limit(100));
    const snapUid = await getDocs(qUid);
    snapUid.docs.forEach((d) => {
      const item = d.data() as T;
      map.set(getId(item), item);
    });

    if (emailVerified && email) {
      const qEmail = query(
        collection(db, collectionName),
        where('customerEmail', '==', email.toLowerCase()),
        limit(100)
      );
      const snapEmail = await getDocs(qEmail);
      snapEmail.docs.forEach((d) => {
        const item = d.data() as T;
        map.set(getId(item), item);
      });
    }
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export async function listOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listOrdersForClient(uid: string, email: string, emailVerified: boolean): Promise<Order[]> {
  return queryOwnerCollection<Order>('orders', uid, email, emailVerified, (o) => o.orderId);
}

export async function saveOrder(
  orderInput: Omit<Order, 'orderId' | 'orderNumber' | 'remainingBalance' | 'createdAt' | 'updatedAt'> & {
    orderId?: string;
    orderNumber?: string;
  },
  options?: { createInitialInvoice?: boolean; createInitialProduction?: boolean; recordedBy?: string }
): Promise<string> {
  const isEdit = Boolean(orderInput.orderId);
  const id = orderInput.orderId || generateId('ord');
  const orderNumber = orderInput.orderNumber || generateOrderNumber();
  const totalAmount = clampNum(orderInput.totalAmount, 0, 10000000);
  const amountPaid = clampNum(orderInput.amountPaid, 0, totalAmount);
  const remainingBalance = Math.max(0, Number((totalAmount - amountPaid).toFixed(2)));
  const path = `orders/${id}`;

  try {
    const payload = {
      orderId: id,
      orderNumber: clampStr(orderNumber, FIELD_LIMITS.SHORT_MAX),
      customerId: clampStr(orderInput.customerId, FIELD_LIMITS.ID_MAX),
      customerUid: clampStr(orderInput.customerUid, FIELD_LIMITS.ID_MAX),
      customerEmail: clampStr(orderInput.customerEmail.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
      customerName: clampStr(orderInput.customerName, FIELD_LIMITS.NAME_MAX),
      customerContact: clampStr(orderInput.customerContact, 80),
      garmentCategory: orderInput.garmentCategory,
      description: clampStr(orderInput.description, FIELD_LIMITS.DESCRIPTION_MAX),
      fabricId: clampStr(orderInput.fabricId, FIELD_LIMITS.ID_MAX),
      fabricName: clampStr(orderInput.fabricName, FIELD_LIMITS.NAME_MAX),
      quantity: clampNum(orderInput.quantity, 1, 1000),
      orderDate: clampStr(orderInput.orderDate, 32),
      trialDate: clampStr(orderInput.trialDate, 32),
      deliveryDate: clampStr(orderInput.deliveryDate, 32),
      totalAmount,
      amountPaid,
      remainingBalance,
      status: orderInput.status,
      assignedTailor: clampStr(orderInput.assignedTailor, FIELD_LIMITS.NAME_MAX),
      notes: clampStr(orderInput.notes, FIELD_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    };

    if (isEdit) {
      await updateDoc(doc(db, 'orders', id), payload);
      return id;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', id), {
      ...payload,
      createdAt: serverTimestamp(),
    });

    if (options?.createInitialProduction) {
      const prodId = generateId('prod');
      const stageMap: Record<OrderStatus, ProductionStage> = {
        'Order Received': 'Design confirmation',
        'Fabric Selected': 'Fabric selection',
        Cutting: 'Cutting',
        Stitching: 'Stitching',
        Trial: 'Trial',
        Alteration: 'Alteration',
        'Ready for Delivery': 'Final quality check',
        Delivered: 'Delivery',
      };
      batch.set(doc(db, 'productionUpdates', prodId), {
        productionId: prodId,
        orderId: id,
        orderNumber: payload.orderNumber,
        customerId: payload.customerId,
        customerUid: payload.customerUid,
        customerEmail: payload.customerEmail,
        customerName: payload.customerName,
        stage: stageMap[orderInput.status] || 'Design confirmation',
        assignedTailor: payload.assignedTailor || 'Unassigned',
        startDate: payload.orderDate,
        expectedCompletionDate: payload.deliveryDate,
        notes: 'Initial order production schedule created.',
        updatedBy: clampStr(options.recordedBy || 'Admin', FIELD_LIMITS.NAME_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (options?.createInitialInvoice) {
      const invId = generateId('inv');
      const invNum = generateInvoiceNumber();
      batch.set(doc(db, 'invoices', invId), {
        invoiceId: invId,
        invoiceNumber: invNum,
        orderId: id,
        orderNumber: payload.orderNumber,
        customerId: payload.customerId,
        customerUid: payload.customerUid,
        customerEmail: payload.customerEmail,
        customerName: payload.customerName,
        customerContact: payload.customerContact,
        garmentCategory: payload.garmentCategory,
        totalAmount,
        amountPaid,
        remainingBalance,
        paymentStatus: computePaymentStatus(totalAmount, amountPaid),
        dueDate: payload.deliveryDate,
        notes: payload.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (amountPaid > 0) {
        const payId = generateId('pay');
        batch.set(doc(db, 'payments', payId), {
          paymentId: payId,
          invoiceId: invId,
          invoiceNumber: invNum,
          orderId: id,
          orderNumber: payload.orderNumber,
          customerId: payload.customerId,
          customerUid: payload.customerUid,
          customerEmail: payload.customerEmail,
          customerName: payload.customerName,
          amount: amountPaid,
          method: 'Cash',
          reference: 'Advance on order booking',
          paymentDate: payload.orderDate,
          notes: 'Advance payment captured at order intake.',
          recordedBy: clampStr(options.recordedBy || 'Admin', FIELD_LIMITS.NAME_MAX),
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Measurements
// ---------------------------------------------------------------------------
export async function listMeasurementsAdmin(): Promise<Measurement[]> {
  const path = 'measurements';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Measurement);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listMeasurementsForClient(uid: string, email: string, emailVerified: boolean): Promise<Measurement[]> {
  return queryOwnerCollection<Measurement>('measurements', uid, email, emailVerified, (m) => m.measurementId);
}

export async function saveMeasurement(
  input: Omit<Measurement, 'measurementId' | 'unit' | 'createdAt' | 'updatedAt'> & { measurementId?: string }
): Promise<string> {
  const isEdit = Boolean(input.measurementId);
  const id = input.measurementId || generateId('meas');
  const path = `measurements/${id}`;
  try {
    const payload = {
      measurementId: id,
      customerId: clampStr(input.customerId, FIELD_LIMITS.ID_MAX),
      customerUid: clampStr(input.customerUid, FIELD_LIMITS.ID_MAX),
      customerEmail: clampStr(input.customerEmail.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
      customerName: clampStr(input.customerName, FIELD_LIMITS.NAME_MAX),
      label: clampStr(input.label, 100),
      unit: 'cm' as const,
      shoulder: clampNum(input.shoulder, 0, 300),
      bust: clampNum(input.bust, 0, 300),
      waist: clampNum(input.waist, 0, 300),
      hip: clampNum(input.hip, 0, 300),
      sleeveLength: clampNum(input.sleeveLength, 0, 300),
      armhole: clampNum(input.armhole, 0, 300),
      neck: clampNum(input.neck, 0, 300),
      shirtLength: clampNum(input.shirtLength, 0, 300),
      trouserLength: clampNum(input.trouserLength, 0, 300),
      inseam: clampNum(input.inseam, 0, 300),
      thigh: clampNum(input.thigh, 0, 300),
      knee: clampNum(input.knee, 0, 300),
      ankle: clampNum(input.ankle, 0, 300),
      notes: clampStr(input.notes, 800),
      recordedBy: clampStr(input.recordedBy, FIELD_LIMITS.NAME_MAX),
      updatedAt: serverTimestamp(),
    };
    if (isEdit) {
      await updateDoc(doc(db, 'measurements', id), payload);
    } else {
      await setDoc(doc(db, 'measurements', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteMeasurement(measurementId: string): Promise<void> {
  const path = `measurements/${measurementId}`;
  try {
    await deleteDoc(doc(db, 'measurements', measurementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Fabrics & Inventory Transactions
// ---------------------------------------------------------------------------
export async function listFabricsAdmin(): Promise<Fabric[]> {
  const path = 'fabrics';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Fabric);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listInventoryTransactionsAdmin(): Promise<InventoryTransaction[]> {
  const path = 'inventoryTransactions';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InventoryTransaction);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveFabric(
  input: Omit<Fabric, 'fabricId' | 'createdAt' | 'updatedAt'> & { fabricId?: string }
): Promise<string> {
  const isEdit = Boolean(input.fabricId);
  const id = input.fabricId || generateId('fab');
  const path = `fabrics/${id}`;
  try {
    const payload = {
      fabricId: id,
      fabricCode: clampStr(input.fabricCode, FIELD_LIMITS.SHORT_MAX),
      name: clampStr(input.name, FIELD_LIMITS.NAME_MAX),
      category: input.category,
      color: clampStr(input.color, 60),
      materialType: clampStr(input.materialType, 80),
      availableQuantity: clampNum(input.availableQuantity, 0, 1000000),
      unit: clampStr(input.unit, 24) || 'meters',
      purchasePrice: clampNum(input.purchasePrice, 0, 10000000),
      supplierName: clampStr(input.supplierName, FIELD_LIMITS.NAME_MAX),
      minStockLevel: clampNum(input.minStockLevel, 0, 100000),
      imageUrl: clampStr(input.imageUrl, 500),
      updatedAt: serverTimestamp(),
    };
    if (isEdit) {
      await updateDoc(doc(db, 'fabrics', id), payload);
    } else {
      await setDoc(doc(db, 'fabrics', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function adjustFabricStock(params: {
  fabric: Fabric;
  type: 'restock' | 'usage' | 'adjustment';
  quantityChange: number;
  orderId?: string;
  notes: string;
  recordedBy: string;
}): Promise<void> {
  const { fabric, type, quantityChange, orderId, notes, recordedBy } = params;
  const previousStock = fabric.availableQuantity;
  const delta = type === 'usage' ? -Math.abs(quantityChange) : quantityChange;
  const newStock = Math.max(0, Number((previousStock + delta).toFixed(2)));
  const txId = generateId('invtx');

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'fabrics', fabric.fabricId), {
      availableQuantity: newStock,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'inventoryTransactions', txId), {
      transactionId: txId,
      fabricId: fabric.fabricId,
      fabricName: clampStr(fabric.name, FIELD_LIMITS.NAME_MAX),
      orderId: clampStr(orderId, FIELD_LIMITS.ID_MAX),
      type,
      quantityDelta: Number(delta.toFixed(2)),
      previousStock,
      newStock,
      notes: clampStr(notes, 400),
      recordedBy: clampStr(recordedBy, FIELD_LIMITS.NAME_MAX),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `fabrics/${fabric.fabricId}`);
  }
}

export async function deleteFabric(fabricId: string): Promise<void> {
  const path = `fabrics/${fabricId}`;
  try {
    await deleteDoc(doc(db, 'fabrics', fabricId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Production Tracking
// ---------------------------------------------------------------------------
export async function listProductionUpdatesAdmin(): Promise<ProductionUpdate[]> {
  const path = 'productionUpdates';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProductionUpdate);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listProductionForClient(
  uid: string,
  email: string,
  emailVerified: boolean
): Promise<ProductionUpdate[]> {
  return queryOwnerCollection<ProductionUpdate>('productionUpdates', uid, email, emailVerified, (p) => p.productionId);
}

export async function saveProductionUpdate(
  input: Omit<ProductionUpdate, 'productionId' | 'createdAt' | 'updatedAt'> & { productionId?: string }
): Promise<string> {
  const isEdit = Boolean(input.productionId);
  const id = input.productionId || generateId('prod');
  const path = `productionUpdates/${id}`;
  try {
    const payload = {
      productionId: id,
      orderId: clampStr(input.orderId, FIELD_LIMITS.ID_MAX),
      orderNumber: clampStr(input.orderNumber, FIELD_LIMITS.SHORT_MAX),
      customerId: clampStr(input.customerId, FIELD_LIMITS.ID_MAX),
      customerUid: clampStr(input.customerUid, FIELD_LIMITS.ID_MAX),
      customerEmail: clampStr(input.customerEmail.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
      customerName: clampStr(input.customerName, FIELD_LIMITS.NAME_MAX),
      stage: input.stage,
      assignedTailor: clampStr(input.assignedTailor, FIELD_LIMITS.NAME_MAX),
      startDate: clampStr(input.startDate, 32),
      expectedCompletionDate: clampStr(input.expectedCompletionDate, 32),
      notes: clampStr(input.notes, 800),
      updatedBy: clampStr(input.updatedBy, FIELD_LIMITS.NAME_MAX),
      updatedAt: serverTimestamp(),
    };
    if (isEdit) {
      await updateDoc(doc(db, 'productionUpdates', id), payload);
    } else {
      await setDoc(doc(db, 'productionUpdates', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProductionUpdate(productionId: string): Promise<void> {
  const path = `productionUpdates/${productionId}`;
  try {
    await deleteDoc(doc(db, 'productionUpdates', productionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Invoices & Payments
// ---------------------------------------------------------------------------
export async function listInvoicesAdmin(): Promise<Invoice[]> {
  const path = 'invoices';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Invoice);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listInvoicesForClient(uid: string, email: string, emailVerified: boolean): Promise<Invoice[]> {
  return queryOwnerCollection<Invoice>('invoices', uid, email, emailVerified, (i) => i.invoiceId);
}

export async function listPaymentsAdmin(): Promise<Payment[]> {
  const path = 'payments';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Payment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listPaymentsForClient(uid: string, email: string, emailVerified: boolean): Promise<Payment[]> {
  return queryOwnerCollection<Payment>('payments', uid, email, emailVerified, (p) => p.paymentId);
}

export async function saveInvoice(
  input: Omit<Invoice, 'invoiceId' | 'invoiceNumber' | 'remainingBalance' | 'paymentStatus' | 'createdAt' | 'updatedAt'> & {
    invoiceId?: string;
    invoiceNumber?: string;
    paymentStatus?: PaymentStatus;
  }
): Promise<string> {
  const isEdit = Boolean(input.invoiceId);
  const id = input.invoiceId || generateId('inv');
  const invoiceNumber = input.invoiceNumber || generateInvoiceNumber();
  const totalAmount = clampNum(input.totalAmount, 0, 10000000);
  const amountPaid = clampNum(input.amountPaid, 0, totalAmount);
  const remainingBalance = Math.max(0, Number((totalAmount - amountPaid).toFixed(2)));
  const paymentStatus = input.paymentStatus || computePaymentStatus(totalAmount, amountPaid);
  const path = `invoices/${id}`;

  try {
    const payload = {
      invoiceId: id,
      invoiceNumber: clampStr(invoiceNumber, FIELD_LIMITS.SHORT_MAX),
      orderId: clampStr(input.orderId, FIELD_LIMITS.ID_MAX),
      orderNumber: clampStr(input.orderNumber, FIELD_LIMITS.SHORT_MAX),
      customerId: clampStr(input.customerId, FIELD_LIMITS.ID_MAX),
      customerUid: clampStr(input.customerUid, FIELD_LIMITS.ID_MAX),
      customerEmail: clampStr(input.customerEmail.toLowerCase(), FIELD_LIMITS.EMAIL_MAX),
      customerName: clampStr(input.customerName, FIELD_LIMITS.NAME_MAX),
      customerContact: clampStr(input.customerContact, 80),
      garmentCategory: clampStr(input.garmentCategory, 60),
      totalAmount,
      amountPaid,
      remainingBalance,
      paymentStatus,
      dueDate: clampStr(input.dueDate, 32),
      notes: clampStr(input.notes, 600),
      updatedAt: serverTimestamp(),
    };
    if (isEdit) {
      await updateDoc(doc(db, 'invoices', id), payload);
    } else {
      await setDoc(doc(db, 'invoices', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function recordManualPayment(params: {
  invoice: Invoice;
  amount: number;
  method: Payment['method'];
  reference: string;
  paymentDate: string;
  notes: string;
  recordedBy: string;
}): Promise<void> {
  const { invoice, amount, method, reference, paymentDate, notes, recordedBy } = params;
  const cleanAmount = clampNum(amount, 0.01, 10000000);
  const newPaid = Math.min(invoice.totalAmount, Number((invoice.amountPaid + cleanAmount).toFixed(2)));
  const newRemaining = Math.max(0, Number((invoice.totalAmount - newPaid).toFixed(2)));
  const newStatus = computePaymentStatus(invoice.totalAmount, newPaid);
  const payId = generateId('pay');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'payments', payId), {
      paymentId: payId,
      invoiceId: invoice.invoiceId,
      invoiceNumber: invoice.invoiceNumber,
      orderId: invoice.orderId,
      orderNumber: invoice.orderNumber,
      customerId: invoice.customerId,
      customerUid: invoice.customerUid,
      customerEmail: invoice.customerEmail,
      customerName: invoice.customerName,
      amount: cleanAmount,
      method,
      reference: clampStr(reference, 120),
      paymentDate: clampStr(paymentDate, 32),
      notes: clampStr(notes, 400),
      recordedBy: clampStr(recordedBy, FIELD_LIMITS.NAME_MAX),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'invoices', invoice.invoiceId), {
      amountPaid: newPaid,
      remainingBalance: newRemaining,
      paymentStatus: newStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orders', invoice.orderId), {
      amountPaid: newPaid,
      remainingBalance: newRemaining,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `payments/${payId}`);
  }
}

export async function deleteInvoice(invoiceId: string): Promise<void> {
  const path = `invoices/${invoiceId}`;
  try {
    await deleteDoc(doc(db, 'invoices', invoiceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Explicit Demo Data Seeder (Admin-triggered only, idempotent)
// ---------------------------------------------------------------------------
export async function seedDemoBoutiqueData(adminEmail: string): Promise<void> {
  const today = new Date();
  const fmt = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  };

  try {
    const batch = writeBatch(db);

    const demoCustomers = [
      {
        customerId: 'demo_cust_ananya',
        customerUid: '',
        name: 'Ananya Sharma',
        email: 'ananya.sharma@example.com',
        phone: '+91 98201 44510',
        address: '14 Bandra West, Mumbai',
        notes: 'Prefers breathable silk linings and concealed side zippers.',
      },
      {
        customerId: 'demo_cust_meera',
        customerUid: '',
        name: 'Meera Kulkarni',
        email: 'meera.k@example.com',
        phone: '+91 98192 77320',
        address: '8 Koregaon Park, Pune',
        notes: 'Bridal trousseau client; trial appointments preferred after 4 PM.',
      },
      {
        customerId: 'demo_cust_riya',
        customerUid: '',
        name: 'Riya Deshmukh',
        email: 'riya.deshmukh@example.com',
        phone: '+91 97654 12890',
        address: '22 Indiranagar, Bengaluru',
        notes: 'Likes tailored linen silhouettes with French seams.',
      },
    ];

    for (const c of demoCustomers) {
      batch.set(doc(db, 'customers', c.customerId), {
        ...c,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const demoFabrics = [
      {
        fabricId: 'demo_fab_silk',
        fabricCode: 'FAB-SLK-01',
        name: 'Blush Mulberry Silk',
        category: 'Silk',
        color: 'Soft Blush Pink',
        materialType: '100% Pure Mulberry Silk',
        availableQuantity: 42,
        unit: 'meters',
        purchasePrice: 1450,
        supplierName: 'Varanasi Loom Collective',
        minStockLevel: 15,
        imageUrl: '',
      },
      {
        fabricId: 'demo_fab_linen',
        fabricCode: 'FAB-LIN-02',
        name: 'Cream Belgian Linen',
        category: 'Linen',
        color: 'Cream White',
        materialType: 'Organic Flax Linen',
        availableQuantity: 8,
        unit: 'meters',
        purchasePrice: 890,
        supplierName: 'Aura Textiles Guild',
        minStockLevel: 12,
        imageUrl: '',
      },
      {
        fabricId: 'demo_fab_georgette',
        fabricCode: 'FAB-GEO-03',
        name: 'Champagne Rose Georgette',
        category: 'Georgette',
        color: 'Muted Rose Gold',
        materialType: 'Silk Blend Georgette',
        availableQuantity: 5,
        unit: 'meters',
        purchasePrice: 760,
        supplierName: 'Surat Heritage Weaves',
        minStockLevel: 10,
        imageUrl: '',
      },
    ];

    for (const f of demoFabrics) {
      batch.set(doc(db, 'fabrics', f.fabricId), {
        ...f,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const demoOrders = [
      {
        orderId: 'demo_ord_101',
        orderNumber: 'BE-DEMO-101',
        customerId: 'demo_cust_ananya',
        customerUid: '',
        customerEmail: 'ananya.sharma@example.com',
        customerName: 'Ananya Sharma',
        customerContact: '+91 98201 44510',
        garmentCategory: 'Dresses',
        description: 'Floor-length draped blush silk reception gown with pleated bodice.',
        fabricId: 'demo_fab_silk',
        fabricName: 'Blush Mulberry Silk',
        quantity: 1,
        orderDate: fmt(-12),
        trialDate: fmt(2),
        deliveryDate: fmt(6),
        totalAmount: 18500,
        amountPaid: 10000,
        remainingBalance: 8500,
        status: 'Stitching',
        assignedTailor: 'Kavita Rao',
        notes: 'Include extra 2 cm seam allowance at waist.',
      },
      {
        orderId: 'demo_ord_102',
        orderNumber: 'BE-DEMO-102',
        customerId: 'demo_cust_meera',
        customerUid: '',
        customerEmail: 'meera.k@example.com',
        customerName: 'Meera Kulkarni',
        customerContact: '+91 98192 77320',
        garmentCategory: 'Blouses',
        description: 'Hand-finished bridal silk saree blouse with keyhole back.',
        fabricId: 'demo_fab_georgette',
        fabricName: 'Champagne Rose Georgette',
        quantity: 2,
        orderDate: fmt(-18),
        trialDate: fmt(-2),
        deliveryDate: fmt(3),
        totalAmount: 9200,
        amountPaid: 9200,
        remainingBalance: 0,
        status: 'Ready for Delivery',
        assignedTailor: 'Imran Shaikh',
        notes: 'Padded cups and rose-gold hook closures.',
      },
      {
        orderId: 'demo_ord_103',
        orderNumber: 'BE-DEMO-103',
        customerId: 'demo_cust_riya',
        customerUid: '',
        customerEmail: 'riya.deshmukh@example.com',
        customerName: 'Riya Deshmukh',
        customerContact: '+91 97654 12890',
        garmentCategory: 'Suits',
        description: 'Two-piece relaxed cream linen blazer and wide-leg trouser suit.',
        fabricId: 'demo_fab_linen',
        fabricName: 'Cream Belgian Linen',
        quantity: 1,
        orderDate: fmt(-35),
        trialDate: fmt(-25),
        deliveryDate: fmt(-20),
        totalAmount: 14000,
        amountPaid: 14000,
        remainingBalance: 0,
        status: 'Delivered',
        assignedTailor: 'Kavita Rao',
        notes: 'Delivered and signed off with client.',
      },
    ];

    for (const o of demoOrders) {
      batch.set(doc(db, 'orders', o.orderId), {
        ...o,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'measurements', 'demo_meas_ananya'), {
      measurementId: 'demo_meas_ananya',
      customerId: 'demo_cust_ananya',
      customerUid: '',
      customerEmail: 'ananya.sharma@example.com',
      customerName: 'Ananya Sharma',
      label: 'Evening Gown Standard Fit',
      unit: 'cm',
      shoulder: 38,
      bust: 88,
      waist: 71,
      hip: 96,
      sleeveLength: 58,
      armhole: 41,
      neck: 35,
      shirtLength: 62,
      trouserLength: 102,
      inseam: 76,
      thigh: 54,
      knee: 39,
      ankle: 26,
      notes: 'Taken in studio with 5 cm heels.',
      recordedBy: adminEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'productionUpdates', 'demo_prod_101'), {
      productionId: 'demo_prod_101',
      orderId: 'demo_ord_101',
      orderNumber: 'BE-DEMO-101',
      customerId: 'demo_cust_ananya',
      customerUid: '',
      customerEmail: 'ananya.sharma@example.com',
      customerName: 'Ananya Sharma',
      stage: 'Stitching',
      assignedTailor: 'Kavita Rao',
      startDate: fmt(-10),
      expectedCompletionDate: fmt(5),
      notes: 'Bodice draping complete; side seams pinned for upcoming trial.',
      updatedBy: adminEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'invoices', 'demo_inv_101'), {
      invoiceId: 'demo_inv_101',
      invoiceNumber: 'INV-DEMO-101',
      orderId: 'demo_ord_101',
      orderNumber: 'BE-DEMO-101',
      customerId: 'demo_cust_ananya',
      customerUid: '',
      customerEmail: 'ananya.sharma@example.com',
      customerName: 'Ananya Sharma',
      customerContact: '+91 98201 44510',
      garmentCategory: 'Dresses',
      totalAmount: 18500,
      amountPaid: 10000,
      remainingBalance: 8500,
      paymentStatus: 'Partially Paid',
      dueDate: fmt(6),
      notes: 'Advance settled at order confirmation.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'invoices', 'demo_inv_102'), {
      invoiceId: 'demo_inv_102',
      invoiceNumber: 'INV-DEMO-102',
      orderId: 'demo_ord_102',
      orderNumber: 'BE-DEMO-102',
      customerId: 'demo_cust_meera',
      customerUid: '',
      customerEmail: 'meera.k@example.com',
      customerName: 'Meera Kulkarni',
      customerContact: '+91 98192 77320',
      garmentCategory: 'Blouses',
      totalAmount: 9200,
      amountPaid: 9200,
      remainingBalance: 0,
      paymentStatus: 'Paid',
      dueDate: fmt(3),
      notes: 'Paid in full via UPI.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'payments', 'demo_pay_101'), {
      paymentId: 'demo_pay_101',
      invoiceId: 'demo_inv_101',
      invoiceNumber: 'INV-DEMO-101',
      orderId: 'demo_ord_101',
      orderNumber: 'BE-DEMO-101',
      customerId: 'demo_cust_ananya',
      customerUid: '',
      customerEmail: 'ananya.sharma@example.com',
      customerName: 'Ananya Sharma',
      amount: 10000,
      method: 'UPI',
      reference: 'UPI-4109823412',
      paymentDate: fmt(-12),
      notes: 'Initial booking advance.',
      recordedBy: adminEmail,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'demo_seed');
  }
}

export type { QueryConstraint };
