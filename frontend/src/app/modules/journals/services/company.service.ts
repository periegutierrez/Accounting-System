import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Company {
  id: number;
  companyCode: string;
  companyName: string;
  role: string;
}

export interface BookCode {
  id: number;
  company_id: number;
  book_code: string;
  book_name: string;
  description?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CompanyService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getUserCompanies(): Observable<{ data: Company[] }> {
    return this.http.get<{ data: Company[] }>(`${this.apiUrl}/companies/my-companies`);
  }

  getCompanyBookCodes(): Observable<{ data: BookCode[] }> {
    return this.http.get<{ data: BookCode[] }>(`${this.apiUrl}/companies/book-codes`);
  }

  createBookCode(bookCode: string, bookName: string, description?: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/companies/book-codes`, {
      bookCode,
      bookName,
      description
    });
  }
}
