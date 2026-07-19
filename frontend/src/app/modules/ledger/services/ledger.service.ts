import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class LedgerService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getLedger(year: number, period: number, bookCode: string, accountCode: string): Observable<any> {
    const params = new HttpParams().set('year', year).set('period', period)
      .set('bookCode', bookCode).set('accountCode', accountCode);
    return this.http.get(`${this.apiUrl}/ledger`, { params });
  }

  getTrialBalance(asOfDate?: string): Observable<any> {
    let params = new HttpParams();
    if (asOfDate) {
      params = params.set('asOfDate', asOfDate);
    }
    return this.http.get(`${this.apiUrl}/ledger/trial-balance`, { params });
  }

  getAccountSummary(): Observable<any> {
    return this.http.get(`${this.apiUrl}/ledger/summary`);
  }
}
