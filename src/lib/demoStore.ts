import { buildInitialDemoData } from '../data/demoSeedData';
import type { DemoStoreState } from '../types/boutique';

const DEMO_STORAGE_KEY = 'boutiqueease_demo_erp_v1';

export function loadDemoStore(): DemoStoreState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
      const fallback = buildInitialDemoData();
      return {
        customers: Array.isArray(parsed.customers) ? parsed.customers : fallback.customers,
        orders: Array.isArray(parsed.orders) ? parsed.orders : fallback.orders,
        measurements: Array.isArray(parsed.measurements) ? parsed.measurements : fallback.measurements,
        fabrics: Array.isArray(parsed.fabrics) ? parsed.fabrics : fallback.fabrics,
        products: Array.isArray(parsed.products) ? parsed.products : fallback.products,
        inventoryTransactions: Array.isArray(parsed.inventoryTransactions)
          ? parsed.inventoryTransactions
          : fallback.inventoryTransactions,
        productionUpdates: Array.isArray(parsed.productionUpdates)
          ? parsed.productionUpdates
          : fallback.productionUpdates,
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : fallback.invoices,
        payments: Array.isArray(parsed.payments) ? parsed.payments : fallback.payments,
        suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : fallback.suppliers,
        purchases: Array.isArray(parsed.purchases) ? parsed.purchases : fallback.purchases,
        sales: Array.isArray(parsed.sales) ? parsed.sales : fallback.sales,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : fallback.expenses,
        staffUsers: Array.isArray(parsed.staffUsers) ? parsed.staffUsers : fallback.staffUsers,
        roles: Array.isArray(parsed.roles) ? parsed.roles : fallback.roles,
        settings: parsed.settings ? { ...fallback.settings, ...parsed.settings } : fallback.settings,
      };
    }
  } catch (err) {
    console.warn('Demo store parse fallback:', err);
  }
  const initial = buildInitialDemoData();
  saveDemoStore(initial);
  return initial;
}

export function saveDemoStore(state: DemoStoreState): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to persist demo store:', err);
  }
}

export function resetDemoStore(): DemoStoreState {
  const fresh = buildInitialDemoData();
  saveDemoStore(fresh);
  return fresh;
}
