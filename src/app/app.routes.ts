import { Routes } from '@angular/router';
import { DashboardPageComponent } from './dashboard-page/dashboard-page.component';
import {TransactionPageComponent} from './transaction-page/transaction-page.component';

export const routes: Routes = [
    {
        path:'',
        component: DashboardPageComponent,
        title: 'Dashboard Page'
    },
    {
        path:'transaction',
        component: TransactionPageComponent,
        title:'Transaction Component'

    }
];
