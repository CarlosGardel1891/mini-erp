import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { ApiService } from '../../core/api.service';
import { Customer, DocumentType } from '../../core/models';

@Component({
  selector: 'app-customer-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ customer ? 'Editar cliente' : 'Nuevo cliente' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content class="grid">
        <mat-form-field class="wide"><mat-label>Nombre o razón social</mat-label><input matInput formControlName="name" /></mat-form-field>
        <mat-form-field><mat-label>Documento</mat-label>
          <mat-select formControlName="documentType">
            <mat-option value="CI">CI</mat-option><mat-option value="RUT">RUT</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field><mat-label>Número</mat-label><input matInput formControlName="documentNumber" inputmode="numeric" />
          <mat-hint>Solo dígitos</mat-hint></mat-form-field>
        <mat-form-field><mat-label>Email</mat-label><input matInput type="email" formControlName="email" /></mat-form-field>
        <mat-form-field><mat-label>Teléfono</mat-label><input matInput formControlName="phone" /></mat-form-field>
        <mat-form-field class="wide"><mat-label>Dirección</mat-label><input matInput formControlName="address" /></mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || saving">Guardar</button>
      </mat-dialog-actions>
    </form>`,
  styles: `.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; } .wide { grid-column: span 2; }
           @media (max-width: 600px) { .grid { grid-template-columns: 1fr; } .wide { grid-column: auto; } }`
})
export class CustomerDialogComponent {
  private api = inject(ApiService);
  private ref = inject(MatDialogRef<CustomerDialogComponent>);
  customer = inject<Customer | null>(MAT_DIALOG_DATA);
  saving = false;

  form = inject(FormBuilder).nonNullable.group({
    name: [this.customer?.name ?? '', [Validators.required, Validators.maxLength(200)]],
    documentType: [this.customer?.documentType ?? ('CI' as DocumentType)],
    documentNumber: [this.customer?.documentNumber ?? '', [Validators.required, Validators.pattern(/^\d{6,12}$/)]],
    email: [this.customer?.email ?? '', Validators.email],
    phone: [this.customer?.phone ?? ''],
    address: [this.customer?.address ?? '']
  });

  save() {
    this.saving = true;
    const v = this.form.getRawValue();
    const body = { ...v, email: v.email || null, phone: v.phone || null, address: v.address || null };
    const req = this.customer ? this.api.updateCustomer(this.customer.id, body) : this.api.createCustomer(body);
    req.subscribe({ next: c => this.ref.close(c), error: () => (this.saving = false) });
  }
}
