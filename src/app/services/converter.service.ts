import { Injectable } from '@angular/core';
import { TransactionResponse } from '../interfaces/transaction-response';
import { TransactionViewModel } from '../interfaces/transaction-view-model';
import { CategoryResponse } from '../interfaces/category-response';
import { CategoryViewModel } from '../interfaces/category-view-model';
import { AccountResponse } from '../interfaces/account-response';
import { AccountViewModel } from '../interfaces/account-view-model';

@Injectable({
  providedIn: 'root'
})
export class ConverterService {
  constructor() { }

  transactionResponse2Model(response:TransactionResponse):TransactionViewModel{
    return{
      category: response.category.transactionCategory,
      type:response.category.transactionType,
      transactionDate: new Date(response.transactionDate).toLocaleDateString(),
      account:response.account.accountName,
      amount:response.amount
    }
  }

  categoryResponse2Model(response:CategoryResponse):CategoryViewModel
  {
    return{
      id:response.id,
      transactionCategory:response.transactionCategory,
      transactionType:response.transactionType
    }
  }

  accountResponse2Model(response:AccountResponse):AccountViewModel{
    return{
      accountName:response.accountName
    }
  }
}
