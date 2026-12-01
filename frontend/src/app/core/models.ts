export type Role = 'Admin' | 'Vendedor' | 'Deposito';
export type TaxRate = 'Exempt' | 'Minimum' | 'Basic';
export type StockMovementType = 'Purchase' | 'Adjustment' | 'Sale' | 'SaleCancellation';
export type DocumentType = 'CI' | 'RUT';
export type OrderStatus = 'Draft' | 'Confirmed' | 'Invoiced' | 'Cancelled';

export interface User { id: string; email: string; fullName: string; roles: Role[]; }
export interface LoginResponse { token: string; expiresAt: string; user: User; }

export interface Product {
  id: number; sku: string; name: string; description?: string | null;
  unitPrice: number; taxRate: TaxRate; priceWithTax: number;
  stock: number; minStock: number; isLowStock: boolean; isActive: boolean;
}

export interface StockMovement {
  id: number; productId: number; productName?: string; quantity: number;
  type: StockMovementType; reason?: string | null; userName?: string | null; createdAt: string;
}

export interface Customer {
  id: number; name: string; documentType: DocumentType; documentNumber: string;
  email?: string | null; phone?: string | null; address?: string | null;
}

export interface Totals {
  netExempt: number; netMinimum: number; netBasic: number;
  taxMinimum: number; taxBasic: number; subtotal: number; taxTotal: number; total: number;
}

export interface OrderLine { productId: number; productName: string; quantity: number; unitPrice: number; taxRate: TaxRate; netAmount: number; }

export interface Order {
  id: number; customerId: number; customerName?: string; status: OrderStatus; createdAt: string;
  createdBy?: string; notes?: string | null; lines: OrderLine[]; totals: Totals;
  invoiceId?: number | null; invoiceNumber?: string | null;
}

export interface Invoice {
  id: number; number: string; orderId: number; customerName?: string; customerDocument?: string;
  issuedAt: string; issuedBy?: string; totals: Totals;
}

export interface Dashboard {
  activeProducts: number; lowStockProducts: number; draftOrders: number; confirmedOrders: number;
  salesThisMonth: number; invoicesThisMonth: number; lowStock: Product[];
}

// Spanish labels for enum values shown in the UI.
export const TAX_RATE_LABELS: Record<TaxRate, string> = { Exempt: 'Exento', Minimum: 'Mínimo 10%', Basic: 'Básico 22%' };
export const MOVEMENT_LABELS: Record<StockMovementType, string> = {
  Purchase: 'Compra', Adjustment: 'Ajuste', Sale: 'Venta', SaleCancellation: 'Cancelación de venta'
};
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  Draft: 'Borrador', Confirmed: 'Confirmado', Invoiced: 'Facturado', Cancelled: 'Cancelado'
};
export const ROLE_LABELS: Record<Role, string> = { Admin: 'Administrador', Vendedor: 'Vendedor', Deposito: 'Depósito' };
