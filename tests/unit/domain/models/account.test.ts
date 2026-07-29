import { describe, test, expect } from 'vitest';
import { Account } from '../../../../src/domain/models/account.js';

describe('Account', () => {
  describe('balance', () => {
    test('returns initial balance when no transactions have been made', () => {
      const account = new Account(1, 1, "1234567890123456", 100000n);
      expect(account.balance).toBe(100000n);
    });

    test('returns zero when created with no initial balance', () => {
      const account = new Account(1, 1, "1234567890123456");
      expect(account.balance).toBe(0n);
    });

    test('derives balance from last ledger entry after debit', () => {
      const account = new Account(1, 1, "1234567890123456", 100000n);
      account.debit(25000n, 1);
      expect(account.balance).toBe(75000n);
    });

    test('derives balance from last ledger entry after credit', () => {
      const account = new Account(1, 1, "1234567890123456", 100000n);
      account.credit(25000n, 1);
      expect(account.balance).toBe(125000n);
    });

    test('interleaved debits and credits produce correct balance', () => {
      const account = new Account(1, 1, "1234567890123456", 100000n);
      account.credit(50000n, 1);
      account.debit(25000n, 2);
      account.debit(10000n, 3);
      account.credit(15000n, 4);
      expect(account.balance).toBe(130000n);
    });
  });

  describe('debit', () => {
    test('throws InsufficientFundsError when amount exceeds balance', () => {
      const account = new Account(1, 1, "1234567890123456", 10000n);
      expect(() => account.debit(10001n, 1)).toThrow("Account 1234567890123456 has insufficient funds for the transfer.");
    });

    test('does not change balance when debit fails', () => {
      const account = new Account(1, 1, "1234567890123456", 10000n);
      try {
        account.debit(20000n, 1);
      } catch {
        // expected
      }
      expect(account.balance).toBe(10000n);
    });
  });

  describe('canDebit', () => {
    test('returns true when balance is sufficient', () => {
      const account = new Account(1, 1, "1234567890123456", 10000n);
      expect(account.canDebit(5000n)).toBe(true);
    });

    test('returns true when amount equals balance', () => {
      const account = new Account(1, 1, "1234567890123456", 10000n);
      expect(account.canDebit(10000n)).toBe(true);
    });

    test('returns false when amount exceeds balance', () => {
      const account = new Account(1, 1, "1234567890123456", 10000n);
      expect(account.canDebit(10001n)).toBe(false);
    });
  });
});
