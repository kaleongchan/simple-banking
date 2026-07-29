import type { Company } from "../models/company.js";

export interface CompanyRepository {
  getOrCreateCompanyByName(name: string): Company;
}