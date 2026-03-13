import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Filter } from '../models/filter.model';
import { LoggerService } from './logger.service';
import { Observable } from 'rxjs';
import { SumPercategory } from '../interfaces/sum-percategory';
import { ApiResponse } from '../interfaces/api-response';

//it means its being injected globally
@Injectable({
  providedIn: 'root'
})

export class DataService {
  constructor(private http: HttpClient, private logger: LoggerService) { }
  private TransactionBaseUrl = 'https://localhost:7027/api/Transaction/';
  private AccountBaseUrl = 'https://localhost:7027/api/Account/';
  private CategoryBaseUrl = 'https://localhost:7027/api/Category/';

  private BuildFilterParam(filter: Filter): HttpParams {
    let params = new HttpParams();
    Object.entries(filter).forEach(([key, value]) => {
      if (typeof value == 'object') {
        params = params.set(key, JSON.stringify(value));
      }
      else {
        params = params.set(key, value);
      }
    });
    return params;
  }

  /**Category API */

  public GetAllCategory(cashFlow: string): Observable<ApiResponse> {
    const url = `${this.CategoryBaseUrl}GetAll`;
    const params = new HttpParams({
      fromObject:{
        cashFlow: cashFlow.toString()
      }
    });
    this.logger.info(`call API to get '${cashFlow}' category. url: ${url}`);
    return this.http.get<ApiResponse>(url, { responseType: 'json', params: params});
  }

  /**Account API */
  public GetAllAccount(): Observable<ApiResponse> {
    const url = `${this.AccountBaseUrl}GetAll`;
    this.logger.info(`call API to get all account. url: ${url}`);
    return this.http.get<ApiResponse>(url, { responseType: 'json' });
  }

  /**Transaction API */
  public DeleteTransaction(id: number): boolean {
    this.logger.info('Call api to delete transaction');
    let status!: boolean;
    this.http.delete<any>(this.TransactionBaseUrl + 'Delete/' + id.toString()).subscribe(result => {
      status = result;
    });
    return status;
  }

  public GetAllTransaction(filter: Filter): Observable<ApiResponse> {
    let url =`${this.TransactionBaseUrl}GetAll`;
    this.logger.info(`Call api to get all transaction. url: ${url}`);
    return this.http.get<ApiResponse>(url, { responseType: 'json', params: this.BuildFilterParam(filter) });
  }

  public GetTransactionSummary(transactionType: string, filter: Filter): Observable<ApiResponse> {
    let url = `${this.TransactionBaseUrl}GetSummary/${transactionType}`;
    this.logger.info(`call API to get ${transactionType} summary. url: ${url}`);
    return this.http.get<ApiResponse>(url, { responseType: 'json', params: this.BuildFilterParam(filter)});
  }

  public GetSumPerCategory(transactionType: string, filter: Filter): Observable<ApiResponse> {
    let url = `${this.TransactionBaseUrl}${transactionType.toString()}/GetTotalPerCategory`;
    let paramsValue = this.BuildFilterParam(filter);
    this.logger.info(`call API to get ${transactionType} sum per category. url: ${url}`);
    return this.http.get<ApiResponse>(url, { responseType: 'json', params: paramsValue })
  }
  //#endregion
}
