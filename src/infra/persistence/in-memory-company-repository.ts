import { Company } from "../../domain/models/company.js";
import type { CompanyRepository } from "../../domain/repositories/company.repository.js";

export class InMemoryCompanyRepository implements CompanyRepository {
  private store: Map<string, Company> = new Map();
  getOrCreateCompanyByName(name: string): Company {
    const trimmed = name.trim();
    const existing = this.store.get(trimmed);
    if (existing) return existing;

    const newCompany = new Company(this.store.size + 1, trimmed);
    this.store.set(trimmed, newCompany);
    return newCompany;
  }
}

export default new InMemoryCompanyRepository();
