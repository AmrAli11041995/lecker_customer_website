import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { FilterOptions, Category } from '../../../features/products/models/product.model';
import { ProductTagsService } from '../../../features/products/services/ProductTags.service';
import { HomeService } from '../../../features/home/services/home.service';

/** Upper end of the price slider. */
export const PRICE_SLIDER_MAX = 2000;

export interface SidebarQuery {
  minPrice: number | null;
  maxPrice: number | null;
  categoryIds: number[];
  tags: string[];
  rates: number[];
}

@Component({
  selector: 'app-filter-sidebar',
  imports: [CommonModule, FormsModule, TranslateModule],
  templateUrl: './filter-sidebar.component.html',
  styleUrl: './filter-sidebar.component.scss'
})
export class FilterSidebarComponent implements OnInit {
  @Input() isOpen: boolean = false;
  @Output() filterChange = new EventEmitter<any>();
  @Output() applyFilterChange = new EventEmitter<void>();
  @Output() toggleSidebar = new EventEmitter<void>();

  readonly priceSliderMax = PRICE_SLIDER_MAX;

  // Real categories and tags come from the API; nothing is pre-selected.
  filterOptions: FilterOptions = {
    categories: [],
    priceRange: { min: 0, max: PRICE_SLIDER_MAX, currentMin: 0, currentMax: PRICE_SLIDER_MAX },
    ratings: [5, 4, 3, 2, 1].map(value => ({ value, label: value.toFixed(1), isSelected: false })),
    tags: []
  };
  /** [min, max] of the price slider. The full range means "no price filter" (L-26). */
  rangeValues: number[] = [0, PRICE_SLIDER_MAX];

  isCollapsed = {
    categories: false,
    price: false,
    rating: false,
    tags: false,
    saleProducts: false
  };

  constructor(
    private productTagsService: ProductTagsService,
    private homeService: HomeService,
  ) { }

  ngOnInit() {
    this.getTags();
    this.getCategories();
  }

  toggleCollapse(section: string) {
    this.isCollapsed[section as keyof typeof this.isCollapsed] = !this.isCollapsed[section as keyof typeof this.isCollapsed];
  }

  onCategoryChange(category: Category) {
    category.isSelected = !category.isSelected;
    this.emitFilterChange();
  }

  /** Read the slider values as numbers (they can arrive as strings) and keep min <= max. */
  onPriceInput(index: 0 | 1, event: Event) {
    const value = Number((event.target as HTMLInputElement).value);
    this.rangeValues[index] = Number.isFinite(value) ? value : (index === 0 ? 0 : PRICE_SLIDER_MAX);
    this.onPriceRangeChange();
  }

  onPriceRangeChange() {
    let [min, max] = this.rangeValues.map(v => Number(v));
    if (min > max) {
      [min, max] = [max, min];
    }
    this.rangeValues = [min, max];
    this.filterOptions.priceRange = { min, max, currentMin: min, currentMax: max };
    this.emitFilterChange();
  }

  onRatingChange(rating: any) {
    rating.isSelected = !rating.isSelected;
    this.emitFilterChange();
  }

  onTagChange(tag: any) {
    tag.isSelected = !tag.isSelected;
    this.emitFilterChange();
  }

  onFilterClick() {
    this.filterChange.emit(this.filterOptions);
    this.applyFilterChange.emit();
  }

  onResetFilterClick() {
    this.filterOptions.categories.forEach(c => c.isSelected = false);
    this.rangeValues = [0, PRICE_SLIDER_MAX];
    this.filterOptions.priceRange = { min: 0, max: PRICE_SLIDER_MAX, currentMin: 0, currentMax: PRICE_SLIDER_MAX };
    this.filterOptions.ratings.forEach(r => r.isSelected = false);
    this.filterOptions.tags.forEach(t => t.isSelected = false);
    this.filterChange.emit(this.filterOptions);
    this.applyFilterChange.emit();
  }

  /** The filter part of the product list query. Price bounds are only sent when narrowed. */
  getQuery(): SidebarQuery {
    const [min, max] = this.rangeValues.map(v => Math.round(Number(v)));
    return {
      minPrice: min > 0 ? min : null,
      maxPrice: max < PRICE_SLIDER_MAX ? max : null,
      categoryIds: this.filterOptions.categories.filter(x => x.isSelected).map(x => x.id),
      tags: this.filterOptions.tags.filter(x => x.isSelected).map(tag => tag.name),
      rates: this.filterOptions.ratings.filter(x => x.isSelected).map(r => r.value)
    };
  }

  private emitFilterChange() {
    this.filterChange.emit(this.filterOptions);
  }

  getTags() {
    this.productTagsService.GetTags().subscribe((res) => {
      const tags: any[] = Array.isArray(res?.data) ? res.data : [];
      this.filterOptions.tags = tags
        .filter(tag => typeof tag === 'string' && tag.trim().length > 0)
        .map((tag: string) => ({ name: tag, isSelected: false }));
    });
  }

  getCategories() {
    this.homeService.GetCategories({
      pageNumber: 1,
      pageSize: 100,
    }).subscribe((res) => {
      const items: any[] = Array.isArray(res?.entities?.items) ? res.entities.items : [];
      this.filterOptions.categories = items.map((category: any) => ({
        name: category.name,
        isSelected: false,
        id: category.id,
        count: 0
      }));
    });
  }
}
