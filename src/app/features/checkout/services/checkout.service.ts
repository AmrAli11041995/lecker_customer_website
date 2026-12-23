import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { AuthService } from '../../auth/services/auth.service';
import { CustomerService } from '../../auth/services/customer.service';
import { ApiResponse } from '../../../shared/models/apiResponse.model';

/** K5: order create returns the new order's id and number. */
export interface OrderCreatedResult {
  id: string;
  orderNumber: string;
}

@Injectable({
  providedIn: 'root'
})
export class CheckoutService {
  apiURl: string = environment.apiBaseUrlGateWay + '/Order/Order';

  constructor(
    public httpClient: HttpClient,
    private auth: AuthService,
    private customerService: CustomerService
  ) { }

  addOrder(body: any): Observable<ApiResponse<OrderCreatedResult | string | null>> {
    return this.httpClient.post<ApiResponse<OrderCreatedResult | string | null>>(
      this.apiURl + '/Create', body
    );
  }

  /** The logged-in customer's record (from the email in the JWT). */
  getUserDetails(): Observable<ApiResponse<any> | null> {
    const email = this.auth.getEmail();
    if (!email) {
      return of(null);
    }
    return this.customerService.getCustomerByEmail(email);
  }
}
