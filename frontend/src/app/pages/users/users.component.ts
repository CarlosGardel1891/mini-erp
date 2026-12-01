import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../../core/api.service';
import { ROLE_LABELS, Role, User } from '../../core/models';

@Component({
  selector: 'app-users',
  imports: [FormsModule, ReactiveFormsModule, MatTableModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCardModule],
  template: `
    <h1>Usuarios</h1>
    <mat-card class="new"><mat-card-content>
      <h3>Nuevo usuario</h3>
      <form [formGroup]="form" (ngSubmit)="create()" class="row">
        <mat-form-field><mat-label>Nombre</mat-label><input matInput formControlName="fullName" /></mat-form-field>
        <mat-form-field><mat-label>Email</mat-label><input matInput type="email" formControlName="email" /></mat-form-field>
        <mat-form-field><mat-label>Contraseña</mat-label><input matInput type="password" formControlName="password" autocomplete="new-password" />
          <mat-hint>Mínimo 8 caracteres, con mayúscula, minúscula y número</mat-hint></mat-form-field>
        <mat-form-field><mat-label>Rol</mat-label>
          <mat-select formControlName="role">@for (r of roles; track r) { <mat-option [value]="r">{{ labels[r] }}</mat-option> }</mat-select>
        </mat-form-field>
        <button mat-flat-button type="submit" [disabled]="form.invalid">Crear</button>
      </form>
    </mat-card-content></mat-card>

    <div class="table-wrap">
      <table mat-table [dataSource]="users()">
        <ng-container matColumnDef="name"><th mat-header-cell *matHeaderCellDef>Nombre</th><td mat-cell *matCellDef="let u">{{ u.fullName }}</td></ng-container>
        <ng-container matColumnDef="email"><th mat-header-cell *matHeaderCellDef>Email</th><td mat-cell *matCellDef="let u">{{ u.email }}</td></ng-container>
        <ng-container matColumnDef="role"><th mat-header-cell *matHeaderCellDef>Rol</th>
          <td mat-cell *matCellDef="let u">
            <mat-select [value]="u.roles[0]" (selectionChange)="changeRole(u, $event.value)" class="role-select" aria-label="Rol">
              @for (r of roles; track r) { <mat-option [value]="r">{{ labels[r] }}</mat-option> }
            </mat-select>
          </td></ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols"></tr>
      </table>
    </div>`,
  styles: `.new { margin-bottom: 24px; } .row { display: flex; gap: 12px; flex-wrap: wrap; align-items: baseline; } .role-select { width: 160px; }`
})
export class UsersComponent {
  private api = inject(ApiService);
  private snack = inject(MatSnackBar);
  users = signal<User[]>([]);
  roles: Role[] = ['Admin', 'Vendedor', 'Deposito'];
  labels = ROLE_LABELS;
  cols = ['name', 'email', 'role'];

  form = inject(FormBuilder).nonNullable.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['Vendedor' as Role]
  });

  constructor() { this.load(); }

  load() { this.api.users().subscribe(u => this.users.set(u)); }

  create() {
    const { email, fullName, password, role } = this.form.getRawValue();
    this.api.createUser(email, fullName, password, role).subscribe(() => {
      this.form.reset({ role: 'Vendedor' });
      this.snack.open('Usuario creado.', undefined, { duration: 3000 });
      this.load();
    });
  }

  changeRole(user: User, role: Role) {
    this.api.updateUserRole(user.id, role).subscribe({
      next: () => this.snack.open('Rol actualizado.', undefined, { duration: 3000 }),
      error: () => this.load()
    });
  }
}
