import type { AccountRepository, TransferRequest } from "../domain/repositories/account.repository.js";
import type { CompanyRepository } from "../domain/repositories/company.repository.js";
import type { AccountCsvParser } from "../infra/csv/account-csv-parser.js";
import type { TransactionCsvParser } from "../infra/csv/transaction-csv-parser.js";

export function parseDecimalToCents(value: string): bigint {
  const parts = value.split(".");
  const whole = parts[0] ?? "0";
  const fraction = (parts[1] ?? "00").padEnd(2, "0").slice(0, 2);
  return BigInt(whole) * 100n + BigInt(fraction);
}

export type ProcessingResult = {
  success: boolean;
  errors?: string[];
};

export class TransactionService {
  private nextTransactionId = 1;

  constructor(
    private readonly accountRepo: AccountRepository,
    private readonly companyRepo: CompanyRepository,
    private readonly accountCsvParser: AccountCsvParser,
    private readonly transactionCsvParser: TransactionCsvParser,
  ) {
  }

  async processAccountCsvFile(companyName: string, filePath: string): Promise<void> {
    const company = this.companyRepo.getOrCreateCompanyByName(companyName);

    for await (const row of this.accountCsvParser.load(filePath)) {
      this.accountRepo.createAccount(
        company,
        row.accountNumber,
        parseDecimalToCents(row.balance),
      );
    }
  }

  async processTransactionCsvFile(filePath: string): Promise<ProcessingResult> {
    const validTransfers: TransferRequest[] = [];
    const errors: string[] = [];

    for await (const row of this.transactionCsvParser.load(filePath)) {
      const transfer: TransferRequest = {
        fromAccountNumber: row.fromAccountId,
        toAccountNumber: row.toAccountId,
        amount: parseDecimalToCents(row.amount),
      };

      const fromAccount = this.accountRepo.getAccountByAccountNumber(transfer.fromAccountNumber);
      if (!fromAccount) {
        errors.push(`From account ${transfer.fromAccountNumber} not found`);
        continue;
      }

      const toAccount = this.accountRepo.getAccountByAccountNumber(transfer.toAccountNumber);
      if (!toAccount) {
        errors.push(`To account ${transfer.toAccountNumber} not found`);
        continue;
      }

      if (!fromAccount.canDebit(transfer.amount)) {
        errors.push(`From account ${transfer.fromAccountNumber} has insufficient funds`);
        continue;
      }

      validTransfers.push(transfer);
    }

    if (errors.length > 0) {
      return { success: false, errors };
    }

    return this.applyTransfers(validTransfers);
  }

  private applyTransfers(transfers: TransferRequest[]): ProcessingResult {
    this.accountRepo.beginTransaction();

    try {
      for (const transfer of transfers) {
        const fromAccount = this.accountRepo.getAccountByAccountNumber(transfer.fromAccountNumber)!;
        const toAccount = this.accountRepo.getAccountByAccountNumber(transfer.toAccountNumber)!;
        const transactionId = this.nextTransactionId++;
        fromAccount.debit(transfer.amount, transactionId);
        toAccount.credit(transfer.amount, transactionId);
      }

      this.accountRepo.commit();
      return { success: true };
    } catch (error) {
      this.accountRepo.rollback();
      return {
        success: false,
        errors: ["An unexpected error occurred while processing transfers."],
      };
    }
  }
}
