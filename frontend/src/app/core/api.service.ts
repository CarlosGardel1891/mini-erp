import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  Customer, Dashboard, DocumentType, Invoice, Order, OrderStatus, Product, Role,
  StockMovement, StockMovementType, TaxRate, User
} from './models';

export interface SaveProduct {
  sku?: string; name: string; description?: string | null; unitPrice: number;
  taxRate: TaxRate; minStock: number; initialStock?: number; isActive?: boolean;
}
export interface SaveCustomer {
  name: string; documentType: DocumentType; documentNumber: string;
  email?: string | null; phone?: string | null; address?: string | null;
}

/** Thin typed wrapper over the Mini ERP REST API. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = '/api';

  dashboard() { return this.http.get<Dashboard>(`${this.base}/dashboard`); }

  // Products
  products(search = '', lowStockOnly = false, includeInactive = false) {
    const params = new HttpParams({ fromObject: { search, lowStockOnly, includeInactive } });
    return this.http.get<Product[]>(`${this.base}/products`, { params });
  }
  createProduct(p: SaveProduct) { return this.http.post<Product>(`${this.base}/products`, p); }
  updateProduct(id: number, p: SaveProduct) { return this.http.put<Product>(`${this.base}/products/${id}`, p); }
  movements(productId: number) { return this.http.get<StockMovement[]>(`${this.base}/products/${productId}/movements`); }
  addMovement(productId: number, quantity: number, type: StockMovementType, reason: string | null) {
    return this.http.post<StockMovement>(`${this.base}/products/${productId}/movements`, { quantity, type, reason });
  }

  // Customers
  customers(search = '') { return this.http.get<Customer[]>(`${this.base}/customers`, { params: { search } }); }
  createCustomer(c: SaveCustomer) { return this.http.post<Customer>(`${this.base}/customers`, c); }
  updateCustomer(id: number, c: SaveCustomer) { return this.http.put<Customer>(`${this.base}/customers/${id}`, c); }

  // Orders
  orders(status?: OrderStatus) {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<Order[]>(`${this.base}/orders`, { params });
  }
  order(id: number) { return this.http.get<Order>(`${this.base}/orders/${id}`); }
  createOrder(customerId: number, lines: { productId: number; quantity: number }[], notes: string | null) {
    return this.http.post<Order>(`${this.base}/orders`, { customerId, lines, notes });
  }
  confirmOrder(id: number) { return this.http.post<Order>(`${this.base}/orders/${id}/confirm`, null); }
  cancelOrder(id: number) { return this.http.post<Order>(`${this.base}/orders/${id}/cancel`, null); }

  // Invoices
  invoices() { return this.http.get<Invoice[]>(`${this.base}/invoices`); }
  createInvoice(orderId: number) { return this.http.post<Invoice>(`${this.base}/invoices`, { orderId }); }
  invoicePdf(id: number) { return this.http.get(`${this.base}/invoices/${id}/pdf`, { responseType: 'blob' }); }

  // Users
  users() { return this.http.get<User[]>(`${this.base}/users`); }
  createUser(email: string, fullName: string, password: string, role: Role) {
    return this.http.post<User>(`${this.base}/users`, { email, fullName, password, role });
  }
  updateUserRole(id: string, role: Role) { return this.http.put<User>(`${this.base}/users/${id}/role`, { role }); }
}
