import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MaintenanceService } from '../../core/services/maintenance.service';
@Component({selector:'app-maintenance',templateUrl:'./maintenance.component.html'})
export class MaintenanceComponent implements OnInit {
  categories = ['JOURNAL_TYPE','GL_ACCOUNT','POST_CODE','PROFIT_CENTER','COST_CENTER','INVESTMENT_CENTER','REVENUE_CENTER','SEGMENT','CAMPAIGN','EXPENSE_CATEGORIZATION','PRODUCT_GROUP'];
  category='JOURNAL_TYPE'; rows:any[]=[]; error='';
  form=this.fb.group({code:['',Validators.required],name:['',Validators.required],type:['Asset']});
  constructor(private fb:FormBuilder,private maintenance:MaintenanceService){}
  ngOnInit(){this.load();}
  load(){this.maintenance.list(this.category).subscribe({next:r=>this.rows=r.data,error:e=>this.error=e.error?.error||'Unable to load maintenance'});}
  change(){this.rows=[];this.form.reset({code:'',name:'',type:'Asset'});this.load();}
  add(){if(this.form.invalid)return;this.maintenance.create(this.category,this.form.value).subscribe({next:()=>{this.change();},error:e=>this.error=e.error?.error||e.error?.errors?.[0]?.msg||'Unable to add value'});}
  toggle(row:any){this.maintenance.update(this.category,row.id,{...row,active:!row.active}).subscribe({next:()=>this.load(),error:e=>this.error=e.error?.error||'Unable to update value'});}
  label(value:string){return value.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());}
}
