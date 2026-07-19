import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { JournalsRoutingModule } from './journals-routing.module';
import { JournalFormComponent } from './components/journal-form.component';
import { JournalListComponent } from './components/journal-list.component';

@NgModule({
  declarations: [JournalFormComponent,JournalListComponent],
  imports: [
    CommonModule,
    JournalsRoutingModule,
    ReactiveFormsModule,
    FormsModule
  ]
})
export class JournalsModule { }
