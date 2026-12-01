import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Order, OrderStatus } from '../../core/models';
import { LabelPipe } from '../../shared/labels.pipe';

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, MatTableModule, MatButtonModule, MatButtonToggleModule, MatIconModule, LabelPipe],
  template: `
    <div class="header">
      <h1>Pedidos</h1>
      @if (canSell) { <a mat-flat-button routerLink="/pedidos/nuevo"><mat-icon>add</mat-icon> Nuevo pedido</a> }
    </div>
    <mat-button-toggle-group [(ngModel)]="status" (change)="load()" class="filter" hideSingleSelectionIndicator>
      <mat-button-toggle value="">Todos</mat-button-toggle>
      @for (s of statuses; track s) { <mat-button-toggle [value]="s">{{ s | label:'status' }}</mat-button-toggle> }
    </mat-button-toggle-group>
    <div class="table-wrap">
      <table mat-table [dataSource]="orders()">
        <ng-container matColumnDef="id"><th mat-header-cell *matHeaderCellDef>#</th><td mat-cell *matCellDef="let o"><a [routerLink]="['/pedidos', o.id]">{{ o.id }}</a></td></ng-container>
        <ng-container matColumnDef="date"><th mat-header-cell *matHeaderCellDef>Fecha</th><td mat-cell *matCellDef="let o">{{ o.createdAt | date:'dd/MM/yy HH:mm' }}</td></ng-container>
        <ng-container matColumnDef="customer"><th mat-header-cell *matHeaderCellDef>Cliente</th><td mat-cell *matCellDef="let o">{{ o.customerName }}</td></ng-container>
        <ng-container matColumnDef="status"><th mat-header-cell *matHeaderCellDef>Estado</th>
          <td mat-cell *matCellDef="let o"><span class="status" [class]="'status-' + o.status">{{ o.status | label:'status' }}</span></td></ng-container>
        <ng-container matColumnDef="total"><th mat-header-cell *matHeaderCellDef class="num">Total</th><td mat-cell *matCellDef="let o" class="num">{{ o.totals.total | currency:'UYU':'symbol-narrow' }}</td></ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols" [routerLink]="['/pedidos', row.id]" class="clickable"></tr>
        <tr class="mat-row" *matNoDataRow><td class="mat-cell empty" [attr.colspan]="cols.length">No hay pedidos.</td></tr>
      </table>
    </div>`,
  styles: `.filter { margin-bottom: 16px; flex-wrap: wrap; }`
})
export class OrdersComponent {
  private api = inject(ApiService);
  canSell = inject(AuthService).hasRole('Admin', 'Vendedor');
  orders = signal<Order[]>([]);
  statuses: OrderStatus[] = ['Draft', 'Confirmed', 'Invoiced', 'Cancelled'];
  status: OrderStatus | '' = '';
  cols = ['id', 'date', 'customer', 'status', 'total'];

  constructor() { this.load(); }

  load() { this.api.orders(this.status || undefined).subscribe(o => this.orders.set(o)); }
}
