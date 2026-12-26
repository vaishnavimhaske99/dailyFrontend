
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { MainLayoutComponent } from './layout/main-layout/main-layout.component';

import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AdGeneratorComponent } from './pages/ad-generator/ad-generator.component';
import { CampaignsComponent } from './pages/campaigns/campaigns.component';
import { HistoryComponent } from './pages/history/history.component';
import { TemplatesComponent } from './pages/templates/templates.component';
import { SettingsComponent } from './pages/settings/settings.component';

import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';

const isLoggedIn = (): boolean => {
  return !!localStorage.getItem('user');
};

const routes: Routes = [

  {
    path: '',
    redirectTo: isLoggedIn() ? 'dashboard' : 'register',
    pathMatch: 'full'
  },

  {
    path: 'register',
    component: RegisterComponent
  },

  {
    path: 'login',
    component: LoginComponent
  },

  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [() => isLoggedIn()],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'ad-generator', component: AdGeneratorComponent },
      { path: 'campaigns', component: CampaignsComponent },
      { path: 'templates', component: TemplatesComponent },
      { path: 'history', component: HistoryComponent },
      { path: 'settings', component: SettingsComponent }
    ]
  },

  { path: '**', redirectTo: '' }

];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
