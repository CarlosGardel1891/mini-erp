import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Product } from '../../core/models';
import { LabelPipe } from '../../shared/labels.pipe';

/** Shows a product's stock history and lets warehouse/admin register a purchase or adjustment. */
@Component({
  selector: 'app-movement-dialog',
  imports: [DatePipe, ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatTableModule, LabelPipe],
  template: `
    <h2 mat-dialog-title>{{ product.name }} · stock {{ product.stock }}</h2>
    <mat-dialog-content>
      @if (canEdit) {
        <form [formGroup]="form" (ngSubmit)="save()" class="row">
          <mat-form-field><mat-label>Tipo</mat-label>
            <mat-select formControlName="type">
              <mat-option value="Purchase">Compra (entrada)</mat-option>
              <mat-option value="Adjustment">Ajuste (+/-)</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field><mat-label>Cantidad</mat-label><input matInput type="number" formControlName="quantity" /></mat-form-field>
          <mat-form-field class="grow"><mat-label>Motivo</mat-label><input matInput formControlName="reason" /></mat-form-field>
          <button mat-flat-button type="submit" [disabled]="form.invalid || saving">Registrar</button>
        </form>
      }
      <h3>Últimos movimientos</h3>
      <div class="table-wrap">
        <table mat-table [dataSource]="movements() ?? []">
          <ng-container matColumnDef="date"><th mat-header-cell *matHeaderCellDef>Fecha</th><td mat-cell *matCellDef="let m">{{ m.createdAt | date:'dd/MM/yy HH:mm' }}</td></ng-container>
          <ng-container matColumnDef="type"><th mat-header-cell *matHeaderCellDef>Tipo</th><td mat-cell *matCellDef="let m">{{ m.type | label:'movement' }}</td></ng-container>
          <ng-container matColumnDef="qty"><th mat-header-cell *matHeaderCellDef class="num">Cant.</th>
            <td mat-cell *matCellDef="let m" class="num" [class.low]="m.quantity < 0">{{ m.quantity > 0 ? '+' : '' }}{{ m.quantity }}</td></ng-container>
          <ng-container matColumnDef="reason"><th mat-header-cell *matHeaderCellDef>Motivo</th><td mat-cell *matCellDef="let m">{{ m.reason }}</td></ng-container>
          <ng-container matColumnDef="user"><th mat-header-cell *matHeaderCellDef>Usuario</th><td mat-cell *matCellDef="let m">{{ m.userName }}</td></ng-container>
          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols"></tr>
        </table>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-button [mat-dialog-close]="changed">Cerrar</button></mat-dialog-actions>`,
  styles: `.row { display: flex; gap: 12px; flex-wrap: wrap; align-items: baseline; } .grow { flex: 1; min-width: 160px; }`
})
export class MovementDialogComponent {
  private api = inject(ApiService);
  private ref = inject(MatDialogRef<MovementDialogComponent>);
  product = inject<Product>(MAT_DIALOG_DATA);
  canEdit = inject(AuthService).hasRole('Admin', 'Deposito');
  movements = toSignal(this.api.movements(this.product.id));
  cols = ['date', 'type', 'qty', 'reason', 'user'];
  saving = false;
  changed = false;

  form = inject(FormBuilder).nonNullable.group({
    type: ['Purchase' as 'Purchase' | 'Adjustment'],
    quantity: [1, [Validators.required]],
    reason: ['']
  });

  save() {
    const { type, quantity, reason } = this.form.getRawValue();
    this.saving = true;
    this.api.addMovement(this.product.id, quantity, type, reason || null).subscribe({
      next: () => this.ref.close(true),
      error: () => (this.saving = false)
    });
  }
}
