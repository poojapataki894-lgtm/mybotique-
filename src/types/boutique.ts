export type UserRole = 'admin' | 'customer';

export const GARMENT_CATEGORIES = [
  'Dresses',
  'Kurtis',
  'Sarees',
  'Blouses',
  'Shirts',
  'Trousers',
  'Skirts',
  'Suits',
  'Custom outfits',
] as const;
export type GarmentCategory = (typeof GARMENT_CATEGORIES)[number];

export const ORDER_STATUSES = [
  'Order Received',
  'Fabric Selected',
  'Cutting',
  'Stitching',
  'Trial',
  'Alteration',
  'Ready for Delivery',
  'Delivered',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const FABRIC_CATEGORIES = [
  'Cotton',
  'Silk',
  'Georgette',
  'Chiffon',
  'Linen',
  'Velvet',
  'Denim',
  'Polyester',
  'Other',
] as const;
export type FabricCategory = (typeof FABRIC_CATEGORIES)[number];

export const PRODUCTION_STAGES = [
  'Design confirmation',
  'Fabric selection',
  'Cutting',
  'Stitching',
  'Trial',
  'Alteration',
  'Finishing',
  'Final quality check',
  'Delivery',
] as const;
export type ProductionStage = (typeof PRODUCTION_STAGES)[number];

export const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['Paid', 'Partially Paid', 'Unpaid'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  customerId?: string;
  phone?: string;
  address?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  customerId: string;
  customerUid: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Order {
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerUid: string;
  customerEmail: string;
  customerName: string;
  customerContact: string;
  garmentCategory: GarmentCategory;
  description: string;
  fabricId: string;
  fabricName: string;
  quantity: number;
  orderDate: string;
  trialDate: string;
  deliveryDate: string;
  totalAmount: number;
  amountPaid: number;
  remainingBalance: number;
  status: OrderStatus;
  assignedTailor: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Measurement {
  measurementId: string;
  customerId: string;
  customerUid: string;
  customerEmail: string;
  customerName: string;
  label: string;
  unit: 'cm';
  shoulder: number;
  bust: number;
  waist: number;
  hip: number;
  sleeveLength: number;
  armhole: number;
  neck: number;
  shirtLength: number;
  trouserLength: number;
  inseam: number;
  thigh: number;
  knee: number;
  ankle: number;
  notes: string;
  recordedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Fabric {
  fabricId: string;
  fabricCode: string;
  name: string;
  category: FabricCategory;
  color: string;
  materialType: string;
  availableQuantity: number;
  unit: string;
  purchasePrice: number;
  supplierName: string;
  minStockLevel: number;
  imageUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryTransaction {
  transactionId: string;
  fabricId: string;
  fabricName: string;
  orderId: string;
  type: 'restock' | 'usage' | 'adjustment';
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  notes: string;
  recordedBy: string;
  createdAt?: unknown;
}

export interface ProductionUpdate {
  productionId: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerUid: string;
  customerEmail: string;
  customerName: string;
  stage: ProductionStage;
  assignedTailor: string;
  startDate: string;
  expectedCompletionDate: string;
  notes: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Invoice {
  invoiceId: string;
  invoiceNumber: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerUid: string;
  customerEmail: string;
  customerName: string;
  customerContact: string;
  garmentCategory: string;
  totalAmount: number;
  amountPaid: number;
  remainingBalance: number;
  paymentStatus: PaymentStatus;
  dueDate: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Payment {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerUid: string;
  customerEmail: string;
  customerName: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  paymentDate: string;
  notes: string;
  recordedBy: string;
  createdAt?: unknown;
}

export const FIELD_LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 120,
  EMAIL_MAX: 160,
  PHONE_MAX: 32,
  ADDRESS_MAX: 300,
  NOTES_MAX: 1000,
  DESCRIPTION_MAX: 1200,
  SHORT_MAX: 40,
} as const;
