import { Component, OnInit, Output, EventEmitter, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { BillingInfo } from '../../models/checkout.model';
import { CheckoutService } from '../../services/checkout.service';

/** Countries the shop delivers to; the value sent to the API is the English name. */
export const SHIPPING_COUNTRIES: { value: string; labelKey: string }[] = [
  { value: 'Germany', labelKey: 'COUNTRIES.DE' },
  { value: 'Austria', labelKey: 'COUNTRIES.AT' },
  { value: 'Switzerland', labelKey: 'COUNTRIES.CH' },
  { value: 'Netherlands', labelKey: 'COUNTRIES.NL' },
  { value: 'Belgium', labelKey: 'COUNTRIES.BE' },
  { value: 'Luxembourg', labelKey: 'COUNTRIES.LU' },
  { value: 'France', labelKey: 'COUNTRIES.FR' },
  { value: 'Italy', labelKey: 'COUNTRIES.IT' },
  { value: 'Spain', labelKey: 'COUNTRIES.ES' },
  { value: 'Denmark', labelKey: 'COUNTRIES.DK' },
  { value: 'Poland', labelKey: 'COUNTRIES.PL' },
  { value: 'Czech Republic', labelKey: 'COUNTRIES.CZ' },
  { value: 'United Kingdom', labelKey: 'COUNTRIES.UK' }
];

@Component({
  selector: 'app-billing-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslateModule],
  templateUrl: './billing-form.component.html',
  styleUrl: './billing-form.component.scss'
})
export class BillingFormComponent implements OnInit, OnDestroy {
  billingForm!: FormGroup;

  @Output() billingInfoChange = new EventEmitter<BillingInfo>();

  readonly countries = SHIPPING_COUNTRIES;
  customerDetails: any;
  private sub?: Subscription;

  constructor(private fb: FormBuilder, private translate: TranslateService, private checkoutService: CheckoutService) {}

  ngOnInit(): void {
    this.initializeForm();
    this.setupFormSubscription();
    this.getUserInfo();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  private initializeForm(): void {
    this.billingForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      companyName: [''],
      streetAddress: ['', [Validators.required, Validators.minLength(5)]],
      country: ['Germany', [Validators.required]],
      // Free-text city: valid for any country (M-44).
      city: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\+?[\d\s\-\(\)\/]{6,20}$/)]],
      orderNotes: [''],
      customerId: [null]
    });
  }

  getUserInfo() {
    this.checkoutService.getUserDetails().subscribe(res => {
      if (res?.status && res.data) {
        this.customerDetails = res.data;
        this.billingForm.patchValue({
          firstName: this.customerDetails?.firstName ?? '',
          lastName: this.customerDetails?.lastName ?? '',
          email: this.customerDetails?.email ?? '',
          phone: this.customerDetails?.phoneNumber ?? '',
          companyName: this.customerDetails?.companyName ?? '',
          customerId: this.customerDetails?.id ?? null
        });
      }
    });
  }

  private setupFormSubscription(): void {
    this.sub = this.billingForm.valueChanges.subscribe(() => {
      this.billingInfoChange.emit(this.getValue());
    });
  }

  /** Current form value (always emitted, valid or not; the page checks validity on submit). */
  getValue(): BillingInfo {
    return { ...this.billingForm.getRawValue(), shipToDifferentAddress: false };
  }

  /** Validate on "Place order": shows all field errors and returns validity. */
  validate(): boolean {
    this.billingForm.markAllAsTouched();
    return this.billingForm.valid;
  }

  getFieldError(fieldName: string): string {
    const field = this.billingForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return this.translate.instant('FORM_ERRORS.REQUIRED', { field: this.getFieldLabel(fieldName) });
      }
      if (field.errors['email']) {
        return this.translate.instant('FORM_ERRORS.EMAIL');
      }
      if (field.errors['minlength']) {
        return this.translate.instant('FORM_ERRORS.MINLENGTH', { field: this.getFieldLabel(fieldName), length: field.errors['minlength'].requiredLength });
      }
      if (field.errors['maxlength']) {
        return this.translate.instant('FORM_ERRORS.MAXLENGTH', { field: this.getFieldLabel(fieldName), length: field.errors['maxlength'].requiredLength });
      }
      if (field.errors['pattern']) {
        return this.translate.instant('BILLING.ERROR.PHONE_PATTERN');
      }
    }
    return '';
  }

  private getFieldLabel(fieldName: string): string {
    const keys: { [key: string]: string } = {
      firstName: 'BILLING.FIRST_NAME',
      lastName: 'BILLING.LAST_NAME',
      companyName: 'BILLING.COMPANY_NAME',
      streetAddress: 'BILLING.STREET_ADDRESS',
      country: 'BILLING.COUNTRY',
      city: 'BILLING.CITY',
      email: 'BILLING.EMAIL',
      phone: 'BILLING.PHONE'
    };
    return keys[fieldName] ? this.translate.instant(keys[fieldName]) : fieldName;
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.billingForm.get(fieldName);
    return !!(field?.invalid && field?.touched);
  }

  onSubmit(): void {
    if (this.validate()) {
      this.billingInfoChange.emit(this.getValue());
    }
  }
}
