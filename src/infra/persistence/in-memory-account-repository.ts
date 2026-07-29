import { Account } from "../../domain/models/account.js";
import type { Company } from "../../domain/models/company.js";
import type { AccountRepository } from "../../domain/repositories/account.repository.js";

export class InMemoryAccountRepository implements AccountRepository {
  private store: Map<string, Account> = new Map();
  private nextId = 1;
  private snapshot: Map<string, Account> | null = null;
  private snapshotNextId: number | null = null;

  getAccountByAccountNumber(accountNumber: string): Account | null {
    return this.store.get(accountNumber) ?? null;
  }

  // create a backup
  beginTransaction(): void {
    this.snapshot = new Map();
    for (const [key, account] of this.store) {
      this.snapshot.set(key, account.clone());
    }
    this.snapshotNextId = this.nextId;
  }

  // drop the backup
  commit(): void {
    this.snapshot = null;
    this.snapshotNextId = null;
  }

  // restore the backup
  rollback(): void {
    if (this.snapshot) {
      this.store = new Map(this.snapshot);
      this.nextId = this.snapshotNextId!;
    }
    this.snapshot = null;
    this.snapshotNextId = null;
  }

  createAccount(company: Company, accountNumber: string, initialBalance: bigint = 0n): Account {
    const account = new Account(this.nextId++, company.id, accountNumber, initialBalance);
    this.store.set(accountNumber, account);
    return account;
  }
}

export default new InMemoryAccountRepository();
