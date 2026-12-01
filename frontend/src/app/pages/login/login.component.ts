import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="wrap">
      <mat-card class="card">
        <mat-card-header>
          <mat-icon mat-card-avatar>storefront</mat-icon>
          <mat-card-title>Mini ERP</mat-card-title>
          <mat-card-subtitle>Ingresá con tu usuario</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" type="email" autocomplete="username" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Contraseña</mat-label>
              <input matInput formControlName="password" type="password" autocomplete="current-password" />
            </mat-form-field>
            @if (error()) { <p class="error">{{ error() }}</p> }
            <button mat-flat-button type="submit" [disabled]="form.invalid || loading()">Ingresar</button>
          </form>
          <div class="demo">
            <strong>Usuarios demo</strong> (contraseña <code>Demo1234!</code>):
            <ul>
              <li><a href="#" (click)="fill('admin@demo.uy', $event)">admin&#64;demo.uy</a>: Administrador</li>
              <li><a href="#" (click)="fill('vendedor@demo.uy', $event)">vendedor&#64;demo.uy</a>: Vendedor</li>
              <li><a href="#" (click)="fill('deposito@demo.uy', $event)">deposito&#64;demo.uy</a>: Depósito</li>
            </ul>
          </div>
        </mat-card-content>
      </mat-card>
    </div>`,
  styles: `
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 16px; box-sizing: border-box; background: var(--mat-sys-surface-container-low); }
    .card { width: 100%; max-width: 400px; }
    form { display: flex; flex-direction: column; margin-top: 16px; }
    .error { color: var(--mat-sys-error); margin: 0 0 12px; }
    .demo { margin-top: 24px; font-size: 13px; color: var(--mat-sys-on-surface-variant); }
    .demo ul { padding-left: 18px; margin: 6px 0 0; }`
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });
  loading = signal(false);
  error = signal<string | null>(null);

  fill(email: string, event: Event) {
    event.preventDefault();
    this.form.setValue({ email, password: 'Demo1234!' });
  }

  submit() {
    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(email, password).subscribe({
      next: () => this.router.navigate(['/']),
      error: () => { this.error.set('Usuario o contraseña incorrectos.'); this.loading.set(false); }
    });
  }
}
