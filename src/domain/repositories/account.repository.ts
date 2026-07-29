import type { Account } from "../models/account.js";
import type { Company } from "../models/company.js";

export interface AccountRepository {
  getAccountByAccountNumber(accountNumber: string): Account | null;

  createAccount(company: Company, accountNumber: string, initialBalance: bigint): Account;

  beginTransaction(): void;

  commit(): void;

  rollback(): void;
}

export type TransferRequest = {
  fromAccountNumber: string;
  toAccountNumber: string;
  amount: bigint;
};
