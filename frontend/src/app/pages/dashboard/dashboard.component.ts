import { Component, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, RouterLink, MatCardModule, MatIconModule, MatTableModule],
  template: `
    <h1>Hola, {{ auth.user()?.fullName }}</h1>
    @if (data(); as d) {
      <div class="tiles">
        <mat-card class="tile"><mat-card-content>
          <div class="label">Productos activos</div><div class="value">{{ d.activeProducts }}</div>
        </mat-card-content></mat-card>
        <mat-card class="tile" [class.warn]="d.lowStockProducts > 0"><mat-card-content>
          <div class="label">Con stock bajo</div><div class="value">{{ d.lowStockProducts }}</div>
        </mat-card-content></mat-card>
        <mat-card class="tile"><mat-card-content>
          <div class="label">Pedidos en borrador</div><div class="value">{{ d.draftOrders }}</div>
        </mat-card-content></mat-card>
        <mat-card class="tile"><mat-card-content>
          <div class="label">Pedidos a preparar</div><div class="value">{{ d.confirmedOrders }}</div>
        </mat-card-content></mat-card>
        @if (auth.hasRole('Admin', 'Vendedor')) {
          <mat-card class="tile"><mat-card-content>
            <div class="label">Facturado este mes</div><div class="value">{{ d.salesThisMonth | currency:'UYU':'symbol-narrow' }}</div>
            <div class="sub">{{ d.invoicesThisMonth }} {{ d.invoicesThisMonth === 1 ? 'factura' : 'facturas' }}</div>
          </mat-card-content></mat-card>
        }
      </div>

      <h2>Productos con stock bajo</h2>
      @if (d.lowStock.length === 0) {
        <p>Todo en orden: ningún producto está por debajo del mínimo.</p>
      } @else {
        <div class="table-wrap">
          <table mat-table [dataSource]="d.lowStock">
            <ng-container matColumnDef="sku"><th mat-header-cell *matHeaderCellDef>SKU</th><td mat-cell *matCellDef="let p">{{ p.sku }}</td></ng-container>
            <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef>Producto</th><td mat-cell *matCellDef="let p">{{ p.name }}</td></ng-container>
            <ng-container matColumnDef="stock"><th mat-header-cell *matHeaderCellDef class="num">Stock</th><td mat-cell *matCellDef="let p" class="num low">{{ p.stock }}</td></ng-container>
            <ng-container matColumnDef="min"><th mat-header-cell *matHeaderCellDef class="num">Mínimo</th><td mat-cell *matCellDef="let p" class="num">{{ p.minStock }}</td></ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols"></tr>
          </table>
        </div>
        <p><a routerLink="/productos">Ir al inventario</a></p>
      }
    }`,
  styles: `
    .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 16px; }
    .label { font-size: 13px; color: var(--mat-sys-on-surface-variant); }
    .value { font-size: 28px; font-weight: 500; margin-top: 4px; }
    .sub { font-size: 12px; color: var(--mat-sys-on-surface-variant); }
    .warn .value { color: var(--mat-sys-error); }
    h2 { margin-top: 32px; }`
})
export class DashboardComponent {
  auth = inject(AuthService);
  data = toSignal(inject(ApiService).dashboard());
  cols = ['sku', 'name', 'stock', 'min'];
}
