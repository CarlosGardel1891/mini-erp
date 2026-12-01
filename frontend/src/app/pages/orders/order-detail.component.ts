import { Component, inject, input, signal, effect } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, switchMap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Order } from '../../core/models';
import { LabelPipe } from '../../shared/labels.pipe';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { downloadInvoice } from '../invoices/download';

@Component({
  selector: 'app-order-detail',
  imports: [CurrencyPipe, DatePipe, RouterLink, MatCardModule, MatButtonModule, MatIconModule, LabelPipe],
  template: `
    @if (order(); as o) {
      <div class="header">
        <h1>Pedido #{{ o.id }} <span class="status" [class]="'status-' + o.status">{{ o.status | label:'status' }}</span></h1>
        <a mat-button routerLink="/pedidos"><mat-icon>arrow_back</mat-icon> Volver</a>
      </div>
      <mat-card><mat-card-content>
        <div class="meta">
          <div><span class="muted">Cliente</span><br />{{ o.customerName }}</div>
          <div><span class="muted">Fecha</span><br />{{ o.createdAt | date:'dd/MM/yyyy HH:mm' }}</div>
          <div><span class="muted">Creado por</span><br />{{ o.createdBy }}</div>
          @if (o.invoiceNumber) { <div><span class="muted">Factura</span><br />{{ o.invoiceNumber }}</div> }
        </div>
        @if (o.notes) { <p><span class="muted">Notas:</span> {{ o.notes }}</p> }

        <div class="table-wrap">
          <table class="lines">
            <thead><tr><th>Producto</th><th class="num">Cant.</th><th class="num">Precio</th><th>IVA</th><th class="num">Importe</th></tr></thead>
            <tbody>
              @for (l of o.lines; track l.productId) {
                <tr><td>{{ l.productName }}</td><td class="num">{{ l.quantity }}</td>
                  <td class="num">{{ l.unitPrice | currency:'UYU':'symbol-narrow' }}</td><td>{{ l.taxRate | label:'tax' }}</td>
                  <td class="num">{{ l.netAmount | currency:'UYU':'symbol-narrow' }}</td></tr>
              }
            </tbody>
          </table>
        </div>

        <div class="totals">
          @if (o.totals.netExempt) { <div>Neto exento <span>{{ o.totals.netExempt | currency:'UYU':'symbol-narrow' }}</span></div> }
          @if (o.totals.netMinimum) { <div>Neto IVA mínimo <span>{{ o.totals.netMinimum | currency:'UYU':'symbol-narrow' }}</span></div> }
          @if (o.totals.netBasic) { <div>Neto IVA básico <span>{{ o.totals.netBasic | currency:'UYU':'symbol-narrow' }}</span></div> }
          @if (o.totals.taxMinimum) { <div>IVA 10% <span>{{ o.totals.taxMinimum | currency:'UYU':'symbol-narrow' }}</span></div> }
          @if (o.totals.taxBasic) { <div>IVA 22% <span>{{ o.totals.taxBasic | currency:'UYU':'symbol-narrow' }}</span></div> }
          <div class="grand">Total <span>{{ o.totals.total | currency:'UYU':'symbol-narrow' }}</span></div>
        </div>

        @if (canSell) {
          <div class="actions-row">
            @if (o.status === 'Draft' || o.status === 'Confirmed') {
              <button mat-button (click)="cancel(o)"><mat-icon>block</mat-icon> Cancelar pedido</button>
            }
            @if (o.status === 'Draft') {
              <button mat-flat-button (click)="confirm(o)" [disabled]="busy()"><mat-icon>check</mat-icon> Confirmar y descontar stock</button>
            }
            @if (o.status === 'Confirmed') {
              <button mat-flat-button (click)="invoice(o)" [disabled]="busy()"><mat-icon>request_quote</mat-icon> Emitir factura</button>
            }
            @if (o.invoiceId) {
              <button mat-stroked-button (click)="download(o)"><mat-icon>picture_as_pdf</mat-icon> Descargar PDF</button>
            }
          </div>
        }
      </mat-card-content></mat-card>
    }`,
  styles: `
    h1 .status { font-size: 14px; vertical-align: middle; margin-left: 8px; }
    .meta { display: flex; gap: 32px; flex-wrap: wrap; margin-bottom: 16px; }
    table.lines { width: 100%; border-collapse: collapse; }
    .table-wrap { margin: 8px 0 16px; }
    table.lines th, table.lines td { padding: 6px 8px; border-bottom: 1px solid var(--mat-sys-outline-variant); text-align: left; }
    .totals { margin-left: auto; max-width: 280px; margin-bottom: 16px; }
    .totals div { display: flex; justify-content: space-between; padding: 2px 0; }
    .grand { font-weight: 600; font-size: 18px; border-top: 1px solid var(--mat-sys-outline-variant); margin-top: 4px; padding-top: 6px !important; }
    .actions-row { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }`
})
export class OrderDetailComponent {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  private router = inject(Router);
  canSell = inject(AuthService).hasRole('Admin', 'Vendedor');
  id = input.required<string>(); // bound from the route via withComponentInputBinding
  order = signal<Order | null>(null);
  busy = signal(false);

  constructor() {
    effect(() => this.api.order(+this.id()).subscribe(o => this.order.set(o)));
  }

  confirm(o: Order) {
    this.busy.set(true);
    this.api.confirmOrder(o.id).subscribe({
      next: updated => { this.order.set(updated); this.busy.set(false); this.snack.open('Pedido confirmado, stock descontado.', undefined, { duration: 3000 }); },
      error: () => this.busy.set(false)
    });
  }

  cancel(o: Order) {
    const message = o.status === 'Confirmed' ? 'El stock reservado vuelve al inventario.' : 'El borrador se descarta.';
    this.dialog.open(ConfirmDialogComponent, { data: { title: `¿Cancelar el pedido #${o.id}?`, message, confirmText: 'Cancelar pedido' } })
      .afterClosed().pipe(filter(Boolean), switchMap(() => this.api.cancelOrder(o.id)))
      .subscribe(updated => this.order.set(updated));
  }

  invoice(o: Order) {
    this.dialog.open(ConfirmDialogComponent, { data: { title: 'Emitir factura', message: `Se emitirá la factura del pedido #${o.id}. Una vez emitida no se puede modificar.`, confirmText: 'Emitir' } })
      .afterClosed().pipe(filter(Boolean), switchMap(() => { this.busy.set(true); return this.api.createInvoice(o.id); }))
      .subscribe({
        next: inv => {
          this.busy.set(false);
          this.snack.open(`Factura ${inv.number} emitida.`, undefined, { duration: 3000 });
          this.api.order(o.id).subscribe(updated => this.order.set(updated));
        },
        error: () => this.busy.set(false)
      });
  }

  download(o: Order) { downloadInvoice(this.api, o.invoiceId!, o.invoiceNumber!); }
}
