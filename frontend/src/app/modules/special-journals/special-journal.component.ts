import { Component,OnInit } from '@angular/core';
import { FormBuilder,Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { SpecialJournalService } from './special-journal.service';
import { ClientService } from '../clients/client.service';
import { ForexService } from '../forex/forex.service';
@Component({selector:'app-special-journal',templateUrl:'./special-journal.component.html'})
export class SpecialJournalComponent implements OnInit {
  partyType='CUSTOMER';rows:any[]=[];clients:any[]=[];forexRates:any[]=[];error='';success='';
  localCurrency=this.auth.currentUserValue?.localCurrency||'PHP';reportCurrency=this.auth.currentUserValue?.reportCurrency||'USD';
  customerTypes=[['SALES_CREDIT','Sales on Credit'],['CASH_SALES','Cash Sales'],['COLLECTIONS','Collections'],['ADJUSTMENTS','Adjustments']];
  vendorTypes=[['PURCHASE_ACCOUNT','Purchase on Account'],['CASH_PURCHASE','Cash Purchase'],['DISBURSEMENTS','Disbursements'],['ADJUSTMENTS','Adjustments']];
  form=this.fb.group({partyType:['CUSTOMER'],transactionType:['SALES_CREDIT',Validators.required],transactionDate:[new Date().toISOString().slice(0,10),Validators.required],clientId:[null,Validators.required],referenceNumber:['',Validators.required],currency:[this.localCurrency,Validators.required],forexRateId:[null],amount:[0,[Validators.required,Validators.min(0)]],description:['']});
  constructor(private fb:FormBuilder,private auth:AuthService,private service:SpecialJournalService,private clientService:ClientService,private forex:ForexService){}
  ngOnInit(){this.load();this.forex.list().subscribe(r=>this.forexRates=r.data.filter((x:any)=>x.active));}
  get types(){return this.partyType==='CUSTOMER'?this.customerTypes:this.vendorTypes;}
  switchType(type:string){this.partyType=type;this.form.patchValue({partyType:type,transactionType:type==='CUSTOMER'?'SALES_CREDIT':'PURCHASE_ACCOUNT',clientId:null,referenceNumber:'',amount:0,description:''});this.load();}
  load(){this.service.list(this.partyType).subscribe({next:r=>this.rows=r.data,error:e=>this.error=e.error?.error||'Unable to load transactions'});this.clientService.list(this.partyType).subscribe(r=>this.clients=r.data.filter((x:any)=>x.active));}
  save(){if(this.form.invalid)return;this.error='';this.service.create(this.form.value).subscribe({next:()=>{this.success='Transaction recorded';this.switchType(this.partyType);},error:e=>this.error=e.error?.error||e.error?.errors?.[0]?.msg||'Unable to record transaction'});}
  remove(row:any){this.service.delete(row.id).subscribe({next:()=>this.load(),error:e=>this.error=e.error?.error||'Unable to delete transaction'});}
  label(code:string){return this.types.find(x=>x[0]===code)?.[1]||code;}
}
