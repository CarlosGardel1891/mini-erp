import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../core/auth.service';
import { Role } from '../core/models';
import { LabelPipe } from '../shared/labels.pipe';

interface NavItem { path: string; label: string; icon: string; roles: Role[]; }

const NAV: NavItem[] = [
  { path: '/', label: 'Inicio', icon: 'dashboard', roles: [] },
  { path: '/productos', label: 'Inventario', icon: 'inventory_2', roles: [] },
  { path: '/clientes', label: 'Clientes', icon: 'groups', roles: ['Admin', 'Vendedor'] },
  { path: '/pedidos', label: 'Pedidos', icon: 'receipt_long', roles: [] },
  { path: '/facturas', label: 'Facturas', icon: 'request_quote', roles: ['Admin', 'Vendedor'] },
  { path: '/usuarios', label: 'Usuarios', icon: 'manage_accounts', roles: ['Admin'] }
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatToolbarModule, MatListModule, MatIconModule, MatButtonModule, LabelPipe],
  template: `
    <mat-sidenav-container class="container">
      <mat-sidenav #drawer [mode]="isMobile() ? 'over' : 'side'" [opened]="!isMobile()" class="sidenav">
        <div class="brand"><mat-icon>storefront</mat-icon> Mini ERP</div>
        <mat-nav-list>
          @for (item of nav(); track item.path) {
            <a mat-list-item [routerLink]="item.path" routerLinkActive="active"
               [routerLinkActiveOptions]="{ exact: item.path === '/' }"
               (click)="isMobile() && drawer.close()">
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle>{{ item.label }}</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>
      <mat-sidenav-content>
        <mat-toolbar class="toolbar">
          @if (isMobile()) {
            <button mat-icon-button (click)="drawer.toggle()" aria-label="Menú"><mat-icon>menu</mat-icon></button>
          }
          <span class="spacer"></span>
          @if (auth.user(); as user) {
            <span class="user">{{ user.fullName }} · {{ user.roles[0] | label:'role' }}</span>
          }
          <button mat-icon-button (click)="auth.logout()" aria-label="Cerrar sesión" title="Cerrar sesión"><mat-icon>logout</mat-icon></button>
        </mat-toolbar>
        <main class="content"><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>`,
  styles: `
    .container { height: 100vh; }
    .sidenav { width: 230px; }
    .brand { display: flex; align-items: center; gap: 8px; font-size: 20px; font-weight: 500; padding: 20px 16px; }
    .active { background: var(--mat-sys-secondary-container); }
    .toolbar { position: sticky; top: 0; z-index: 2; background: var(--mat-sys-surface-container); }
    .spacer { flex: 1; }
    .user { font-size: 14px; margin-right: 8px; }
    .content { padding: 24px; max-width: 1200px; }
    @media (max-width: 600px) { .content { padding: 12px; } .user { display: none; } }`
})
export class ShellComponent {
  auth = inject(AuthService);
  isMobile = toSignal(inject(BreakpointObserver).observe('(max-width: 800px)').pipe(map(r => r.matches)), { initialValue: false });
  nav = computed(() => { this.auth.user(); return NAV.filter(n => this.auth.hasRole(...n.roles)); });
}
