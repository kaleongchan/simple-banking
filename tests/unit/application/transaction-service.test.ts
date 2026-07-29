import { describe, test, expect, vi, beforeEach } from 'vitest';
import { Company } from '../../../src/domain/models/company.js';
import { Account } from '../../../src/domain/models/account.js';
import type { AccountRepository } from '../../../src/domain/repositories/account.repository.js';
import { TransactionService, type ProcessingResult, parseDecimalToCents } from '../../../src/application/transaction-service.js';
import type { AccountCsvParser } from '../../../src/infra/csv/account-csv-parser.js';
import type { TransactionCsvParser } from '../../../src/infra/csv/transaction-csv-parser.js';

describe('TransactionService', () => {
  let service: TransactionService,
    accountRepo: AccountRepository,
    accountParser: AccountCsvParser,
    transactionParser: TransactionCsvParser;

  describe('processAccountCsvFile', () => {
    beforeEach(() => {
      ({ service, accountRepo, accountParser } = makeService());
      accountParser.load.mockImplementation(async function* () {
        yield { accountNumber: "9999999999999999", balance: "1000.00" };
        yield { accountNumber: "8888888888888888", balance: "250.50" };
      });
    });

    test('creates accounts from CSV rows', async () => {
      await service.processAccountCsvFile("Test Co", "fake-path.csv");

      const acc1 = accountRepo.getAccountByAccountNumber("9999999999999999");
      expect(acc1).not.toBeNull();
      expect(acc1!.balance).toBe(100000n);

      const acc2 = accountRepo.getAccountByAccountNumber("8888888888888888");
      expect(acc2).not.toBeNull();
      expect(acc2!.balance).toBe(25050n);
    });
  });

  describe('processTransactionCsvFile', () => {
    beforeEach(() => {
      ({ service, accountRepo, accountParser, transactionParser } = makeService());
    });
    test('processes valid transactions from CSV rows', async () => {
      transactionParser.load.mockImplementation(async function* () {
        yield { fromAccountId: "1111234522226789", toAccountId: "1212343433335665", amount: "500.00" };
        yield { fromAccountId: "3212343433335755", toAccountId: "2222123433331212", amount: "1000.00" };
      });
      const result = await service.processTransactionCsvFile("fake-path.csv");

      expectResult(result, true);
      expectBalance(accountRepo, "1111234522226789", 450000n);
      expectBalance(accountRepo, "2222123433331212", 155000n);
    });

    test('rejects batch when from account not found', async () => {
      transactionParser.load.mockImplementation(async function* () {
        yield { fromAccountId: "9999999999999999", toAccountId: "1111234522221234", amount: "100.00" };
      });

      const result = await service.processTransactionCsvFile("fake-path.csv");

      expectResult(result, false, ["From account 9999999999999999 not found"]);
      expectBalance(accountRepo, "1111234522226789", 500000n);
    });

    test('rejects batch when to account not found', async () => {
      transactionParser.load.mockImplementation(async function* () {
        yield { fromAccountId: "1111234522226789", toAccountId: "9999999999999999", amount: "100.00" };
      });

      const result = await service.processTransactionCsvFile("fake-path.csv");

      expectResult(result, false, ["To account 9999999999999999 not found"]);
    });

    test('rejects batch on insufficient funds', async () => {

      transactionParser.load.mockImplementation(async function* () {
        yield { fromAccountId: "2222123433331212", toAccountId: "1111234522221234", amount: "999999.00" };
      });

      const result = await service.processTransactionCsvFile("fake-path.csv");

      expectResult(result, false, ["From account 2222123433331212 has insufficient funds"]);
    });

    test('collects all validation errors before rejecting', async () => {
      transactionParser.load.mockImplementation(async function* () {
        yield { fromAccountId: "9999999999999991", toAccountId: "1111234522221234", amount: "100.00" };
        yield { fromAccountId: "1111234522226789", toAccountId: "9999999999999992", amount: "100.00" };
        yield { fromAccountId: "1111234522226789", toAccountId: "1212343433335665", amount: "999999.00" };
      });

      const result = await service.processTransactionCsvFile("fake-path.csv");

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(3);
    });

    test('handles empty CSV file', async () => {
      transactionParser.load.mockImplementation(async function* () {
        // no yields
      });

      const result = await service.processTransactionCsvFile("empty.csv");

      expectResult(result, true);
    });
  });

});

function makeService(): {
  service: TransactionService;
  accountRepo: AccountRepository;
  company: Company;
  accountParser: AccountCsvParser;
  transactionParser: TransactionCsvParser;
} {
  const company = new Company(1, "Alpha Sales");

  const store = new Map<string, Account>();
  let nextId = 1;
  let snapshot: Map<string, Account> | null = null;
  let snapshotNextId: number | null = null;

  const accountRepo: AccountRepository = {
    getAccountByAccountNumber: vi.fn((accountNumber: string) => store.get(accountNumber) ?? null),
    save: vi.fn((account: Account) => { store.set(account.accountNumber, account); }),
    createAccount: vi.fn((company: Company, accountNumber: string, initialBalance: bigint) => {
      const account = new Account(nextId++, company.id, accountNumber, initialBalance);
      store.set(accountNumber, account);
      return account;
    }),
    beginTransaction: vi.fn(() => {
      snapshot = new Map();
      for (const [key, account] of store) {
        snapshot.set(key, account.clone());
      }
      snapshotNextId = nextId;
    }),
    commit: vi.fn(() => {
      snapshot = null;
      snapshotNextId = null;
    }),
    rollback: vi.fn(() => {
      if (snapshot) {
        store.clear();
        for (const [key, account] of snapshot) {
          store.set(key, account);
        }
        nextId = snapshotNextId!;
      }
      snapshot = null;
      snapshotNextId = null;
    }),
  };

  accountRepo.createAccount(company, "1111234522226789", 500000n);
  accountRepo.createAccount(company, "1111234522221234", 1000000n);
  accountRepo.createAccount(company, "2222123433331212", 55000n);
  accountRepo.createAccount(company, "1212343433335665", 120000n);
  accountRepo.createAccount(company, "3212343433335755", 5000000n);

  const accountParser: AccountCsvParser = {
    load: vi.fn(),
  };
  const transactionParser: TransactionCsvParser = {
    load: vi.fn(),
  };

  const service = new TransactionService(
    accountRepo,
    { getOrCreateCompanyByName: () => company },
    accountParser,
    transactionParser,
  );

  return { service, accountRepo, company, accountParser, transactionParser };
}

function expectResult(result: ProcessingResult, success: boolean, errors?: string[]): void {
  expect(result.success).toBe(success);
  if (errors) {
    expect(result.errors).toEqual(errors);
  }
}

describe('parseDecimalToCents', () => {
  const cases = [
    { input: "1000000.00", output: 100000000n },
    { input: "0.00", output: 0n },
    { input: "0", output: 0n },
    { input: "1000", output: 100000n },
    { input: ".50", output: 50n },
    { input: "0.01", output: 1n },
    { input: "100.256", output: 10025n },
  ];
  test.for(cases)('converts $input to $output', ({ input, output }) => {
    expect(parseDecimalToCents(input)).toBe(output);
  });
});

function expectBalance(repo: AccountRepository, accountNumber: string, expectedCents: bigint): void {
  const account = repo.getAccountByAccountNumber(accountNumber);
  expect(account).not.toBeNull();
  expect(account!.balance).toBe(expectedCents);
}
