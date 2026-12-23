import { Injectable } from "@angular/core";
import { environment } from "../../../../environments/environment.development";
import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { Observable } from "rxjs";
import { ApiResponse } from "../../../shared/models/apiResponse.model";

/** Customer status id of an approved customer. */
export const CUSTOMER_STATUS_APPROVED = 2;

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  apiURl: string = environment.apiBaseUrlGateWay + '/Order/Customer';

  constructor(public httpClient: HttpClient) { }

  createCustomer(body: any): Observable<ApiResponse<string>> {
    return this.httpClient.post<ApiResponse<string>>(
      this.apiURl + '/Create', body
    );
  }

  /**
   * The customer record for an email. `token` is sent when given (right after login,
   * before the session is stored); otherwise the auth interceptor adds the stored one.
   */
  getCustomerByEmail(email: string, token?: string): Observable<ApiResponse<any>> {
    const params = new HttpParams().set('Email', email);
    const headers = token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : undefined;
    return this.httpClient.get<ApiResponse<any>>(`${this.apiURl}/GetCustomerByEmail`, { params, headers });
  }
}
