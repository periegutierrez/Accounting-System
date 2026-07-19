import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { JournalFormComponent } from './components/journal-form.component';
import { JournalListComponent } from './components/journal-list.component';

const routes: Routes = [{path:'',component:JournalListComponent},{ path: 'new', component: JournalFormComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class JournalsRoutingModule { }
