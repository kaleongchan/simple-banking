export type LedgerEntryType = "Credit" | "Debit";

export class LedgerEntry {
  constructor(
    public readonly id: number,
    public readonly type: LedgerEntryType,
    public readonly accountId: number,
    public readonly transactionId: number,
    public readonly amount: bigint,
    public readonly runningBalance: bigint,
    public readonly createdAt: Date,
  ) {
  }
}
