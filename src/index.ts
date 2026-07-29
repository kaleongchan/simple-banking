import { TransactionService } from "./application/transaction-service.js";
import accountCsvParser from "./infra/csv/account-csv-parser.js";
import transactionCsvParser from "./infra/csv/transaction-csv-parser.js";
import inMemoryAccountRepository from "./infra/persistence/in-memory-account-repository.js";
import inMemoryCompanyRepository from "./infra/persistence/in-memory-company-repository.js";

function printUsage(): void {
  console.log("Usage: tsx src/index.ts --company <name> --accounts <csv> --transactions <csv>");
  console.log("  --company       Company name");
  console.log("  --accounts      Path to account balances CSV file");
  console.log("  --transactions  Path to transactions CSV file");
}

function parseArgs(args: string[]): { accounts: string; transactions: string; company: string; } | null {
  const companyIdx = args.indexOf("--company");
  const accountsIdx = args.indexOf("--accounts");
  const transactionsIdx = args.indexOf("--transactions");

  if (companyIdx === -1 || accountsIdx === -1 || transactionsIdx === -1) {
    return null;
  }

  const company = args[companyIdx + 1];
  const accounts = args[accountsIdx + 1];
  const transactions = args[transactionsIdx + 1];

  if (!company || !accounts || !transactions) {
    return null;
  }

  return { accounts, transactions, company };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    printUsage();
    return;
  }

  const validArgs = parseArgs(args);
  if (!validArgs) {
    printUsage();
    process.exit(1);
  }

  const transactionService = new TransactionService(
    inMemoryAccountRepository,
    inMemoryCompanyRepository,
    accountCsvParser,
    transactionCsvParser,
  );

  console.log(`Loading accounts for ${validArgs.company} from ${validArgs.accounts}...`);
  await transactionService.processAccountCsvFile(validArgs.company, validArgs.accounts);

  console.log(`Processing transactions from ${validArgs.transactions}...`);
  const result = await transactionService.processTransactionCsvFile(validArgs.transactions);

  if (result.success) {
    console.log("All transactions processed successfully.");
  } else {
    console.log("Transaction processing failed:");
    for (const error of result.errors!) {
      console.log(`  - ${error}`);
    }
    process.exit(1);
  }
}

main();
