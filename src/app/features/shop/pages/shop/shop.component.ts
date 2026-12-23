import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, Subscription } from 'rxjs';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HeroBannerComponent } from '../../../../shared/components/hero-banner/hero-banner.component';
import { SearchBarComponent } from '../../../../shared/components/search-bar/search-bar.component';
import { FilterSidebarComponent } from '../../../../shared/components/filter-sidebar/filter-sidebar.component';
import { ProductCardComponent } from '../../../../shared/components/product-card/product-card.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ProductModalComponent } from '../../../../shared/components/product-modal/product-modal.component';
import { DataService } from '../../../../shared/services/data.service';
import { CartService } from '../../../cart/services/cart.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { WishlistService } from '../../../../shared/services/wishlist.service';
import { QuantityNoticeService } from '../../../../shared/services/quantity-notice.service';
import { Product, SearchOptions, Category } from '../../../products/models/product.model';
import { ProductService } from '../../../products/services/product.service';
import { apiErrorMessage, toPagedResult } from '../../../../shared/utils/api.utils';
import { hasDisplayName } from '../../../../shared/utils/product.utils';

export enum SortByEnum {
  Latest = 1,
  HighPrice = 2,
  LowPrice = 3,
  Rate = 4,
  NameFromAtoZ = 5,
  NameFromZtoA = 6
}

const SORT_MAP: { [label: string]: SortByEnum | null } = {
  'All': null,
  'Latest': SortByEnum.Latest,
  'Price Low to High': SortByEnum.LowPrice,
  'Price High to Low': SortByEnum.HighPrice,
  'Rating': SortByEnum.Rate,
  'Name A-Z': SortByEnum.NameFromAtoZ,
  'Name Z-A': SortByEnum.NameFromZtoA
};

/** Page size of the shop grid (the API default per K4). */
const PAGE_SIZE = 12;

@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [
    CommonModule,
    HeroBannerComponent,
    SearchBarComponent,
    FilterSidebarComponent,
    ProductCardComponent,
    PaginationComponent,
    ProductModalComponent,
    TranslateModule
  ],
  templateUrl: './shop.component.html',
  styleUrl: './shop.component.scss'
})
export class ShopComponent implements OnInit, OnDestroy {
  @ViewChild('filterSidebar') filterSidebar?: FilterSidebarComponent;
  /** Products of the current page, as returned by the server (server-side paging, M-29). */
  products: Product[] = [];
  searchOptions: SearchOptions = { query: '', sortBy: 'All', resultsCount: 0 };
  currentPage = 1;
  totalPages = 1;
  itemsPerPage = PAGE_SIZE;
  isFilterSidebarOpen = true; // Open by default on desktop
  selectedCategoryId: number | null = null;

  // Modal state
  selectedProduct: Product | null = null;
  isModalOpen = false;

  private topSellerProductId: string | number | null = null;
  private loadSub?: Subscription;
  private destroy$ = new Subject<void>();
  private resizeListener = () => this.handleResponsiveSidebar();

  constructor(
    private dataService: DataService,
    private productService: ProductService,
    private cartService: CartService,
    private toastService: ToastService,
    private wishlist: WishlistService,
    private quantityNotice: QuantityNoticeService,
    private translate: TranslateService
  ) { }

  ngOnInit() {
    // "Shop now" on a top seller opens the shop filtered to that product.
    if (this.dataService.selectedTopSellerProduct) {
      this.topSellerProductId = this.dataService.selectedTopSellerProduct.id;
      this.dataService.selectedTopSellerProduct = null;
    }
    this.loadPage(1);
    this.handleResponsiveSidebar();
    window.addEventListener('resize', this.resizeListener);
  }

  ngOnDestroy() {
    window.removeEventListener('resize', this.resizeListener);
    this.loadSub?.unsubscribe();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private handleResponsiveSidebar() {
    this.isFilterSidebarOpen = window.innerWidth > 768;
  }

  /** One query for every list request: search, sort, sidebar filters and the page. */
  private buildQuery(page: number): any {
    const sidebar = this.filterSidebar?.getQuery();
    const categoryIds = sidebar?.categoryIds?.length
      ? sidebar.categoryIds
      : (this.selectedCategoryId != null ? [this.selectedCategoryId] : []);
    return {
      pageNumber: page,
      pageSize: this.itemsPerPage,
      productId: this.topSellerProductId,
      searchTerm: this.searchOptions.query?.trim() || null,
      minPrice: sidebar?.minPrice ?? null,
      maxPrice: sidebar?.maxPrice ?? null,
      categoryIds,
      tags: sidebar?.tags ?? [],
      rates: sidebar?.rates ?? [],
      sortBy: SORT_MAP[this.searchOptions.sortBy ?? 'All'] ?? null
    };
  }

  loadPage(page: number) {
    const requestedPage = Math.max(1, page);
    const query = this.buildQuery(requestedPage);
    this.loadSub?.unsubscribe();
    this.loadSub = this.productService.GetProducts(query).subscribe({
      next: (response) => {
        if (response?.status === false) {
          this.toastService.showError(apiErrorMessage(response, this.translate.instant('ERRORS.LOAD_PRODUCTS')));
          return;
        }
        const paged = toPagedResult<Product>(response?.data, requestedPage, this.itemsPerPage);
        // L-31: a product without a name is not shown.
        this.products = paged.items.filter(p => hasDisplayName(p));
        this.currentPage = paged.currentPage;
        this.totalPages = paged.totalPages;
        this.searchOptions.resultsCount = paged.totalCount;
      }
      // HTTP errors are shown once by the error interceptor.
    });
  }

  onSearchChange(query: string) {
    this.searchOptions.query = query;
    this.topSellerProductId = null;
    this.loadPage(1);
  }

  onSortChange(sortBy: string) {
    this.searchOptions.sortBy = sortBy;
    this.loadPage(1);
  }

  onCategoryChange(category: Category) {
    this.selectedCategoryId = category && category.id != null ? category.id : null;
    this.topSellerProductId = null;
    this.loadPage(1);
  }

  onAddToCart(product: Product, quantity?: number) {
    if (!product.isInStock) {
      this.toastService.showError(this.translate.instant('PRODUCT.OUT_OF_STOCK_MESSAGE'));
      return;
    }

    const result = this.cartService.addItem(product, quantity);
    this.toastService.showSuccess(this.translate.instant('PRODUCT.ADDED_TO_CART', { name: product.name, quantity: result.quantity }));
    if (result.adjusted === 'max') {
      this.quantityNotice.notify(result, product.name);
    }
  }

  onAddToWishlist(_product: Product) {
    // The product card toggles the wishlist itself.
  }

  onViewProduct(product: Product) {
    this.selectedProduct = product;
    this.isModalOpen = true;
  }

  onPageChange(page: number) {
    this.loadPage(page);
  }

  onFilterChange(_filters: any) {
    // Filters are applied with the "Apply" button.
  }

  onApplyFilters() {
    this.topSellerProductId = null;
    this.loadPage(1);
  }

  onToggleFilterSidebar() {
    this.isFilterSidebarOpen = !this.isFilterSidebarOpen;
  }

  // Modal methods
  onCloseModal() {
    this.isModalOpen = false;
    this.selectedProduct = null;
  }

  onModalAddToCart(product: Product) {
    this.onAddToCart(product, product.orderedQuantity);
    this.onCloseModal();
  }

  onModalAddToWishlist(product: Product) {
    if (!this.wishlist.isInWishlist(product.id)) {
      this.wishlist.add(product);
      this.toastService.showSuccess(this.translate.instant('PRODUCT.WISHLIST.ADDED', { name: product.name }));
    }
  }
}
