import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { JwtHelperService } from '@auth0/angular-jwt';

export const TOKEN_STORAGE_KEY = 'token';
export const CUSTOMER_ID_STORAGE_KEY = 'employeeId';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  apiURl: string = environment.apiBaseUrlGateWay + '/User';
  private jwtHelper = new JwtHelperService();

  constructor(public httpClient: HttpClient) { }

  login(body: any): Observable<any> {
    return this.httpClient.post<any>(
      this.apiURl + '/Login', body
    );
  }

  /** Raw stored token (may be invalid). Use getValidToken() for anything security related. */
  getToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  /** The stored token if it parses as a JWT and is not expired; otherwise null. */
  getValidToken(): string | null {
    const token = this.getToken();
    return token && this.isValidJwt(token) ? token : null;
  }

  /** True only for a token that parses as a JWT and is not expired (M-41). */
  isValidJwt(token: string | null | undefined): boolean {
    if (!token || typeof token !== 'string' || token.split('.').length !== 3) {
      return false;
    }
    try {
      const payload = this.jwtHelper.decodeToken(token);
      if (!payload || typeof payload !== 'object') {
        return false;
      }
      // A token without "exp" would never expire for the helper; require one.
      if (typeof payload.exp !== 'number') {
        return false;
      }
      return !this.jwtHelper.isTokenExpired(token);
    } catch {
      return false;
    }
  }

  isLoggedIn(): boolean {
    return this.getValidToken() !== null;
  }

  /** Decoded claims of the valid token, or null. */
  getClaims(): any | null {
    const token = this.getValidToken();
    if (!token) {
      return null;
    }
    try {
      return this.jwtHelper.decodeToken(token);
    } catch {
      return null;
    }
  }

  /** Email claim of the logged-in user, or null. */
  getEmail(): string | null {
    const claims = this.getClaims();
    const email = claims?.Email ?? claims?.email
      ?? claims?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'];
    return typeof email === 'string' && email ? email : null;
  }

  saveSession(token: string, customerId: string | null | undefined): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    if (customerId) {
      localStorage.setItem(CUSTOMER_ID_STORAGE_KEY, customerId);
    } else {
      localStorage.removeItem(CUSTOMER_ID_STORAGE_KEY);
    }
  }

  /** Remove the session (token and customer id); keeps the language setting. */
  clearSession(): void {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(CUSTOMER_ID_STORAGE_KEY);
    } catch { }
  }
}
