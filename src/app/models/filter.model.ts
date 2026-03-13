export class Filter {
    startDate:string|null= '1900-01-01T00:00:00.000Z';
    endDate:string|null= new Date().toISOString();
    accountId:string|null= '';
    categoryId:string|null= '';
    keyGroup:string|null= 'month';
    constructor(init?: Partial<Filter>)
    {
        Object.assign(this, init);
    }
}