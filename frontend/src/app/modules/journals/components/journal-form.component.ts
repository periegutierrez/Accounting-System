import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AbstractControl, FormArray, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { JournalService } from '../services/journal.service';
import { MaintenanceService } from '../../../core/services/maintenance.service';
import { ForexService } from '../../forex/forex.service';

const validDateRange = (control: AbstractControl): ValidationErrors | null => {
  const start = control.get('startDate')?.value;
  const end = control.get('endDate')?.value;
  return start && end && end < start ? { invalidDateRange: true } : null;
};

@Component({ selector: 'app-journal-form', templateUrl: './journal-form.component.html' })
export class JournalFormComponent implements OnInit {
  error = ''; saving = false;
  localCurrency = this.auth.currentUserValue?.localCurrency || 'PHP';
  reportCurrency = this.auth.currentUserValue?.reportCurrency || 'USD';
  private today = new Date().toISOString().slice(0, 10);
  options: Record<string, any[]> = {};
  forexRates:any[]=[];
  form = this.fb.group({
    journalDate: [this.today, Validators.required],
    postingDate: [{value:'',disabled:true}],
    journalReference: [{ value: 'Auto-generated when saved', disabled: true }],
    journalHeader: ['', [Validators.required, Validators.maxLength(500)]],
    journalType: ['GENERAL', [Validators.required, Validators.maxLength(50)]],
    documentLink: ['', Validators.maxLength(1000)],
    preparerUsername: [{value:this.auth.currentUserValue?.name || '',disabled:true}],
    creationDate: [{value:'Populated on save',disabled:true}],
    reviewerUsername: [{value:'',disabled:true}], reviewDate: [{value:'',disabled:true}],
    approverUsername: [{value:'',disabled:true}], approveDate: [{value:'',disabled:true}],
    journalCurrency: [this.localCurrency, Validators.required],
    forexRateId: [null],
    bookCode: ['ACT', Validators.required],
    entries: this.fb.array([this.line(1), this.line(2)])
  });

  constructor(private fb: FormBuilder, private journals: JournalService,
    private router: Router, private auth: AuthService, private maintenance: MaintenanceService,private forex:ForexService) {}
  ngOnInit() {
    const categories=['JOURNAL_TYPE','GL_ACCOUNT','POST_CODE','PROFIT_CENTER','COST_CENTER','INVESTMENT_CENTER','REVENUE_CENTER','SEGMENT','CAMPAIGN','EXPENSE_CATEGORIZATION','PRODUCT_GROUP'];
    forkJoin(Object.fromEntries(categories.map(c=>[c,this.maintenance.list(c)]))).subscribe({next:(results:any)=>categories.forEach(c=>this.options[c]=(results[c].data||[]).filter((x:any)=>x.active)),error:()=>this.error='Unable to load maintenance values'});
    this.forex.list().subscribe(r=>this.forexRates=r.data.filter((x:any)=>x.active));
  }
  get entries() { return this.form.controls.entries as FormArray; }
  line(number: number) {
    return this.fb.group({
      lineNumber: [number, Validators.required], accountId: [null, Validators.required],
      postCode: ['DEBIT', Validators.required], localAmount: [0, [Validators.required, Validators.min(0)]],
      reportAmount: [0, [Validators.required, Validators.min(0)]],
      sourceReference: ['', Validators.maxLength(50)], startDate: [''], endDate: [''],
      budgetCode: ['', Validators.maxLength(50)], profitCenter:[''], costCenter:[''],
      investmentCenter:[''], revenueCenter:[''], segment:[''], campaign:[''],
      expenseCategorization:[''], productGroup:[''], description: ['']
    }, { validators: validDateRange });
  }
  addLine() { this.entries.push(this.line(this.entries.length + 1)); }
  removeLine(index: number) {
    if (this.entries.length <= 1) return;
    this.entries.removeAt(index);
    this.entries.controls.forEach((line, i) => line.get('lineNumber')?.setValue(i + 1));
  }
  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    this.journals.createJournal(this.form.getRawValue() as any).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: e => { this.error = e.error?.error || e.error?.errors?.[0]?.msg || 'Unable to save journal'; this.saving = false; }
    });
  }
}
