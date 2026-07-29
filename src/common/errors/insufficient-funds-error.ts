export class InsufficientFundsError extends Error {
  constructor(accountNumber: string) {
    super("Account " + accountNumber + " has insufficient funds for the transfer.");
  }
}