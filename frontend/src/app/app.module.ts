import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { JwtInterceptor } from './core/interceptors/jwt.interceptor';
import { AuthGuard } from './core/guards/auth.guard';
import { AuthService } from './core/services/auth.service';

import { NavbarComponent } from './shared/components/navbar.component';
import { LoginComponent } from './modules/auth/components/login.component';
import { DashboardComponent } from './modules/dashboard/components/dashboard.component';
import { MaintenanceComponent } from './modules/maintenance/maintenance.component';
import { SpecialJournalComponent } from './modules/special-journals/special-journal.component';
import { ClientMaintenanceComponent } from './modules/clients/client-maintenance.component';
import { WorkflowListComponent } from './modules/journals/components/workflow-list.component';
import { ForexMaintenanceComponent } from './modules/forex/forex-maintenance.component';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    LoginComponent,
    DashboardComponent
    ,MaintenanceComponent, SpecialJournalComponent, ClientMaintenanceComponent, WorkflowListComponent, ForexMaintenanceComponent
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    CommonModule
  ],
  providers: [
    AuthService,
    AuthGuard,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: JwtInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
