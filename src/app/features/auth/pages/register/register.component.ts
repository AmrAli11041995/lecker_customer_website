import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ToastService } from '../../../../shared/services/toast.service';
import { CustomerService } from '../../services/customer.service';
import { LanguageSelectorComponent } from '../../../../shared/components/language-selector/language-selector.component';
import { ApiResponse } from '../../../../shared/models/apiResponse.model';
import { apiErrorMessage, apiErrors } from '../../../../shared/utils/api.utils';

/** Phone: optional leading +, then 6-20 digits/spaces/dashes/brackets/slashes, at least 6 digits (L-24). */
const PHONE_PATTERN = /^\+?[0-9\s\-()/]{6,20}$/;
/** Tax ID / VAT number: 5-20 letters, digits, spaces, dashes, dots or slashes, e.g. DE123456789 or 12/345/67890 (L-24). */
const TAX_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s\-./]{3,18}[A-Za-z0-9]$/;
/** The file is optional (M-10). When given: PDF or image, at most 5 MB. */
const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const ALLOWED_FILE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-register',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslateModule, LanguageSelectorComponent],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss'
})
export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  submitted = false;
  isSubmitting = false;
  selectedFile: File | null = null;
  fileError: string | null = null;
  /** Validation messages from the API, all of them (H-28). */
  serverErrors: string[] = [];
  /** Set after a successful registration: the account now waits for approval (POR-2). */
  registered = false;
  readonly acceptedFileTypes = ALLOWED_FILE_EXTENSIONS.join(',');

  constructor(
    private fb: FormBuilder,
    private translate: TranslateService,
    private customerService: CustomerService,
    private toastService: ToastService) { }

  ngOnInit() {
    this.registerForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN), this.minDigits(6)]],
      companyName: ['', [Validators.required, Validators.maxLength(200)]],
      taxId: ['', [Validators.required, Validators.pattern(TAX_ID_PATTERN)]],
    });
  }

  private minDigits(min: number) {
    return (control: any) => {
      const digits = String(control.value ?? '').replace(/\D/g, '');
      return control.value && digits.length < min ? { minDigits: true } : null;
    };
  }

  showError(field: string, error: string): boolean {
    const control = this.registerForm.get(field);
    return !!control && (this.submitted || control.touched) && control.hasError(error);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    this.fileError = null;
    this.selectedFile = null;
    if (!file) {
      return;
    }
    const name = file.name.toLowerCase();
    const typeOk = ALLOWED_FILE_TYPES.includes(file.type) || ALLOWED_FILE_EXTENSIONS.some(ext => name.endsWith(ext));
    if (!typeOk) {
      this.fileError = this.translate.instant('REGISTER.ERROR.FILE_TYPE');
      input.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      this.fileError = this.translate.instant('REGISTER.ERROR.FILE_SIZE');
      input.value = '';
      return;
    }
    this.selectedFile = file;
  }

  removeFile(input: HTMLInputElement): void {
    this.selectedFile = null;
    this.fileError = null;
    input.value = '';
  }

  onSubmit() {
    this.submitted = true;
    this.serverErrors = [];
    if (this.registerForm.invalid || this.fileError) {
      this.registerForm.markAllAsTouched();
      return;
    }
    if (this.isSubmitting) {
      return;
    }
    this.isSubmitting = true;

    this.customerService.createCustomer(this.prepareFormData()).subscribe({
      next: (res: ApiResponse<string>) => {
        this.isSubmitting = false;
        if (res.status === true) {
          // The account is created but must be approved before the customer can log in.
          this.registered = true;
          this.toastService.showSuccess(this.translate.instant('REGISTER.REGISTRATION_RECEIVED'));
        } else {
          this.serverErrors = apiErrors(res);
          this.toastService.showError(apiErrorMessage(res, this.translate.instant('REGISTER.ERROR.FAILED')));
        }
      },
      error: (err) => {
        // The interceptor already showed a toast; keep the details on the page.
        this.isSubmitting = false;
        this.serverErrors = apiErrors(err?.error);
      }
    });
  }

  prepareFormData(): FormData {
    const v = this.registerForm.value;
    const formData = new FormData();
    formData.append('firstName', (v.firstName ?? '').trim());
    formData.append('lastName', (v.lastName ?? '').trim());
    formData.append('email', (v.email ?? '').trim());
    formData.append('phoneNumber', (v.phone ?? '').trim());
    formData.append('companyName', (v.companyName ?? '').trim());
    formData.append('taxID', (v.taxId ?? '').trim());
    // The file is optional (M-10): only sent when the customer picked one.
    if (this.selectedFile) {
      formData.append('customerFile', this.selectedFile);
    }
    return formData;
  }
}
