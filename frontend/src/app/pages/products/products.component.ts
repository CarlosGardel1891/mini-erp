import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Product } from '../../core/models';
import { LabelPipe } from '../../shared/labels.pipe';
import { ProductDialogComponent } from './product-dialog.component';
import { MovementDialogComponent } from './movement-dialog.component';

@Component({
  selector: 'app-products',
  imports: [CurrencyPipe, FormsModule, MatTableModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSlideToggleModule, MatChipsModule, LabelPipe],
  template: `
    <div class="header">
      <h1>Inventario</h1>
      @if (isAdmin) { <button mat-flat-button (click)="edit(null)"><mat-icon>add</mat-icon> Nuevo producto</button> }
    </div>
    <div class="filters">
      <mat-form-field appearance="outline" class="search">
        <mat-label>Buscar por nombre o SKU</mat-label>
        <input matInput [(ngModel)]="search" (ngModelChange)="load()" />
        <mat-icon matSuffix>search</mat-icon>
      </mat-form-field>
      <mat-slide-toggle [(ngModel)]="lowStockOnly" (change)="load()">Solo stock bajo</mat-slide-toggle>
      @if (isAdmin) { <mat-slide-toggle [(ngModel)]="includeInactive" (change)="load()">Incluir inactivos</mat-slide-toggle> }
    </div>
    <div class="table-wrap">
      <table mat-table [dataSource]="products()">
        <ng-container matColumnDef="sku"><th mat-header-cell *matHeaderCellDef>SKU</th><td mat-cell *matCellDef="let p">{{ p.sku }}</td></ng-container>
        <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef>Producto</th>
          <td mat-cell *matCellDef="let p">{{ p.name }} @if (!p.isActive) { <span class="muted">(inactivo)</span> }</td></ng-container>
        <ng-container matColumnDef="tax"><th mat-header-cell *matHeaderCellDef>IVA</th><td mat-cell *matCellDef="let p">{{ p.taxRate | label:'tax' }}</td></ng-container>
        <ng-container matColumnDef="price"><th mat-header-cell *matHeaderCellDef class="num">Precio s/IVA</th><td mat-cell *matCellDef="let p" class="num">{{ p.unitPrice | currency:'UYU':'symbol-narrow' }}</td></ng-container>
        <ng-container matColumnDef="priceTax"><th mat-header-cell *matHeaderCellDef class="num">Precio c/IVA</th><td mat-cell *matCellDef="let p" class="num">{{ p.priceWithTax | currency:'UYU':'symbol-narrow' }}</td></ng-container>
        <ng-container matColumnDef="stock"><th mat-header-cell *matHeaderCellDef class="num">Stock</th>
          <td mat-cell *matCellDef="let p" class="num" [class.low]="p.isLowStock">{{ p.stock }} <span class="muted">/ mín {{ p.minStock }}</span></td></ng-container>
        <ng-container matColumnDef="actions"><th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let p" class="actions">
            <button mat-icon-button (click)="movements(p)" title="Movimientos de stock"><mat-icon>swap_vert</mat-icon></button>
            @if (isAdmin) { <button mat-icon-button (click)="edit(p)" title="Editar"><mat-icon>edit</mat-icon></button> }
          </td></ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
        <tr class="mat-row" *matNoDataRow><td class="mat-cell empty" [attr.colspan]="cols.length">No hay productos.</td></tr>
      </table>
    </div>`
})
export class ProductsComponent {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  isAdmin = inject(AuthService).hasRole('Admin');
  products = signal<Product[]>([]);
  search = '';
  lowStockOnly = false;
  includeInactive = false;
  cols = ['sku', 'name', 'tax', 'price', 'priceTax', 'stock', 'actions'];

  constructor() { this.load(); }

  load() {
    this.api.products(this.search, this.lowStockOnly, this.includeInactive).subscribe(p => this.products.set(p));
  }

  edit(product: Product | null) {
    this.dialog.open(ProductDialogComponent, { data: product, width: '560px' })
      .afterClosed().subscribe(saved => saved && this.load());
  }

  movements(product: Product) {
    this.dialog.open(MovementDialogComponent, { data: product, width: '760px', maxWidth: '95vw' })
      .afterClosed().subscribe(changed => changed && this.load());
  }
}
