import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ToastMessage } from '../components/ToastBanner';
import { buildInitialDemoData } from '../data/demoSeedData';
import { loadDemoStore, resetDemoStore, saveDemoStore } from '../lib/demoStore';
import {
  adjustFabricStock as adjustFabricStockFs,
  completePosSaleAdmin,
  computePaymentStatus,
  deleteCustomer as deleteCustomerFs,
  deleteExpenseAdmin,
  deleteFabric as deleteFabricFs,
  deleteInvoice as deleteInvoiceFs,
  deleteMeasurement as deleteMeasurementFs,
  deleteOrder as deleteOrderFs,
  deleteProductAdmin,
  deleteProductionUpdate as deleteProductionFs,
  deletePurchaseAdmin,
  deleteStaffUserAdmin,
  deleteSupplierAdmin,
  generateId,
  generateInvoiceNumber,
  generateOrderNumber,
  getSettingsAdmin,
  listCustomersAdmin,
  listCustomersForClient,
  listExpensesAdmin,
  listFabricsAdmin,
  listInventoryTransactionsAdmin,
  listInvoicesAdmin,
  listInvoicesForClient,
  listMeasurementsAdmin,
  listMeasurementsForClient,
  listOrdersAdmin,
  listOrdersForClient,
  listPaymentsAdmin,
  listPaymentsForClient,
  listProductionForClient,
  listProductionUpdatesAdmin,
  listProductsAdmin,
  listPurchasesAdmin,
  listRolesAdmin,
  listSalesAdmin,
  listStaffUsersAdmin,
  listSuppliersAdmin,
  recordManualPayment as recordManualPaymentFs,
  saveCustomer as saveCustomerFs,
  saveExpenseAdmin,
  saveFabric as saveFabricFs,
  saveInvoice as saveInvoiceFs,
  saveMeasurement as saveMeasurementFs,
  saveOrder as saveOrderFs,
  saveProductAdmin,
  saveProductionUpdate as saveProductionFs,
  savePurchaseAdmin,
  saveRoleAdmin,
  saveSettingsAdmin,
  saveStaffUserAdmin,
  saveSupplierAdmin,
  updateOrderStatus as updateOrderStatusFs,
  updateUserProfile,
  upsertSelfCustomerProfile,
} from '../lib/firestoreService';
import type {
  BoutiqueSettings,
  Customer,
  DemoStoreState,
  ExpenseRecord,
  Fabric,
  InventoryTransaction,
  Invoice,
  Measurement,
  Order,
  OrderStatus,
  Payment,
  PaymentMethod,
  ProductionStage,
  ProductionUpdate,
  PurchaseRecord,
  ReadyMadeProduct,
  RolePermission,
  SaleTransaction,
  StaffUser,
  Supplier,
} from '../types/boutique';
import { DEMO_CREDENTIALS, useAuth } from './AuthContext';

const EMPTY_DATA: DemoStoreState = {
  customers: [],
  orders: [],
  measurements: [],
  fabrics: [],
  products: [],
  inventoryTransactions: [],
  productionUpdates: [],
  invoices: [],
  payments: [],
  suppliers: [],
  purchases: [],
  sales: [],
  expenses: [],
  staffUsers: [],
  roles: [],
  settings: buildInitialDemoData().settings,
};

interface ErpDataContextValue {
  data: DemoStoreState;
  loading: boolean;
  error: string | null;
  toast: ToastMessage | null;
  isDemoMode: boolean;
  notify: (type: 'success' | 'error', text: string) => void;
  dismissToast: () => void;
  refreshData: () => Promise<void>;
  resetDemoData: () => void;

  // Customer CRUD
  saveCustomer: (
    input: Omit<Customer, 'customerId' | 'createdAt' | 'updatedAt'> & { customerId?: string }
  ) => Promise<string>;
  deleteCustomer: (customerId: string) => Promise<void>;

  // Order CRUD
  saveOrder: (
    input: Omit<Order, 'orderId' | 'orderNumber' | 'remainingBalance' | 'createdAt' | 'updatedAt'> & {
      orderId?: string;
      orderNumber?: string;
    },
    options?: { createInitialInvoice?: boolean; createInitialProduction?: boolean; recordedBy?: string }
  ) => Promise<string>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;

  // Measurements CRUD
  saveMeasurement: (
    input: Omit<Measurement, 'measurementId' | 'unit' | 'createdAt' | 'updatedAt'> & {
      measurementId?: string;
    }
  ) => Promise<string>;
  deleteMeasurement: (measurementId: string) => Promise<void>;

  // Fabrics & Products CRUD
  saveFabric: (
    input: Omit<Fabric, 'fabricId' | 'createdAt' | 'updatedAt'> & { fabricId?: string }
  ) => Promise<string>;
  adjustFabricStock: (params: {
    fabric: Fabric;
    type: 'restock' | 'usage' | 'adjustment';
    quantityChange: number;
    orderId?: string;
    notes: string;
    recordedBy: string;
  }) => Promise<void>;
  deleteFabric: (fabricId: string) => Promise<void>;

  saveProduct: (
    input: Omit<ReadyMadeProduct, 'productId'> & { productId?: string }
  ) => Promise<string>;
  deleteProduct: (productId: string) => Promise<void>;

  // POS Sale
  completePosSale: (params: {
    sale: Omit<SaleTransaction, 'saleId' | 'saleNumber'>;
    invoice: Omit<Invoice, 'invoiceId' | 'invoiceNumber' | 'createdAt' | 'updatedAt'>;
    productUpdates: { productId: string; newStock: number }[];
    recordedBy: string;
  }) => Promise<Invoice>;

  // Production
  saveProductionUpdate: (
    input: Omit<ProductionUpdate, 'productionId' | 'createdAt' | 'updatedAt'> & {
      productionId?: string;
    }
  ) => Promise<string>;
  deleteProductionUpdate: (productionId: string) => Promise<void>;

  // Invoices & Payments
  saveInvoice: (
    input: Omit<Invoice, 'invoiceId' | 'invoiceNumber' | 'remainingBalance' | 'paymentStatus' | 'createdAt' | 'updatedAt'> & {
      invoiceId?: string;
      invoiceNumber?: string;
    }
  ) => Promise<string>;
  recordManualPayment: (params: {
    invoice: Invoice;
    amount: number;
    method: PaymentMethod;
    reference: string;
    paymentDate: string;
    notes: string;
    recordedBy: string;
  }) => Promise<void>;
  deleteInvoice: (invoiceId: string) => Promise<void>;

  // Suppliers, Purchases, Expenses
  saveSupplier: (input: Omit<Supplier, 'supplierId'> & { supplierId?: string }) => Promise<string>;
  deleteSupplier: (supplierId: string) => Promise<void>;

  savePurchase: (
    input: Omit<PurchaseRecord, 'purchaseId' | 'purchaseNumber'> & {
      purchaseId?: string;
      purchaseNumber?: string;
    }
  ) => Promise<string>;
  deletePurchase: (purchaseId: string) => Promise<void>;

  saveExpense: (
    input: Omit<ExpenseRecord, 'expenseId' | 'expenseNumber'> & {
      expenseId?: string;
      expenseNumber?: string;
    }
  ) => Promise<string>;
  deleteExpense: (expenseId: string) => Promise<void>;

  // Staff, Roles, Settings
  saveStaffUser: (input: Omit<StaffUser, 'staffId'> & { staffId?: string }) => Promise<string>;
  deleteStaffUser: (staffId: string) => Promise<void>;
  saveRole: (role: RolePermission) => Promise<void>;
  saveSettings: (settings: BoutiqueSettings) => Promise<void>;

  // Customer Self Profile Save
  saveClientProfile: (params: { displayName: string; phone: string; address: string }) => Promise<void>;
}

const ErpDataContext = createContext<ErpDataContextValue | null>(null);

export const ErpDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role, authSource, isDemoMode, refreshProfile, updateDemoProfileLocal } = useAuth();
  const [data, setData] = useState<DemoStoreState>(EMPTY_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((cur) => (cur?.text === text ? null : cur));
    }, 4500);
  }, []);

  const commitDemo = useCallback((updater: (prev: DemoStoreState) => DemoStoreState): DemoStoreState => {
    const current = loadDemoStore();
    const next = updater(current);
    saveDemoStore(next);
    setData(next);
    return next;
  }, []);

  const refreshData = useCallback(async () => {
    if (!user || !role || !authSource) {
      setData(EMPTY_DATA);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (authSource === 'demo') {
        const store = loadDemoStore();
        if (role === 'admin') {
          setData(store);
        } else {
          const demoCustId = DEMO_CREDENTIALS.customer.customerId;
          const demoEmail = DEMO_CREDENTIALS.customer.email;
          const demoUid = DEMO_CREDENTIALS.customer.uid;
          setData({
            ...EMPTY_DATA,
            settings: store.settings,
            customers: store.customers.filter(
              (c) => c.customerId === demoCustId || c.customerUid === demoUid || c.email === demoEmail
            ),
            orders: store.orders.filter(
              (o) => o.customerId === demoCustId || o.customerUid === demoUid || o.customerEmail === demoEmail
            ),
            measurements: store.measurements.filter(
              (m) => m.customerId === demoCustId || m.customerUid === demoUid || m.customerEmail === demoEmail
            ),
            productionUpdates: store.productionUpdates.filter(
              (p) => p.customerId === demoCustId || p.customerUid === demoUid || p.customerEmail === demoEmail
            ),
            invoices: store.invoices.filter(
              (i) => i.customerId === demoCustId || i.customerUid === demoUid || i.customerEmail === demoEmail
            ),
            payments: store.payments.filter(
              (p) => p.customerId === demoCustId || p.customerUid === demoUid || p.customerEmail === demoEmail
            ),
          });
        }
        return;
      }

      // Real Firebase Mode
      if (role === 'admin') {
        const defaults = buildInitialDemoData();
        const [
          customers,
          orders,
          measurements,
          fabrics,
          products,
          inventoryTransactions,
          productionUpdates,
          invoices,
          payments,
          suppliers,
          purchases,
          sales,
          expenses,
          staffUsers,
          roles,
          settings,
        ] = await Promise.all([
          listCustomersAdmin(),
          listOrdersAdmin(),
          listMeasurementsAdmin(),
          listFabricsAdmin(),
          listProductsAdmin(),
          listInventoryTransactionsAdmin(),
          listProductionUpdatesAdmin(),
          listInvoicesAdmin(),
          listPaymentsAdmin(),
          listSuppliersAdmin(),
          listPurchasesAdmin(),
          listSalesAdmin(),
          listExpensesAdmin(),
          listStaffUsersAdmin(),
          listRolesAdmin(),
          getSettingsAdmin(),
        ]);
        setData({
          customers,
          orders,
          measurements,
          fabrics,
          products,
          inventoryTransactions,
          productionUpdates,
          invoices,
          payments,
          suppliers,
          purchases,
          sales,
          expenses,
          staffUsers,
          roles: roles.length > 0 ? roles : defaults.roles,
          settings: settings || {
            ...defaults.settings,
            email: user.email || defaults.settings.email,
          },
        });
      } else {
        const email = (user.email || '').toLowerCase();
        const verified = Boolean(user.emailVerified);
        const [customers, orders, measurements, productionUpdates, invoices, payments] =
          await Promise.all([
            listCustomersForClient(user.uid, email, verified),
            listOrdersForClient(user.uid, email, verified),
            listMeasurementsForClient(user.uid, email, verified),
            listProductionForClient(user.uid, email, verified),
            listInvoicesForClient(user.uid, email, verified),
            listPaymentsForClient(user.uid, email, verified),
          ]);
        setData({
          ...EMPTY_DATA,
          customers,
          orders,
          measurements,
          productionUpdates,
          invoices,
          payments,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load boutique data.');
    } finally {
      setLoading(false);
    }
  }, [user, role, authSource]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const resetDemoData = useCallback(() => {
    if (!isDemoMode) return;
    const fresh = resetDemoStore();
    if (role === 'admin') {
      setData(fresh);
    } else {
      void refreshData();
    }
    notify('success', 'Demo dataset reset to clean initial sample records.');
  }, [isDemoMode, role, refreshData, notify]);

  // ---------------- CRUD IMPLEMENTATIONS ----------------
  const saveCustomer: ErpDataContextValue['saveCustomer'] = async (input) => {
    if (isDemoMode) {
      const id = input.customerId || generateId('cust');
      const record: Customer = {
        customerId: id,
        customerUid: input.customerUid || '',
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        notes: input.notes.trim(),
      };
      commitDemo((prev) => ({
        ...prev,
        customers: input.customerId
          ? prev.customers.map((c) => (c.customerId === id ? record : c))
          : [record, ...prev.customers],
      }));
      return id;
    }
    const id = await saveCustomerFs(input);
    await refreshData();
    return id;
  };

  const deleteCustomer = async (customerId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.customerId !== customerId),
      }));
      return;
    }
    await deleteCustomerFs(customerId);
    await refreshData();
  };

  const saveOrder: ErpDataContextValue['saveOrder'] = async (input, options) => {
    if (isDemoMode) {
      const isEdit = Boolean(input.orderId);
      const id = input.orderId || generateId('ord');
      const orderNumber = input.orderNumber || generateOrderNumber();
      const totalAmount = Math.max(0, Number(input.totalAmount) || 0);
      const amountPaid = Math.min(totalAmount, Math.max(0, Number(input.amountPaid) || 0));
      const remainingBalance = Math.max(0, Number((totalAmount - amountPaid).toFixed(2)));
      const record: Order = {
        ...input,
        orderId: id,
        orderNumber,
        orderType: input.orderType || 'Custom Stitching',
        totalAmount,
        amountPaid,
        remainingBalance,
      };
      commitDemo((prev) => {
        let nextOrders = isEdit
          ? prev.orders.map((o) => (o.orderId === id ? record : o))
          : [record, ...prev.orders];
        let nextProd = prev.productionUpdates;
        let nextInv = prev.invoices;
        let nextPay = prev.payments;

        if (!isEdit && options?.createInitialProduction) {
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
          nextProd = [
            {
              productionId: generateId('prod'),
              orderId: id,
              orderNumber,
              customerId: record.customerId,
              customerUid: record.customerUid,
              customerEmail: record.customerEmail,
              customerName: record.customerName,
              stage: stageMap[record.status] || 'Design confirmation',
              assignedTailor: record.assignedTailor || 'Unassigned',
              startDate: record.orderDate,
              expectedCompletionDate: record.deliveryDate,
              notes: 'Initial order production schedule created.',
              updatedBy: options.recordedBy || 'Demo Admin',
            },
            ...prev.productionUpdates,
          ];
        }

        if (!isEdit && options?.createInitialInvoice) {
          const invId = generateId('inv');
          const invoiceNumber = generateInvoiceNumber();
          nextInv = [
            {
              invoiceId: invId,
              invoiceNumber,
              orderId: id,
              orderNumber,
              customerId: record.customerId,
              customerUid: record.customerUid,
              customerEmail: record.customerEmail,
              customerName: record.customerName,
              customerContact: record.customerContact,
              garmentCategory: record.garmentCategory,
              totalAmount,
              amountPaid,
              remainingBalance,
              paymentStatus: computePaymentStatus(totalAmount, amountPaid),
              dueDate: record.deliveryDate,
              notes: record.notes,
            },
            ...prev.invoices,
          ];
          if (amountPaid > 0) {
            nextPay = [
              {
                paymentId: generateId('pay'),
                invoiceId: invId,
                invoiceNumber,
                orderId: id,
                orderNumber,
                customerId: record.customerId,
                customerUid: record.customerUid,
                customerEmail: record.customerEmail,
                customerName: record.customerName,
                amount: amountPaid,
                method: 'Cash',
                reference: 'Advance on booking',
                paymentDate: record.orderDate,
                notes: 'Advance payment captured at booking.',
                recordedBy: options.recordedBy || 'Demo Admin',
              },
              ...prev.payments,
            ];
          }
        }
        return {
          ...prev,
          orders: nextOrders,
          productionUpdates: nextProd,
          invoices: nextInv,
          payments: nextPay,
        };
      });
      return id;
    }
    const id = await saveOrderFs(input, options);
    await refreshData();
    return id;
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.orderId === orderId ? { ...o, status } : o)),
      }));
      return;
    }
    await updateOrderStatusFs(orderId, status);
    await refreshData();
  };

  const deleteOrder = async (orderId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.orderId !== orderId),
      }));
      return;
    }
    await deleteOrderFs(orderId);
    await refreshData();
  };

  const saveMeasurement: ErpDataContextValue['saveMeasurement'] = async (input) => {
    if (isDemoMode) {
      const id = input.measurementId || generateId('meas');
      const record: Measurement = {
        ...input,
        measurementId: id,
        unit: 'cm',
      };
      commitDemo((prev) => ({
        ...prev,
        measurements: input.measurementId
          ? prev.measurements.map((m) => (m.measurementId === id ? record : m))
          : [record, ...prev.measurements],
      }));
      return id;
    }
    const id = await saveMeasurementFs(input);
    await refreshData();
    return id;
  };

  const deleteMeasurement = async (measurementId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        measurements: prev.measurements.filter((m) => m.measurementId !== measurementId),
      }));
      return;
    }
    await deleteMeasurementFs(measurementId);
    await refreshData();
  };

  const saveFabric: ErpDataContextValue['saveFabric'] = async (input) => {
    if (isDemoMode) {
      const id = input.fabricId || generateId('fab');
      const record: Fabric = { ...input, fabricId: id };
      commitDemo((prev) => ({
        ...prev,
        fabrics: input.fabricId
          ? prev.fabrics.map((f) => (f.fabricId === id ? record : f))
          : [record, ...prev.fabrics],
      }));
      return id;
    }
    const id = await saveFabricFs(input);
    await refreshData();
    return id;
  };

  const adjustFabricStock: ErpDataContextValue['adjustFabricStock'] = async (params) => {
    if (isDemoMode) {
      const delta = params.type === 'usage' ? -Math.abs(params.quantityChange) : params.quantityChange;
      const newStock = Math.max(0, Number((params.fabric.availableQuantity + delta).toFixed(2)));
      const tx: InventoryTransaction = {
        transactionId: generateId('invtx'),
        fabricId: params.fabric.fabricId,
        fabricName: params.fabric.name,
        orderId: params.orderId || '',
        type: params.type,
        quantityDelta: Number(delta.toFixed(2)),
        previousStock: params.fabric.availableQuantity,
        newStock,
        notes: params.notes,
        recordedBy: params.recordedBy,
      };
      commitDemo((prev) => ({
        ...prev,
        fabrics: prev.fabrics.map((f) =>
          f.fabricId === params.fabric.fabricId ? { ...f, availableQuantity: newStock } : f
        ),
        inventoryTransactions: [tx, ...prev.inventoryTransactions],
      }));
      return;
    }
    await adjustFabricStockFs(params);
    await refreshData();
  };

  const deleteFabric = async (fabricId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        fabrics: prev.fabrics.filter((f) => f.fabricId !== fabricId),
      }));
      return;
    }
    await deleteFabricFs(fabricId);
    await refreshData();
  };

  const saveProduct: ErpDataContextValue['saveProduct'] = async (input) => {
    if (isDemoMode) {
      const id = input.productId || generateId('prd');
      const record: ReadyMadeProduct = { ...input, productId: id };
      commitDemo((prev) => ({
        ...prev,
        products: input.productId
          ? prev.products.map((p) => (p.productId === id ? record : p))
          : [record, ...prev.products],
      }));
      return id;
    }
    const id = await saveProductAdmin(input);
    await refreshData();
    return id;
  };

  const deleteProduct = async (productId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.productId !== productId),
      }));
      return;
    }
    await deleteProductAdmin(productId);
    await refreshData();
  };

  const completePosSale: ErpDataContextValue['completePosSale'] = async (params) => {
    if (isDemoMode) {
      const saleId = generateId('sale');
      const saleNumber = `POS-${Math.floor(10000 + Math.random() * 90000)}`;
      const invId = generateId('inv');
      const invoiceNumber = generateInvoiceNumber();
      const payId = generateId('pay');

      const newSale: SaleTransaction = { ...params.sale, saleId, saleNumber };
      const newInvoice: Invoice = {
        ...params.invoice,
        invoiceId: invId,
        invoiceNumber,
        orderId: 'pos_direct',
        orderNumber: saleNumber,
      };
      const newPayment: Payment = {
        paymentId: payId,
        invoiceId: invId,
        invoiceNumber,
        orderId: 'pos_direct',
        orderNumber: saleNumber,
        customerId: params.invoice.customerId,
        customerUid: params.invoice.customerUid,
        customerEmail: params.invoice.customerEmail,
        customerName: params.invoice.customerName,
        amount: params.invoice.amountPaid,
        method: params.sale.paymentMethod,
        reference: saleNumber,
        paymentDate: params.sale.saleDate,
        notes: 'POS retail sale',
        recordedBy: params.recordedBy,
      };

      const stockMap = new Map(params.productUpdates.map((u) => [u.productId, Math.max(0, u.newStock)]));
      commitDemo((prev) => ({
        ...prev,
        sales: [newSale, ...prev.sales],
        invoices: [newInvoice, ...prev.invoices],
        payments: [newPayment, ...prev.payments],
        products: prev.products.map((p) =>
          stockMap.has(p.productId) ? { ...p, stock: stockMap.get(p.productId)! } : p
        ),
      }));
      return newInvoice;
    }
    const created = await completePosSaleAdmin(params);
    await refreshData();
    return created;
  };

  const saveProductionUpdate: ErpDataContextValue['saveProductionUpdate'] = async (input) => {
    if (isDemoMode) {
      const id = input.productionId || generateId('prod');
      const record: ProductionUpdate = { ...input, productionId: id };
      commitDemo((prev) => ({
        ...prev,
        productionUpdates: input.productionId
          ? prev.productionUpdates.map((p) => (p.productionId === id ? record : p))
          : [record, ...prev.productionUpdates],
      }));
      return id;
    }
    const id = await saveProductionFs(input);
    await refreshData();
    return id;
  };

  const deleteProductionUpdate = async (productionId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        productionUpdates: prev.productionUpdates.filter((p) => p.productionId !== productionId),
      }));
      return;
    }
    await deleteProductionFs(productionId);
    await refreshData();
  };

  const saveInvoice: ErpDataContextValue['saveInvoice'] = async (input) => {
    if (isDemoMode) {
      const id = input.invoiceId || generateId('inv');
      const invoiceNumber = input.invoiceNumber || generateInvoiceNumber();
      const remainingBalance = Math.max(0, Number((input.totalAmount - input.amountPaid).toFixed(2)));
      const record: Invoice = {
        ...input,
        invoiceId: id,
        invoiceNumber,
        remainingBalance,
        paymentStatus: computePaymentStatus(input.totalAmount, input.amountPaid),
      };
      commitDemo((prev) => ({
        ...prev,
        invoices: input.invoiceId
          ? prev.invoices.map((i) => (i.invoiceId === id ? record : i))
          : [record, ...prev.invoices],
      }));
      return id;
    }
    const id = await saveInvoiceFs(input);
    await refreshData();
    return id;
  };

  const recordManualPayment: ErpDataContextValue['recordManualPayment'] = async (params) => {
    if (isDemoMode) {
      const { invoice, amount, method, reference, paymentDate, notes, recordedBy } = params;
      const newPaid = Math.min(invoice.totalAmount, Number((invoice.amountPaid + amount).toFixed(2)));
      const newRemaining = Math.max(0, Number((invoice.totalAmount - newPaid).toFixed(2)));
      const newStatus = computePaymentStatus(invoice.totalAmount, newPaid);
      const newPay: Payment = {
        paymentId: generateId('pay'),
        invoiceId: invoice.invoiceId,
        invoiceNumber: invoice.invoiceNumber,
        orderId: invoice.orderId,
        orderNumber: invoice.orderNumber,
        customerId: invoice.customerId,
        customerUid: invoice.customerUid,
        customerEmail: invoice.customerEmail,
        customerName: invoice.customerName,
        amount,
        method,
        reference,
        paymentDate,
        notes,
        recordedBy,
      };
      commitDemo((prev) => ({
        ...prev,
        payments: [newPay, ...prev.payments],
        invoices: prev.invoices.map((inv) =>
          inv.invoiceId === invoice.invoiceId
            ? {
                ...inv,
                amountPaid: newPaid,
                remainingBalance: newRemaining,
                paymentStatus: newStatus,
              }
            : inv
        ),
        orders:
          invoice.orderId && invoice.orderId !== 'pos_direct'
            ? prev.orders.map((ord) =>
                ord.orderId === invoice.orderId
                  ? { ...ord, amountPaid: newPaid, remainingBalance: newRemaining }
                  : ord
              )
            : prev.orders,
      }));
      return;
    }
    await recordManualPaymentFs(params);
    await refreshData();
  };

  const deleteInvoice = async (invoiceId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        invoices: prev.invoices.filter((i) => i.invoiceId !== invoiceId),
      }));
      return;
    }
    await deleteInvoiceFs(invoiceId);
    await refreshData();
  };

  const saveSupplier: ErpDataContextValue['saveSupplier'] = async (input) => {
    if (isDemoMode) {
      const id = input.supplierId || generateId('sup');
      const record: Supplier = { ...input, supplierId: id };
      commitDemo((prev) => ({
        ...prev,
        suppliers: input.supplierId
          ? prev.suppliers.map((s) => (s.supplierId === id ? record : s))
          : [record, ...prev.suppliers],
      }));
      return id;
    }
    const id = await saveSupplierAdmin(input);
    await refreshData();
    return id;
  };

  const deleteSupplier = async (supplierId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        suppliers: prev.suppliers.filter((s) => s.supplierId !== supplierId),
      }));
      return;
    }
    await deleteSupplierAdmin(supplierId);
    await refreshData();
  };

  const savePurchase: ErpDataContextValue['savePurchase'] = async (input) => {
    if (isDemoMode) {
      const id = input.purchaseId || generateId('pur');
      const purchaseNumber = input.purchaseNumber || `PUR-${Math.floor(1000 + Math.random() * 9000)}`;
      const record: PurchaseRecord = { ...input, purchaseId: id, purchaseNumber };
      commitDemo((prev) => ({
        ...prev,
        purchases: input.purchaseId
          ? prev.purchases.map((p) => (p.purchaseId === id ? record : p))
          : [record, ...prev.purchases],
      }));
      return id;
    }
    const id = await savePurchaseAdmin(input);
    await refreshData();
    return id;
  };

  const deletePurchase = async (purchaseId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        purchases: prev.purchases.filter((p) => p.purchaseId !== purchaseId),
      }));
      return;
    }
    await deletePurchaseAdmin(purchaseId);
    await refreshData();
  };

  const saveExpense: ErpDataContextValue['saveExpense'] = async (input) => {
    if (isDemoMode) {
      const id = input.expenseId || generateId('exp');
      const expenseNumber = input.expenseNumber || `EXP-${Math.floor(1000 + Math.random() * 9000)}`;
      const record: ExpenseRecord = { ...input, expenseId: id, expenseNumber };
      commitDemo((prev) => ({
        ...prev,
        expenses: input.expenseId
          ? prev.expenses.map((e) => (e.expenseId === id ? record : e))
          : [record, ...prev.expenses],
      }));
      return id;
    }
    const id = await saveExpenseAdmin(input);
    await refreshData();
    return id;
  };

  const deleteExpense = async (expenseId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.expenseId !== expenseId),
      }));
      return;
    }
    await deleteExpenseAdmin(expenseId);
    await refreshData();
  };

  const saveStaffUser: ErpDataContextValue['saveStaffUser'] = async (input) => {
    if (isDemoMode) {
      const id = input.staffId || generateId('stf');
      const record: StaffUser = { ...input, staffId: id };
      commitDemo((prev) => ({
        ...prev,
        staffUsers: input.staffId
          ? prev.staffUsers.map((s) => (s.staffId === id ? record : s))
          : [record, ...prev.staffUsers],
      }));
      return id;
    }
    const id = await saveStaffUserAdmin(input);
    await refreshData();
    return id;
  };

  const deleteStaffUser = async (staffId: string) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        staffUsers: prev.staffUsers.filter((s) => s.staffId !== staffId),
      }));
      return;
    }
    await deleteStaffUserAdmin(staffId);
    await refreshData();
  };

  const saveRole = async (rolePerm: RolePermission) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        roles: prev.roles.map((r) => (r.roleId === rolePerm.roleId ? rolePerm : r)),
      }));
      return;
    }
    await saveRoleAdmin(rolePerm);
    await refreshData();
  };

  const saveSettings = async (settings: BoutiqueSettings) => {
    if (isDemoMode) {
      commitDemo((prev) => ({
        ...prev,
        settings,
      }));
      return;
    }
    await saveSettingsAdmin(settings);
    await refreshData();
  };

  const saveClientProfile: ErpDataContextValue['saveClientProfile'] = async (params) => {
    if (!user) return;
    if (isDemoMode) {
      const demoCustId = DEMO_CREDENTIALS.customer.customerId;
      commitDemo((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.customerId === demoCustId
            ? {
                ...c,
                name: params.displayName.trim(),
                phone: params.phone.trim(),
                address: params.address.trim(),
              }
            : c
        ),
      }));
      updateDemoProfileLocal({
        displayName: params.displayName.trim(),
        phone: params.phone.trim(),
        address: params.address.trim(),
      });
      await refreshData();
      return;
    }

    await updateUserProfile(user.uid, {
      displayName: params.displayName,
      phone: params.phone,
      address: params.address,
    });
    await upsertSelfCustomerProfile({
      uid: user.uid,
      name: params.displayName,
      email: user.email || '',
      phone: params.phone,
      address: params.address,
    });
    await refreshProfile();
    await refreshData();
  };

  return (
    <ErpDataContext.Provider
      value={{
        data,
        loading,
        error,
        toast,
        isDemoMode,
        notify,
        dismissToast: () => setToast(null),
        refreshData,
        resetDemoData,
        saveCustomer,
        deleteCustomer,
        saveOrder,
        updateOrderStatus,
        deleteOrder,
        saveMeasurement,
        deleteMeasurement,
        saveFabric,
        adjustFabricStock,
        deleteFabric,
        saveProduct,
        deleteProduct,
        completePosSale,
        saveProductionUpdate,
        deleteProductionUpdate,
        saveInvoice,
        recordManualPayment,
        deleteInvoice,
        saveSupplier,
        deleteSupplier,
        savePurchase,
        deletePurchase,
        saveExpense,
        deleteExpense,
        saveStaffUser,
        deleteStaffUser,
        saveRole,
        saveSettings,
        saveClientProfile,
      }}
    >
      {children}
    </ErpDataContext.Provider>
  );
};

export function useErpData(): ErpDataContextValue {
  const ctx = useContext(ErpDataContext);
  if (!ctx) throw new Error('useErpData must be used inside ErpDataProvider');
  return ctx;
}
