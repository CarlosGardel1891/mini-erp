import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { ShellComponent } from './layout/shell.component';
import { LoginComponent } from './pages/login/login.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, title: 'Ingresar · Mini ERP' },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: '', title: 'Inicio · Mini ERP', loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'productos', title: 'Inventario · Mini ERP', loadComponent: () => import('./pages/products/products.component').then(m => m.ProductsComponent) },
      { path: 'clientes', title: 'Clientes · Mini ERP', data: { roles: ['Admin', 'Vendedor'] }, loadComponent: () => import('./pages/customers/customers.component').then(m => m.CustomersComponent) },
      { path: 'pedidos', title: 'Pedidos · Mini ERP', loadComponent: () => import('./pages/orders/orders.component').then(m => m.OrdersComponent) },
      { path: 'pedidos/nuevo', title: 'Nuevo pedido · Mini ERP', data: { roles: ['Admin', 'Vendedor'] }, loadComponent: () => import('./pages/orders/order-new.component').then(m => m.OrderNewComponent) },
      { path: 'pedidos/:id', title: 'Pedido · Mini ERP', loadComponent: () => import('./pages/orders/order-detail.component').then(m => m.OrderDetailComponent) },
      { path: 'facturas', title: 'Facturas · Mini ERP', data: { roles: ['Admin', 'Vendedor'] }, loadComponent: () => import('./pages/invoices/invoices.component').then(m => m.InvoicesComponent) },
      { path: 'usuarios', title: 'Usuarios · Mini ERP', data: { roles: ['Admin'] }, loadComponent: () => import('./pages/users/users.component').then(m => m.UsersComponent) }
    ]
  },
  { path: '**', redirectTo: '' }
];
