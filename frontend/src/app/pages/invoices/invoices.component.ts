import { Component, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/api.service';
import { Invoice } from '../../core/models';
import { downloadInvoice } from './download';

@Component({
  selector: 'app-invoices',
  imports: [CurrencyPipe, DatePipe, RouterLink, MatTableModule, MatButtonModule, MatIconModule],
  template: `
    <h1>Facturas</h1>
    <div class="table-wrap">
      <table mat-table [dataSource]="invoices() ?? []">
        <ng-container matColumnDef="number"><th mat-header-cell *matHeaderCellDef>Número</th><td mat-cell *matCellDef="let i">{{ i.number }}</td></ng-container>
        <ng-container matColumnDef="date"><th mat-header-cell *matHeaderCellDef>Fecha</th><td mat-cell *matCellDef="let i">{{ i.issuedAt | date:'dd/MM/yyyy' }}</td></ng-container>
        <ng-container matColumnDef="customer"><th mat-header-cell *matHeaderCellDef>Cliente</th>
          <td mat-cell *matCellDef="let i">{{ i.customerName }}<br /><span class="muted">{{ i.customerDocument }}</span></td></ng-container>
        <ng-container matColumnDef="order"><th mat-header-cell *matHeaderCellDef>Pedido</th><td mat-cell *matCellDef="let i"><a [routerLink]="['/pedidos', i.orderId]">#{{ i.orderId }}</a></td></ng-container>
        <ng-container matColumnDef="tax"><th mat-header-cell *matHeaderCellDef class="num">IVA</th><td mat-cell *matCellDef="let i" class="num">{{ i.totals.taxTotal | currency:'UYU':'symbol-narrow' }}</td></ng-container>
        <ng-container matColumnDef="total"><th mat-header-cell *matHeaderCellDef class="num">Total</th><td mat-cell *matCellDef="let i" class="num">{{ i.totals.total | currency:'UYU':'symbol-narrow' }}</td></ng-container>
        <ng-container matColumnDef="pdf"><th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let i" class="actions"><button mat-icon-button (click)="download(i)" title="Descargar PDF"><mat-icon>picture_as_pdf</mat-icon></button></td></ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
        <tr class="mat-row" *matNoDataRow><td class="mat-cell empty" [attr.colspan]="cols.length">Todavía no se emitieron facturas.</td></tr>
      </table>
    </div>`
})
export class InvoicesComponent {
  private api = inject(ApiService);
  invoices = toSignal(this.api.invoices());
  cols = ['number', 'date', 'customer', 'order', 'tax', 'total', 'pdf'];
  download(i: Invoice) { downloadInvoice(this.api, i.id, i.number); }
}
