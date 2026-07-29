import { describe, test, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOLUTION_DIR = path.resolve(__dirname, '..', '..');
const TSX = path.resolve(SOLUTION_DIR, 'node_modules', '.bin', 'tsx');
const FIXTURES = path.resolve(SOLUTION_DIR, 'tests', 'fixtures');

describe('CLI e2e', () => {
  describe('processing', () => {
    test('processes valid CSV files and exits 0', () => {
      const { stdout, exitCode } = runCli([
        '--company', 'TestCo',
        '--accounts', path.join(FIXTURES, 'accounts.csv'),
        '--transactions', path.join(FIXTURES, 'transactions-good.csv'),
      ]);

      expect(exitCode).toBe(0);
      expect(stdout).toContain('All transactions processed successfully.');
    });

    test('fails and exits 1 when transactions have errors', () => {
      const { stdout, exitCode } = runCli([
        '--company', 'TestCo',
        '--accounts', path.join(FIXTURES, 'accounts.csv'),
        '--transactions', path.join(FIXTURES, 'transactions-bad.csv'),
      ]);

      expect(exitCode).toBe(1);
      expect(stdout).toContain('Transaction processing failed');
      expect(stdout).toContain('insufficient funds');
    });
  });

  describe('arguments checking', () => {
    test('--help prints usage and exits 0', () => {
      const { stdout, exitCode } = runCli(['--help']);
      expect(exitCode).toBe(0);
      expect(stdout).toContain('Usage:');
    });

    test('missing --company prints usage and exits 1', () => {
      const { stdout, exitCode } = runCli(['--accounts', 'x.csv', '--transactions', 'y.csv']);
      expect(exitCode).toBe(1);
      expect(stdout).toContain('Usage:');
    });
  });
});

function runCli(args: string[]): { stdout: string; exitCode: number; } {
  try {
    const stdout = execFileSync(TSX, ['src/index.ts', ...args], {
      cwd: SOLUTION_DIR,
      encoding: 'utf-8',
    });
    return { stdout: stdout.trim(), exitCode: 0 };
  } catch (error: any) {
    if (error.status === undefined) {
      throw error;
    }
    return {
      stdout: (error.stdout ?? '').toString().trim(),
      exitCode: error.status,
    };
  }
}
