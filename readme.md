## Summary

A simple banking CLI that loads accounts from a CSV file, applies balance transfers from a transactions CSV, and validates the entire batch before committing any changes. Built with a layered architecture following Domain-Driven Design principles.

## Architecture

```
src/
  domain/          Business rules — entities (Account, Company, LedgerEntry)
                   and repository interfaces (AccountRepository, CompanyRepository)
  application/     Use-case orchestration — TransactionService wires repositories
                   and CSV parsers to process account loads and batch transfers
  infra/           Adapters — CSV parsers (csv-parse/fs) and in-memory repository
                   implementations (swap for SQL/API adapters in production)
  common/errors/   Shared error types (AccountNotFoundError, InsufficientFundsError)
tests/
  unit/            Mirrors src/ structure — domain models, service, repositories
  e2e/             Black-box CLI tests spawning the full entry point
  fixtures/        Test CSV files (accounts.csv, transactions-good.csv, transactions-bad.csv)
```

## How to run

```sh
npx tsx src/index.ts --company "<company name>" --accounts <path> --transactions <path>
```

All three flags are required.

## How to run tests

```sh
npm test
```

Runs all unit tests and e2e tests via [Vitest](https://vitest.dev).

## Assumptions

- Single currency
- Amounts stored as `bigint` cents (avoids float rounding errors)
- `Account` serves as the Aggregate Root, owning its `LedgerEntry` history.
  For enterprise scale with millions of entries, LedgerEntry would move to its
  own repository with database-level aggregation.

## Error handling

- **Two-phase validation**: all transfers are validated before any are applied.
  If any transfer fails validation (insufficient funds, account not found), the
  entire batch is rejected with no state changes.
- `beginTransaction()` / `commit()` / `rollback()` on the repository interface
  provides hooks where a production SQL implementation would wrap changes in a
  database transaction.

## Production considerations

- Transaction IDs use incrementing integers locally; UUIDs in production for
  distributed safety.
- Scalability: split LedgerEntry into dedicated repository with aggregate balance
  queries.
- In-memory repository is single-threaded; production would require
  synchronization or a database with appropriate isolation levels.
