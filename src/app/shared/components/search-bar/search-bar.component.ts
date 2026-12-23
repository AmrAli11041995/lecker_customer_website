import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Category } from '../../../features/products/models/product.model';

@Component({
  selector: 'app-search-bar',
  imports: [CommonModule, FormsModule, TranslateModule],
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.scss'
})
export class SearchBarComponent implements OnInit, OnDestroy {
  @Input() searchQuery: string = '';
  @Input() sortBy: string = 'All';
  @Input() resultsCount: number = 0;
  
  @Output() searchChange = new EventEmitter<string>();
  @Output() sortChange = new EventEmitter<string>();
  @Output() categoryChange = new EventEmitter<Category>();

  selectedCategory: Category;
  private searchSubject = new Subject<string>();
  private searchSubscription!: Subscription;

  constructor() {
    this.selectedCategory = {} as Category;
  }
  
  ngOnInit() {
    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(query => {
      this.searchChange.emit(query);
    });
  }

  ngOnDestroy() {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }

  sortOptions = [
    { value: 'All', label: 'SEARCH_BAR.SORT.ALL' },
    { value: 'Latest', label: 'SEARCH_BAR.SORT.LATEST' },
    { value: 'Price Low to High', label: 'SEARCH_BAR.SORT.PRICE_LOW_HIGH' },
    { value: 'Price High to Low', label: 'SEARCH_BAR.SORT.PRICE_HIGH_LOW' },
    { value: 'Rating', label: 'SEARCH_BAR.SORT.RATING' },
    { value: 'Name A-Z', label: 'SEARCH_BAR.SORT.NAME_AZ' },
    { value: 'Name Z-A', label: 'SEARCH_BAR.SORT.NAME_ZA' }
  ];

  categories :Category[] = [];

  onSearchChange() {
    this.searchSubject.next(this.searchQuery);
        // this.searchChange.emit(this.searchQuery);
  }

  onSortChange() {
    this.sortChange.emit(this.sortBy);
  }

  onCategoryChange() {
    this.categoryChange.emit(this.selectedCategory);
  }
}
