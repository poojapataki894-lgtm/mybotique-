export type UserRole = 'admin' | 'customer';

export type AdminTab =
  | 'dashboard'
  | 'pos'
  | 'clients'
  | 'inventory'
  | 'orders'
  | 'measurements'
  | 'fabrics'
  | 'design-studio'
  | 'suppliers'
  | 'purchases'
  | 'sales'
  | 'expenses'
  | 'finance'
  | 'analytics'
  | 'users'
  | 'roles'
  | 'notifications'
  | 'settings';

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

export const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['Paid', 'Partially Paid', 'Unpaid'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Salaries',
  'Electricity',
  'Transport',
  'Marketing',
  'Maintenance',
  'Other',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const BOUTIQUE_LOCATIONS = [
  'Mumbai Flagship — Kala Ghoda',
  'Pune Atelier — Koregaon Park',
  'Bengaluru Studio — Indiranagar',
] as const;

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
  orderType?: 'Custom Stitching' | 'Ready-Made';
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
  location?: string;
  notes: string;
  designSpecs?: {
    neckDesign?: string;
    sleeveDesign?: string;
    frontDesign?: string;
    sideDesign?: string;
    lengthSpec?: string;
    stitchingPreferences?: string;
    finishingNotes?: string;
    specialInstructions?: string;
    fabricMaterial?: string;
    fabricColor?: string;
    fabricQuantityMeters?: number;
    fabricPricePerMetre?: number;
  };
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
  chest?: number;
  shoulder: number;
  bust: number;
  waist: number;
  hip: number;
  sleeveLength: number;
  armhole: number;
  neck: number;
  wrist?: number;
  shirtLength: number;
  garmentLength?: number;
  trouserLength: number;
  inseam: number;
  thigh: number;
  knee: number;
  ankle: number;
  additionalMeasurements?: string;
  neckDesign?: string;
  sleeveDesign?: string;
  frontDesign?: string;
  sideDesign?: string;
  stitchingPreferences?: string;
  finishingNotes?: string;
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

export interface ReadyMadeProduct {
  productId: string;
  sku: string;
  name: string;
  category: GarmentCategory;
  size: string;
  color: string;
  price: number;
  stock: number;
  imageUrl: string;
  description: string;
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

export interface Supplier {
  supplierId: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  gstNumber: string;
  materialsSupplied: string;
  notes: string;
}

export interface PurchaseRecord {
  purchaseId: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  itemType: 'Fabric' | 'Ready-Made Clothing' | 'Trims & Materials';
  itemName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  purchaseDate: string;
  paymentStatus: 'Paid' | 'Pending';
  notes: string;
}

export interface SaleTransaction {
  saleId: string;
  saleNumber: string;
  source: 'POS' | 'Invoice';
  customerId: string;
  customerName: string;
  itemsSummary: string;
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  saleDate: string;
  location: string;
  notes: string;
}

export interface ExpenseRecord {
  expenseId: string;
  expenseNumber: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  vendor: string;
  notes: string;
}

export interface StaffUser {
  staffId: string;
  name: string;
  email: string;
  phone: string;
  roleName: 'Admin' | 'Manager' | 'Tailor' | 'Sales Staff';
  location: string;
  status: 'Active' | 'Inactive';
  responsibilities: string;
}

export interface RolePermission {
  roleId: string;
  roleName: 'Admin' | 'Manager' | 'Tailor' | 'Sales Staff';
  description: string;
  permissions: {
    dashboard: boolean;
    pos: boolean;
    clients: boolean;
    inventory: boolean;
    orders: boolean;
    suppliers: boolean;
    purchases: boolean;
    sales: boolean;
    expenses: boolean;
    finance: boolean;
    analytics: boolean;
    users: boolean;
    roles: boolean;
    settings: boolean;
  };
}

export interface BoutiqueSettings {
  boutiqueName: string;
  tagline: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  currencySymbol: string;
  invoicePrefix: string;
  taxRatePercent: number;
  activeLocation: string;
  invoiceFooterNote: string;
}

export interface DemoStoreState {
  customers: Customer[];
  orders: Order[];
  measurements: Measurement[];
  fabrics: Fabric[];
  products: ReadyMadeProduct[];
  inventoryTransactions: InventoryTransaction[];
  productionUpdates: ProductionUpdate[];
  invoices: Invoice[];
  payments: Payment[];
  suppliers: Supplier[];
  purchases: PurchaseRecord[];
  sales: SaleTransaction[];
  expenses: ExpenseRecord[];
  staffUsers: StaffUser[];
  roles: RolePermission[];
  settings: BoutiqueSettings;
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
