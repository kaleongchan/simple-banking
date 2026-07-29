import { parse } from "csv-parse";
import fs from 'node:fs';

export type AccountRow = {
  accountNumber: string,
  balance: string,
};

// https://csv.js.org/parse/options/
const PARSE_CONFIG = {
  skip_empty_lines: true,
};

export class AccountCsvParser {
  async *load(filePath: string): AsyncGenerator<AccountRow> {
    const parser = fs.createReadStream(filePath, 'utf8').pipe(parse(PARSE_CONFIG));
    try {
      for await (const record of parser) {
        const [accountNumber, balance] = record;
        yield {
          accountNumber,
          balance,
        };
      }
    } catch {
    }
  }
}

export default new AccountCsvParser();



