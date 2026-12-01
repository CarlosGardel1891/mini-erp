import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { ApiService } from '../../core/api.service';
import { Product } from '../../core/models';
import { LabelPipe } from '../../shared/labels.pipe';

interface DraftLine { product: Product; quantity: number; }

const TAX: Record<string, number> = { Exempt: 0, Minimum: 0.10, Basic: 0.22 };
const round = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

@Component({
  selector: 'app-order-new',
  imports: [CurrencyPipe, FormsModule, MatFormFieldModule, MatSelectModule, MatInputModule, MatButtonModule, MatIconModule, MatCardModule, LabelPipe],
  template: `
    <h1>Nuevo pedido</h1>
    <mat-card><mat-card-content>
      <mat-form-field appearance="outline" class="full">
        <mat-label>Cliente</mat-label>
        <mat-select [(ngModel)]="customerId">
          @for (c of customers() ?? []; track c.id) { <mat-option [value]="c.id">{{ c.name }} ({{ c.documentType }} {{ c.documentNumber }})</mat-option> }
        </mat-select>
      </mat-form-field>

      <div class="add-row">
        <mat-form-field appearance="outline" class="grow">
          <mat-label>Producto</mat-label>
          <mat-select [(ngModel)]="selectedProduct">
            @for (p of products() ?? []; track p.id) {
              <mat-option [value]="p" [disabled]="p.stock === 0">{{ p.name }} · {{ p.unitPrice | currency:'UYU':'symbol-narrow' }} · stock {{ p.stock }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="qty">
          <mat-label>Cantidad</mat-label>
          <input matInput type="number" min="1" [(ngModel)]="quantity" />
        </mat-form-field>
        <button mat-stroked-button (click)="addLine()" [disabled]="!selectedProduct || quantity < 1"><mat-icon>add</mat-icon> Agregar</button>
      </div>

      @if (lines().length) {
        <div class="table-wrap">
          <table class="lines">
            <thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Precio</th><th>IVA</th><th class="num">Importe</th><th></th></tr></thead>
            <tbody>
              @for (l of lines(); track l.product.id) {
                <tr [class.low]="l.quantity > l.product.stock">
                  <td>{{ l.product.name }}</td>
                  <td class="num">{{ l.quantity }}</td>
                  <td class="num">{{ l.product.unitPrice | currency:'UYU':'symbol-narrow' }}</td>
                  <td>{{ l.product.taxRate | label:'tax' }}</td>
                  <td class="num">{{ l.quantity * l.product.unitPrice | currency:'UYU':'symbol-narrow' }}</td>
                  <td><button mat-icon-button (click)="remove(l)" title="Quitar"><mat-icon>delete</mat-icon></button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="totals">
          <div>Subtotal <span>{{ totals().subtotal | currency:'UYU':'symbol-narrow' }}</span></div>
          <div>IVA <span>{{ totals().tax | currency:'UYU':'symbol-narrow' }}</span></div>
          <div class="grand">Total <span>{{ totals().total | currency:'UYU':'symbol-narrow' }}</span></div>
        </div>
      }

      <mat-form-field appearance="outline" class="full">
        <mat-label>Notas</mat-label>
        <textarea matInput rows="2" [(ngModel)]="notes"></textarea>
      </mat-form-field>

      <div class="actions-row">
        <button mat-button (click)="router.navigate(['/pedidos'])">Cancelar</button>
        <button mat-flat-button (click)="save()" [disabled]="!customerId || !lines().length || saving()">Guardar borrador</button>
      </div>
    </mat-card-content></mat-card>`,
  styles: `
    .full { width: 100%; }
    .add-row { display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    .grow { flex: 1; min-width: 220px; } .qty { width: 110px; }
    table.lines { width: 100%; border-collapse: collapse; }
    .table-wrap { margin: 8px 0 16px; }
    table.lines th, table.lines td { padding: 6px 8px; border-bottom: 1px solid var(--mat-sys-outline-variant); text-align: left; }
    .totals { margin-left: auto; max-width: 280px; margin-bottom: 16px; }
    .totals div { display: flex; justify-content: space-between; padding: 2px 0; }
    .grand { font-weight: 600; font-size: 18px; border-top: 1px solid var(--mat-sys-outline-variant); margin-top: 4px; padding-top: 6px !important; }
    .actions-row { display: flex; justify-content: flex-end; gap: 8px; }`
})
export class OrderNewComponent {
  private api = inject(ApiService);
  router = inject(Router);
  customers = toSignal(this.api.customers());
  products = toSignal(this.api.products());
  lines = signal<DraftLine[]>([]);
  customerId: number | null = null;
  selectedProduct: Product | null = null;
  quantity = 1;
  notes = '';
  saving = signal(false);

  /** Preview only; the API recalculates authoritative totals. */
  totals = computed(() => {
    let subtotal = 0, tax = 0;
    for (const l of this.lines()) {
      const net = round(l.quantity * l.product.unitPrice);
      subtotal += net;
      tax += net * TAX[l.product.taxRate];
    }
    tax = round(tax);
    return { subtotal, tax, total: subtotal + tax };
  });

  addLine() {
    const product = this.selectedProduct!;
    this.lines.update(lines => {
      const existing = lines.find(l => l.product.id === product.id);
      return existing
        ? lines.map(l => (l === existing ? { ...l, quantity: l.quantity + this.quantity } : l))
        : [...lines, { product, quantity: this.quantity }];
    });
    this.selectedProduct = null;
    this.quantity = 1;
  }

  remove(line: DraftLine) { this.lines.update(lines => lines.filter(l => l !== line)); }

  save() {
    this.saving.set(true);
    const lines = this.lines().map(l => ({ productId: l.product.id, quantity: l.quantity }));
    this.api.createOrder(this.customerId!, lines, this.notes || null).subscribe({
      next: o => this.router.navigate(['/pedidos', o.id]),
      error: () => this.saving.set(false)
    });
  }
}
