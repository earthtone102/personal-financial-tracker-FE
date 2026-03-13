export class TransactionSummary {
    countOfTransaction:number = 0;
    sumOfTransaction:number=0;
    listOfTransactionSumPerSpan:TransactionSumPerSpan[]= [];
    constructor(init?: Partial<TransactionSummary>)
    {
        Object.assign(this, init);
        if(init?.listOfTransactionSumPerSpan)
        {
            this.listOfTransactionSumPerSpan = init.listOfTransactionSumPerSpan.map(e=> new TransactionSumPerSpan(e));
        }
    }
    public GetLabel():string[]
    {
        return this.listOfTransactionSumPerSpan.map(x=> x.keyGroup);
    }
    public GetValue():number[]
    {
        return this.listOfTransactionSumPerSpan.map(x=> x.amount);
    }
}

export class TransactionSumPerSpan{
    amount:number = 0;
    keyGroup:string="";
    constructor(init?: Partial<TransactionSumPerSpan>)
    {
        Object.assign(this, init);
    }
}
