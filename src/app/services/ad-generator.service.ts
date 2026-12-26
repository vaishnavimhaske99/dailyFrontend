import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdGeneratorService {

  private apiUrl = 'http://localhost:8080/api/ads';

  constructor(private http: HttpClient) {}

  generateAd(data: any): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/generate`,
      data
    );
  }
}