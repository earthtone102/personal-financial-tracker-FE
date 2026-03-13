import { SelectionModel } from '@angular/cdk/collections'
import { CommonModule, JsonPipe, NgClass } from '@angular/common';
import { MatTableDataSource, MatTableModule } from '@angular/material/table'
import { LoggerService } from '../services/logger.service';
import { DataService } from '../services/data.service';
import { Filter } from '../models/filter.model';
import { BehaviorSubject, combineLatest, distinctUntilChanged, map, startWith, switchMap, Observable } from 'rxjs';
import { TransactionViewModel } from '../interfaces/transaction-view-model';
import { ConverterService } from '../services/converter.service';

/**Import for angular material  */
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { ChangeDetectionStrategy, Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { MatChipEditedEvent, MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import {
  MatAutocompleteModule,
  type MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';

//#endregion

/**
 * @title Table with selection
 */
@Component({
  selector: 'app-transaction-page',
  templateUrl: './transaction-page.component.html',
  // Make sure to import `MatAutocompleteModule` before `MatChipsModule` to prevent adding typed
  // text when autocomplete option is selected via keyboard).
  imports: [MatIconModule, MatTableModule, MatCheckboxModule, NgClass, MatFormFieldModule, MatDatepickerModule, ReactiveFormsModule, CommonModule, MatAutocompleteModule, MatChipsModule, FormsModule],
  providers: [provideNativeDateAdapter()],
  styleUrl: './transaction-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TransactionPageComponent implements OnInit {
  constructor(private logger: LoggerService, private dataService: DataService, private converter: ConverterService, private cd: ChangeDetectorRef) { }

  /**public properties */
  private fb: FormBuilder = new FormBuilder();
  filter: Filter = new Filter();
  dateRange: FormGroup = this.fb.group({
    start: new FormControl<any>(null),
    end: new FormControl<any>(null)
  });

  /**properties for table */
  displayedColumns: string[] = ['select', 'category', 'transactionDate', 'account', 'amount'];
  dataSource = new MatTableDataSource<TransactionViewModel>();
  selection = new SelectionModel<TransactionViewModel>(true, []);

  /**properties for table filter */
  tableFilter: FormGroup = this.fb.group({
    income: new FormControl(true),
    expense: new FormControl(true),
    category: new FormControl<string[]>([]), //selected category chips
    account: new FormControl<string[]>([]), //selected account chips
    amount: new FormControl<{
      min:number;
      max:number;
    }|null>(null)
  });
  readonly separatorKeysCodes: number[] = [ENTER, COMMA];

  //user typing input
  currentCategoryInput = new FormControl('');
  currentAccountInput = new FormControl('');

  //for option filtering
  private allCategory$ = new BehaviorSubject<string[]>([]);
  private allAccount$ = new BehaviorSubject<string[]>([]);
  //allCategory: string[] = [...this.allCategory$.value]; //this was for test purposes

  filteredCategory$!: Observable<string[]>; //containing filtered category options
  filteredAccount$!: Observable<string[]>; //containing filtered account options


  type$ = this.tableFilter.valueChanges.pipe(
    map(x => {
      let type = ''; //if all category is selected
      if (x.income && !x.expense) type = 'income';
      if (!x.income && x.expense) type = 'expense';
      if (!x.income && !x.expense) type = 'none';
      return type;
    }),
    distinctUntilChanged()
  );
  category$ = this.tableFilter.valueChanges.pipe(
    map(x => x.category as string[]),
    distinctUntilChanged()
  );
  account$ = this.tableFilter.valueChanges.pipe(
    map(x => x.account as string[]),
    distinctUntilChanged()
  );
  dataFilter$ = combineLatest([this.type$.pipe(startWith('')), this.category$.pipe(startWith([])), this.account$.pipe(startWith([]))]).pipe(
    map(([type, category, account]) => ({ type, category, account }))
  );

  readonly announcer = inject(LiveAnnouncer);

  ngOnInit(): void {
    //initial state
    this.GetAllTransaction();
    /* this.GetAllCategory('').subscribe(
      res => {
        this.allCategory$.next(res);
        //this.allCategory = this.allCategory$.value;
      }
    ); */

    //this one for filtered option in the UI
    this.filteredCategory$ = combineLatest([this.allCategory$, this.currentCategoryInput.valueChanges.pipe(startWith(''))])
      .pipe(
        map(([categories, input]) => {
          const value = (input ?? '').toLowerCase();
          return value ? categories.filter(category => category.toLowerCase().includes(value)) : categories;
        })
      );

    this.filteredAccount$ = combineLatest([this.allAccount$, this.currentAccountInput.valueChanges.pipe(startWith(''))])
      .pipe(
        map(([account, input]) => {
          const value = (input ?? '').toLowerCase();
          return value ? account.filter(x => x.toLowerCase().includes(value)) : account;
        })
      );

    this.dateRange.valueChanges.subscribe(x => {
      this.logger.info('date change detected..');
      this.filter.startDate = x.start?.toISOString() ?? this.filter.startDate;
      this.filter.endDate = x.end?.toISOString() ?? this.filter.endDate;
      this.logger.info('[Update] Datetime changed detected, start date: ' + this.filter.startDate + ' end date: ' + this.filter.endDate);
      this.GetAllTransaction();
    });

    /**to filter the data source */
    this.dataSource.filterPredicate = (data: TransactionViewModel, filter: string): boolean => {
      if (!filter) return true;//if not filter, show all

      const parsed = JSON.parse(filter);
      const selectedAccountFilter = parsed.account ?? [];
      const selectedCategoryFilter = parsed.category ?? [];
      const cashflowTypeFilter = parsed.type ?? '';

      const typeMatch = cashflowTypeFilter === '' || data.type.toLowerCase() === cashflowTypeFilter;
      const categoryMatch = selectedCategoryFilter.length === 0 || selectedCategoryFilter.includes(data.category.toLowerCase());
      const accountMatch = selectedAccountFilter.length === 0 || selectedAccountFilter.includes(data.account.toLowerCase());

      /* const typeMatch = cashflowTypeFilter === '' || data.type.toLowerCase() === cashflowTypeFilter;
      const categoryMatch = selectedCategoryFilter.length === 0 || selectedCategoryFilter.some(cat => cat.toLowerCase() === data.category.toLowerCase());
      const accountMatch = selectedAccountFilter.length === 0 || selectedAccountFilter.some(acc => acc.toLowerCase() === data.account.toLowerCase()); */

      return typeMatch && categoryMatch && accountMatch;
    };

    this.dataFilter$
      .pipe(
        switchMap(filter =>
          this.GetAllCategory(filter.type).pipe(
            map(categories => ({ filter, categories }))
          )
        ),
        switchMap(({ filter, categories }) =>
          this.GetAllAccount().pipe(
            map(account => ({ filter, categories, account }))
          )
        )
      )
      .subscribe(({ filter, categories, account }) => {
        this.allCategory$.next(categories);
        this.allAccount$.next(account);
        this.dataSource.filter = JSON.stringify(filter);
        this.cd.detectChanges();
      });
  }

  /**Table section */
  //#region table methods section
  /**whether the number of selected elements matches the total number of rows */
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }
  /**selects all rows if they are not all selected; otherwise clear selection */
  toggleAllRows() {
    if (this.isAllSelected()) {
      this.selection.clear();
      return;
    }
    this.selection.select(...this.dataSource.data);
  }
  /** The label for the checkbox on the passed row */
  checkboxLabel(row?: TransactionViewModel): string {
    if (!row) {
      return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
    }
    return `${this.selection.isSelected(row) ? 'deselect' : 'select'}`;
  }
  //#endregion

  /**Filter section */

  //#region filter methods section

  //#region category
  //getter for the category form control in table filter form group
  get selectedCategory(): FormControl<string[]> {
    return this.tableFilter.get('category') as FormControl<string[]>;
  }

  addCategory(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    if (value) {
      const categories = this.selectedCategory.value ?? [];
      if (!categories.includes(value)) {
        //combine the existing category with the new one and set it to form control
        this.selectedCategory.setValue([...categories, value]);
      }
    }
    this.announcer.announce(`Added ${value}`);
    this.currentCategoryInput.setValue('');
  }

  removeCategory(category: string): void {
    const categories = this.selectedCategory.value ?? [];
    const index = categories.indexOf(category);

    if (index >= 0) {
      const updated = [...categories];
      //remove the category from the temp list
      updated.splice(index, 1);
      this.selectedCategory.setValue(updated);
      this.announcer.announce(`Removed ${category}`);
    }
  }

  selectedCategoryChip(event: MatAutocompleteSelectedEvent): void {
    //the already selected value
    const categories = this.selectedCategory.value ?? [];
    if (!categories.includes(event.option.viewValue)) {
      //combine the existing category with the new one and set it to form control
      this.selectedCategory.setValue([...categories, event.option.viewValue]);
    }
    this.currentCategoryInput.setValue('');
    event.option.deselect();
  }

  /* updateInput(value: string): void {
    this.currentCategoryInput.setValue('');
  } */
  //#endregion

//#region account filter
  //getter for the category form control in table filter form group
  get selectedAccount(): FormControl<string[]> {
    return this.tableFilter.get('account') as FormControl<string[]>;
  }

  addAccount(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    if (value) {
      const accounts = this.selectedAccount.value ?? [];
      if (!accounts.includes(value)) {
        //combine the existing category with the new one and set it to form control
        this.selectedAccount.setValue([...accounts, value]);
      }
    }
    this.announcer.announce(`Added ${value}`);
    this.currentAccountInput.setValue('');
  }

  removeAccount(account: string): void {
    const accounts = this.selectedAccount.value ?? [];
    const index = accounts.indexOf(account);

    if (index >= 0) {
      const updated = [...accounts];
      //remove the category from the temp list
      updated.splice(index, 1);
      this.selectedAccount.setValue(updated);
      this.announcer.announce(`Removed ${account}`);
    }
  }

  selectedAccountChip(event: MatAutocompleteSelectedEvent): void {
    //the already selected value
    const accounts = this.selectedAccount.value ?? [];
    if (!accounts.includes(event.option.viewValue)) {
      //combine the existing category with the new one and set it to form control
      this.selectedAccount.setValue([...accounts, event.option.viewValue]);
    }
    this.currentAccountInput.setValue('');
    event.option.deselect();
  }
  //#endregion

  //#endregion

  /**API section */

  //#region API methods
  GetAllCategory(cashFlow: string): Observable<string[]> {
    return this.dataService.GetAllCategory(cashFlow)
      .pipe(
        map(res => res.data.map((x: any) => this.converter.categoryResponse2Model(x))),//change the response type to model type
        map(res => res.map((x: any) => x.transactionCategory))//get only transaction category and make it into list of string
      )
  }
  GetAllAccount(): Observable<string[]> {
    return this.dataService.GetAllAccount()
      .pipe(
        map(res => res.data.map((x: any) => this.converter.accountResponse2Model(x))),
        map(res=> res.map((x:any)=> x.accountName))
      )
  }
  GetAllTransaction() {
    this.dataService.GetAllTransaction(this.filter)
      .pipe(
        map(res => res.data.map(this.converter.transactionResponse2Model))
      )
      .subscribe(
        data => {
          this.dataSource.data = data;
        });
  }
  //#endregion
}
