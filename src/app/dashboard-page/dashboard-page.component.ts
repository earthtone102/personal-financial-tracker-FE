//#region general import
import {
  AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { TransactionSummary } from '../models/transaction-summary.model';
import { Filter } from '../models/filter.model';
import { DataService } from '../services/data.service';
import { LoggerService } from '../services/logger.service';
import { SumPercategory } from '../interfaces/sum-percategory';
import { CommonModule } from '@angular/common';
import { catchError, forkJoin, of } from 'rxjs';
//#endregion

//#region import for chart
import {
  Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend,
  PieController,
  ArcElement,
  Title
} from 'chart.js'

Chart.register(
  BarController, BarElement, CategoryScale, LinearScale, PieController, ArcElement, Tooltip, Legend, Title
)
//#endregion

//#region import for datepicker
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { provideNativeDateAdapter } from '@angular/material/core';
//#endregion


@Component({
  selector: 'app-dashboard-page',
  imports: [MatFormFieldModule, MatDatepickerModule, FormsModule, ReactiveFormsModule, RouterModule, CommonModule],
  providers: [provideNativeDateAdapter()],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.scss'
})

export class DashboardPageComponent implements AfterViewInit, OnDestroy, OnInit {
  constructor(private logger: LoggerService, private dataService: DataService, private fb: FormBuilder) { }

  //#region variable
  @ViewChild('compareChartCanvas') compareChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('incomeChartCanvas') incomeChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('expenseChartCanvas') expenseChartCanvas!: ElementRef<HTMLCanvasElement>;

  private compareChart?: Chart;
  private incomeChart?: Chart;
  private expenseChart?: Chart;

  dateRange!: FormGroup;
  filter: Filter = new Filter();

  totalIncome: number = 0;
  totalExpense: number = 0;
  totalBalance: number = 0;
  totalTransaction: number = 0;

  expenseSummary = new TransactionSummary();
  incomeSummary = new TransactionSummary();
  sumIncomePerCategory: SumPercategory[] = [];
  sumExpensePerCategory: SumPercategory[] = [];
  //#endregion

  ngOnInit(): void {
    this.dateRange = this.fb.group({
      start: new FormControl<any>(null),
      end: new FormControl<any>(null)
    });
    this.dateRange.valueChanges.subscribe(x => {
      this.logger.info('date change detected..');
      //#region set filter
      let start = x.start?.toISOString() ?? this.filter.startDate;
      let end = x.end?.toISOString() ?? this.filter.endDate;
      this.filter.startDate = start;
      this.filter.endDate=end;
      //#endregion
      this.logger.info('[Update] datetime changed. get new balance boxes and chart values');
      this.calculateBalanceBoxesValue();
    });
  }

  ngAfterViewInit(): void {
    this.compareChart = new Chart(this.compareChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Income',
            data: [],
            backgroundColor: 'green',
          },
          {
            label: 'Expense',
            data: [],
            backgroundColor: 'red',
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        scales: {
          y: {
            beginAtZero: true,
            grace: '20%',
            ticks:{
              stepSize: 100000
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'Income - Expense',
            font: {
              size: 18,
              weight: 'bold'
            },
            padding: {
              top: 10,
              bottom: 20
            },
            align: 'center'
          }
        }
      },
    });
    this.incomeChart = new Chart(this.incomeChartCanvas.nativeElement, {
      type: 'pie',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Income',
            data: [],
            backgroundColor:[]
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          title: {
            display: true,
            text: 'Revenue',
            font: {
              size: 18,
              weight: 'bold'
            },
            padding: {
              top: 10,
              bottom: 20
            },
            align: 'center'
          }
        }
      },
    });
    this.expenseChart = new Chart(this.expenseChartCanvas.nativeElement, {
      type: 'pie',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Expense',
            data: [],
            backgroundColor:[]
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          title: {
            display: true,
            text: 'Spending',
            font: {
              size: 18,
              weight: 'bold'
            },
            padding: {
              top: 10,
              bottom: 20
            },
            align: 'center'
          }
        }
      },
    });
    this.logger.info('[Get] get new balance boxes and chart values...');
    this.calculateBalanceBoxesValue();
  }

  calculateBalanceBoxesValue(): void {
    forkJoin({
      income: this.dataService.GetTransactionSummary("income", this.filter).pipe(catchError(() => of(null))),
      expense: this.dataService.GetTransactionSummary("expense", this.filter).pipe(catchError(() => of(null))),
      balance: this.dataService.GetTransactionSummary("balance", this.filter).pipe(catchError(() => of(null))),
      allTr: this.dataService.GetAllTransaction(this.filter).pipe(catchError(() => of(null))),
      listIncomeSumPerCategory: this.dataService.GetSumPerCategory("income", this.filter).pipe(catchError(() => of(null))),
      listExpenseSumPerCategory: this.dataService.GetSumPerCategory("expense", this.filter).pipe(catchError(() => of(null)))
    }).subscribe(({ income, expense, balance, allTr, listIncomeSumPerCategory, listExpenseSumPerCategory }) => {
      /*if(!income && !expense && !balance){
        return;
      }*/
      //#region assign the api to the variables
      this.incomeSummary = new TransactionSummary(income?.data);
      this.totalIncome = this.incomeSummary.sumOfTransaction;
      this.expenseSummary = new TransactionSummary(expense?.data);
      this.totalExpense = this.expenseSummary.sumOfTransaction;
      this.totalBalance = balance?.data.sumOfTransaction;
      if (allTr)
        this.totalTransaction = allTr?.data.length;
      this.sumIncomePerCategory = listIncomeSumPerCategory?.data;
      this.sumExpensePerCategory = listExpenseSumPerCategory?.data;
      //#endregion
      this.chartUpdate();
    });
  }

  chartUpdate() {
    if (!this.compareChart) return;

    let incomeLabel = this.incomeSummary.GetLabel();
    let expenseLabel = this.expenseSummary.GetLabel();

    this.compareChart.data.labels = [...new Set([...incomeLabel,...expenseLabel])];

    this.compareChart.data.datasets[0].data = this.incomeSummary.GetValue();
    this.compareChart.data.datasets[1].data = this.expenseSummary.GetValue();
    if (this.incomeChart) {
      this.incomeChart.data.labels = this.sumIncomePerCategory.map(x => x.categoryName);
      this.incomeChart.data.datasets[0].data = this.sumIncomePerCategory.map(x => x.totalSpent);
      this.incomeChart.data.datasets[0].backgroundColor = generateColors(this.sumIncomePerCategory.length);
    }
    if (this.expenseChart) {
      this.expenseChart.data.labels = this.sumExpensePerCategory.map(x => x.categoryName);
      this.expenseChart.data.datasets[0].data = this.sumExpensePerCategory.map(x => x.totalSpent);
      this.expenseChart.data.datasets[0].backgroundColor = generateColors(this.sumExpensePerCategory.length);
    }

    this.compareChart?.update();
    this.incomeChart?.update();
    this.expenseChart?.update();
  }

  ngOnDestroy(): void {
    this.compareChart?.destroy();
    this.incomeChart?.destroy();
    this.expenseChart?.destroy();
  }
}

function generateColors(count: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    `hsl(${(i * 360) / count}, 65%, 60%)`
  );
}
