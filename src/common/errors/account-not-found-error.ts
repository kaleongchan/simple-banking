export class AccountNotFoundError extends Error {
  constructor(accountNumber: string) {
    super("Account " + accountNumber + " not found.");
  }
}