import { parse } from "csv-parse";
import fs from 'node:fs';

export type TransactionRow = {
  fromAccountId: string,
  toAccountId: string,
  amount: string,
};

// https://csv.js.org/parse/options/
const PARSE_CONFIG = {
  skip_empty_lines: true,
};

export class TransactionCsvParser {
  async *load(filePath: string): AsyncGenerator<TransactionRow> {
    const parser = fs.createReadStream(filePath, 'utf8').pipe(parse(PARSE_CONFIG));
    try {
      for await (const record of parser) {
        const [fromAccountId, toAccountId, amount] = record;
        yield {
          fromAccountId,
          toAccountId,
          amount,
        };
      }
    } catch {
    }
  }
}

export default new TransactionCsvParser();



