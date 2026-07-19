import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { LedgerService } from '../services/ledger.service';
@Component({ selector: 'app-ledger', templateUrl: './ledger.component.html' })
export class LedgerComponent {
  rows: any[] = []; error = '';
  form = this.fb.group({ year: [new Date().getFullYear(), [Validators.required, Validators.min(1900)]], period: [new Date().getMonth() + 1, [Validators.required, Validators.min(1), Validators.max(12)]], bookCode: ['ACT', Validators.required], accountCode: ['', Validators.required] });
  constructor(private fb: FormBuilder, private ledger: LedgerService) {}
  generate() { if (this.form.invalid) return; const v = this.form.getRawValue(); this.ledger.getLedger(v.year!, v.period!, v.bookCode!, v.accountCode!).subscribe({ next: r => { this.rows = r.data; this.error = ''; }, error: e => this.error = e.error?.error || 'Unable to generate ledger' }); }
}
