import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { ApiService } from '../../core/api.service';
import { Customer } from '../../core/models';
import { CustomerDialogComponent } from './customer-dialog.component';

@Component({
  selector: 'app-customers',
  imports: [FormsModule, MatTableModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="header">
      <h1>Clientes</h1>
      <button mat-flat-button (click)="edit(null)"><mat-icon>add</mat-icon> Nuevo cliente</button>
    </div>
    <mat-form-field appearance="outline" class="search">
      <mat-label>Buscar por nombre o documento</mat-label>
      <input matInput [(ngModel)]="search" (ngModelChange)="load()" />
      <mat-icon matSuffix>search</mat-icon>
    </mat-form-field>
    <div class="table-wrap">
      <table mat-table [dataSource]="customers()">
        <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef>Nombre</th><td mat-cell *matCellDef="let c">{{ c.name }}</td></ng-container>
        <ng-container matColumnDef="doc"><th mat-header-cell *matHeaderCellDef>Documento</th><td mat-cell *matCellDef="let c">{{ c.documentType }} {{ c.documentNumber }}</td></ng-container>
        <ng-container matColumnDef="email"><th mat-header-cell *matHeaderCellDef>Email</th><td mat-cell *matCellDef="let c">{{ c.email }}</td></ng-container>
        <ng-container matColumnDef="phone"><th mat-header-cell *matHeaderCellDef>Teléfono</th><td mat-cell *matCellDef="let c">{{ c.phone }}</td></ng-container>
        <ng-container matColumnDef="actions"><th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let c" class="actions"><button mat-icon-button (click)="edit(c)" title="Editar"><mat-icon>edit</mat-icon></button></td></ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
        <tr class="mat-row" *matNoDataRow><td class="mat-cell empty" [attr.colspan]="cols.length">No hay clientes.</td></tr>
      </table>
    </div>`
})
export class CustomersComponent {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  customers = signal<Customer[]>([]);
  search = '';
  cols = ['name', 'doc', 'email', 'phone', 'actions'];

  constructor() { this.load(); }

  load() { this.api.customers(this.search).subscribe(c => this.customers.set(c)); }

  edit(customer: Customer | null) {
    this.dialog.open(CustomerDialogComponent, { data: customer, width: '560px' })
      .afterClosed().subscribe(saved => saved && this.load());
  }
}
