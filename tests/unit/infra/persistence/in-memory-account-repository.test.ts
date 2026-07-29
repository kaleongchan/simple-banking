import { describe, test, expect, beforeEach } from 'vitest';
import { Company } from '../../../../src/domain/models/company.js';
import { InMemoryAccountRepository } from '../../../../src/infra/persistence/in-memory-account-repository.js';

describe('InMemoryAccountRepository', () => {
  let repo: InMemoryAccountRepository;
  let company: Company;

  beforeEach(() => {
    repo = new InMemoryAccountRepository();
    company = new Company(1, "Test Co");
  });

  describe('createAccount', () => {
    test('creates an account with the given properties', () => {
      const account = repo.createAccount(company, "1111111111111111", 50000n);

      expect(account.accountNumber).toBe("1111111111111111");
      expect(account.companyId).toBe(1);
      expect(account.balance).toBe(50000n);
    });
  });

  describe('getAccountByAccountNumber', () => {
    test('returns the matching account', () => {
      repo.createAccount(company, "1111111111111111", 100n);
      repo.createAccount(company, "2222222222222222", 200n);

      const account = repo.getAccountByAccountNumber("2222222222222222");
      expect(account).not.toBeNull();
      expect(account!.balance).toBe(200n);
    });

    test('returns null for unknown account number', () => {
      const account = repo.getAccountByAccountNumber("9999999999999999");
      expect(account).toBeNull();
    });
  });

  describe('transactions', () => {
    test('commit makes changes permanent', () => {
      const account = repo.createAccount(company, "1111111111111111", 10000n);

      repo.beginTransaction();
      account.debit(4000n, 1);
      repo.commit();

      const retrieved = repo.getAccountByAccountNumber("1111111111111111");
      expect(retrieved!.balance).toBe(6000n);
    });

    test('rollback reverts changes', () => {
      const account = repo.createAccount(company, "1111111111111111", 10000n);

      repo.beginTransaction();
      account.debit(4000n, 1);
      repo.rollback();

      const retrieved = repo.getAccountByAccountNumber("1111111111111111");
      expect(retrieved!.balance).toBe(10000n);
    });

    test('rollback after commit is a no-op', () => {
      const account = repo.createAccount(company, "1111111111111111", 10000n);

      repo.beginTransaction();
      account.debit(4000n, 1);
      repo.commit();
      repo.rollback();

      const retrieved = repo.getAccountByAccountNumber("1111111111111111");
      expect(retrieved!.balance).toBe(6000n);
    });

    test('rollback restores account id counter', () => {
      repo.createAccount(company, "1111111111111111");
      repo.beginTransaction();
      repo.createAccount(company, "2222222222222222");
      repo.rollback();

      const a3 = repo.createAccount(company, "3333333333333333");
      expect(a3.id).toBe(2);
    });

  });
});
