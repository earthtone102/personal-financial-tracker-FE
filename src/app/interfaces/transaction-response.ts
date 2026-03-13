import { AccountResponse } from "./account-response";
import { CategoryResponse } from "./category-response";

export interface TransactionResponse {
    id:string;
    transactionDate:string;
    amount:number;
    category:CategoryResponse;
    account:AccountResponse;
}
