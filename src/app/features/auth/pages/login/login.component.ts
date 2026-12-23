import { Component, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth.service';
import { LanguageSelectorComponent } from '../../../../shared/components/language-selector/language-selector.component';
import { CustomerService, CUSTOMER_STATUS_APPROVED } from '../../services/customer.service';
import { apiErrorMessage } from '../../../../shared/utils/api.utils';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslateModule, LanguageSelectorComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  showPassword: boolean = false;
  submitted = false;
  isSubmitting = false;
  /** Message shown on the page (H-28): API reason, pending approval, ... */
  errorMessage: string | null = null;
  /** Shown after registering (POR-2 message). */
  infoMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private translate: TranslateService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private customerService: CustomerService
  ) { }

  ngOnInit() {
    this.loginForm = this.fb.group({
      email: [null, [Validators.required, Validators.email]],
      password: [null, [Validators.required]],
    });
    if (this.route.snapshot.queryParamMap.get('registered')) {
      this.infoMessage = this.translate.instant('REGISTER.PENDING_APPROVAL');
    }
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  private fail(message: string) {
    this.isSubmitting = false;
    this.errorMessage = message;
  }

  onSubmit() {
    this.submitted = true;
    this.errorMessage = null;
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    if (this.isSubmitting) {
      return;
    }
    this.isSubmitting = true;
    const email: string = (this.loginForm.value.email ?? '').trim();

    this.authService.login({ email, password: this.loginForm.value.password }).subscribe({
      next: (res) => {
        // K6: wrong password / unknown email -> 401, inactive or unapproved -> 403, with a message.
        if (res?.status !== true) {
          this.fail(apiErrorMessage(res, this.translate.instant('LOGIN.FAILED')));
          return;
        }
        const token: string = res.data;
        if (!this.authService.isValidJwt(token)) {
          this.fail(this.translate.instant('LOGIN.FAILED'));
          return;
        }
        this.loadCustomerAndFinish(email, token);
      },
      error: (err) => {
        // The interceptor already showed a toast; keep the reason on the page too.
        this.fail(apiErrorMessage(err?.error, this.translate.instant('LOGIN.FAILED')));
      }
    });
  }

  /** The portal is for customers: find this user's customer record and check it is approved. */
  private loadCustomerAndFinish(email: string, token: string) {
    this.customerService.getCustomerByEmail(email, token).subscribe({
      next: (customerRes) => {
        const customer = customerRes?.status === true ? customerRes.data : null;
        if (!customer || (customer.email && String(customer.email).toLowerCase() !== email.toLowerCase())) {
          this.fail(this.translate.instant('LOGIN.NO_CUSTOMER_ACCOUNT'));
          return;
        }
        if (customer.statusId != null && customer.statusId !== CUSTOMER_STATUS_APPROVED) {
          this.fail(this.translate.instant('LOGIN.NOT_APPROVED'));
          return;
        }
        this.authService.saveSession(token, customer.id);
        this.isSubmitting = false;
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const target = returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('/auth') ? returnUrl : '/home';
        this.router.navigateByUrl(target);
      },
      error: (err) => {
        this.fail(apiErrorMessage(err?.error, this.translate.instant('LOGIN.FAILED')));
      }
    });
  }
}
