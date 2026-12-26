
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AdGeneratorComponent } from './pages/ad-generator/ad-generator.component';
import { HistoryComponent } from './pages/history/history.component';
import { CampaignsComponent } from './pages/campaigns/campaigns.component';
import { TemplatesComponent } from './pages/templates/templates.component';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';

@NgModule({
  declarations: [
    AppComponent,
    DashboardComponent,
    AdGeneratorComponent,
    HistoryComponent,
    CampaignsComponent,
    TemplatesComponent,
    MainLayoutComponent,
    SettingsComponent,
    LoginComponent,
    RegisterComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    HttpClientModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
