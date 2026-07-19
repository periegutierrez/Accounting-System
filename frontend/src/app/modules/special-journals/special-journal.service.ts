import { Injectable } from '@angular/core';
import { HttpClient,HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
@Injectable({providedIn:'root'})
export class SpecialJournalService {
  constructor(private http:HttpClient){}
  list(partyType:string){return this.http.get<any>(`${environment.apiUrl}/special-journals`,{params:new HttpParams().set('partyType',partyType)});}
  create(value:any){return this.http.post<any>(`${environment.apiUrl}/special-journals`,value);}
  delete(id:number){return this.http.delete(`${environment.apiUrl}/special-journals/${id}`);}
}
