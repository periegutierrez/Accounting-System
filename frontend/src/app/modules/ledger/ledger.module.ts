import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { LedgerRoutingModule } from './ledger-routing.module';
import { LedgerComponent } from './components/ledger.component';

@NgModule({
  declarations: [LedgerComponent],
  imports: [
    CommonModule,
    LedgerRoutingModule,
    ReactiveFormsModule,
    FormsModule
  ]
})
export class LedgerModule { }
