import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { ApiService } from '../../core/api.service';
import { Product, TAX_RATE_LABELS, TaxRate } from '../../core/models';

@Component({
  selector: 'app-product-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatSlideToggleModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ product ? 'Editar producto' : 'Nuevo producto' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content class="grid">
        <mat-form-field><mat-label>SKU</mat-label><input matInput formControlName="sku" /></mat-form-field>
        <mat-form-field class="wide"><mat-label>Nombre</mat-label><input matInput formControlName="name" /></mat-form-field>
        <mat-form-field class="wide"><mat-label>Descripción</mat-label><textarea matInput formControlName="description" rows="2"></textarea></mat-form-field>
        <mat-form-field><mat-label>Precio sin IVA</mat-label><span matTextPrefix>$&nbsp;</span><input matInput type="number" formControlName="unitPrice" min="0" step="0.01" /></mat-form-field>
        <mat-form-field><mat-label>IVA</mat-label>
          <mat-select formControlName="taxRate">
            @for (r of rates; track r) { <mat-option [value]="r">{{ labels[r] }}</mat-option> }
          </mat-select>
        </mat-form-field>
        <mat-form-field><mat-label>Stock mínimo</mat-label><input matInput type="number" formControlName="minStock" min="0" /></mat-form-field>
        @if (!product) {
          <mat-form-field><mat-label>Stock inicial</mat-label><input matInput type="number" formControlName="initialStock" min="0" /></mat-form-field>
        } @else {
          <mat-slide-toggle formControlName="isActive">Activo</mat-slide-toggle>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || saving">Guardar</button>
      </mat-dialog-actions>
    </form>`,
  styles: `.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; } .wide { grid-column: span 2; }
           @media (max-width: 600px) { .grid { grid-template-columns: 1fr; } .wide { grid-column: auto; } }`
})
export class ProductDialogComponent {
  private api = inject(ApiService);
  private ref = inject(MatDialogRef<ProductDialogComponent>);
  product = inject<Product | null>(MAT_DIALOG_DATA);
  rates: TaxRate[] = ['Basic', 'Minimum', 'Exempt'];
  labels = TAX_RATE_LABELS;
  saving = false;

  form = inject(FormBuilder).nonNullable.group({
    sku: [{ value: this.product?.sku ?? '', disabled: !!this.product }, [Validators.required, Validators.maxLength(32)]],
    name: [this.product?.name ?? '', [Validators.required, Validators.maxLength(200)]],
    description: [this.product?.description ?? ''],
    unitPrice: [this.product?.unitPrice ?? 0, [Validators.required, Validators.min(0)]],
    taxRate: [this.product?.taxRate ?? ('Basic' as TaxRate)],
    minStock: [this.product?.minStock ?? 0, [Validators.required, Validators.min(0)]],
    initialStock: [0, Validators.min(0)],
    isActive: [this.product?.isActive ?? true]
  });

  save() {
    this.saving = true;
    const v = this.form.getRawValue();
    const req = this.product ? this.api.updateProduct(this.product.id, v) : this.api.createProduct(v);
    req.subscribe({ next: p => this.ref.close(p), error: () => (this.saving = false) });
  }
}
