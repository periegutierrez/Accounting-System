import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
@Injectable({providedIn:'root'})
export class MaintenanceService {
  constructor(private http: HttpClient) {}
  list(category: string): Observable<any> { return this.http.get(`${environment.apiUrl}/maintenance/${category}`); }
  create(category: string, value: any): Observable<any> { return this.http.post(`${environment.apiUrl}/maintenance/${category}`, value); }
  update(category: string, id: number, value: any): Observable<any> { return this.http.put(`${environment.apiUrl}/maintenance/${category}/${id}`, value); }
}
