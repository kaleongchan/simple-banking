import { InsufficientFundsError } from "../../common/errors/insufficient-funds-error.js";
import { LedgerEntry, type LedgerEntryType } from "./ledger-entry.js";

export class Account {
  private ledgerEntries: LedgerEntry[] = [];
  private nextEntryId = 1;

  constructor(
    public readonly id: number,
    public readonly companyId: number,
    public readonly accountNumber: string,
    initialBalance: bigint = 0n,
  ) {
    if (initialBalance < 0n) {
      throw new Error(`Initial balance cannot be negative for account ${accountNumber}.`);
    }
    if (initialBalance > 0n) {
      this.credit(initialBalance, 0);
    }
  }

  get balance(): bigint {
    const last = this.ledgerEntries.at(-1);
    return last ? last.runningBalance : 0n;
  }

  canDebit(amount: bigint): boolean {
    return this.balance - amount >= 0n;
  }

  debit(amount: bigint, transactionId: number): void {
    if (!this.canDebit(amount)) {
      throw new InsufficientFundsError(this.accountNumber);
    }
    const newBalance = this.balance - amount;
    this.appendEntry("Debit", amount, newBalance, transactionId);
  }

  credit(amount: bigint, transactionId: number): void {
    const newBalance = this.balance + amount;
    this.appendEntry("Credit", amount, newBalance, transactionId);
  }

  private appendEntry(type: LedgerEntryType, amount: bigint, newBalance: bigint, transactionId: number): void {
    this.ledgerEntries.push(new LedgerEntry(
      this.nextEntryId++,
      type,
      this.id,
      transactionId,
      amount,
      newBalance,
      new Date(),
    ));
  }

  clone(): Account {
    const clone = new Account(this.id, this.companyId, this.accountNumber);
    // Shallow copy is safe — LedgerEntry is append-only with readonly fields
    clone.ledgerEntries = [...this.ledgerEntries];
    clone.nextEntryId = this.nextEntryId;
    return clone;
  }
}
