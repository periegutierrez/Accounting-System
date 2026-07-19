import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { BudgetingRoutingModule } from './budgeting-routing.module';
import { BudgetListComponent } from './components/budget-list.component';

@NgModule({
  declarations: [BudgetListComponent],
  imports: [
    CommonModule,
    BudgetingRoutingModule,
    ReactiveFormsModule,
    FormsModule
  ]
})
export class BudgetingModule { }
