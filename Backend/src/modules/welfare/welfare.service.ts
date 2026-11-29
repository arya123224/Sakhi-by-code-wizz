/**
 * Government Schemes Service - Hugging Face Integration
 * Dataset: smartduketech/indian-government-schemes-2025
 */

const HF_DATASET = 'smartduketech/indian-government-schemes-2025';
const HF_CONFIG = 'default';
const HF_SPLIT = 'train';
const HF_BASE_URL = 'https://datasets-server.huggingface.co';

export interface SchemeRow {
  slug: string;
  name: string;
  description: string;
  ministry: string | null;
  department: string | null;
  state: string;
  category: string;
  beneficiary_type: string;
  benefits: string;
  eligibility_text: string;
  application_process: string;
  documents_required: string;
  apply_url: string | null;
  official_url: string | null;
  eligibility_age_min: number | null;
  eligibility_age_max: number | null;
  eligibility_gender: string;
  eligibility_caste: string[];
  eligibility_income_max: number | null;
  eligibility_residence: string;
  eligibility_state: string[];
  eligibility_disability: boolean;
  eligibility_bpl: boolean;
  scraped_at: string;
}

export interface HFRowsResponse {
  rows: Array<{ row: SchemeRow }>;
  num_rows_total: number;
  num_rows_per_page: number;
}

export interface HFSearchResponse {
  rows: Array<{ row: SchemeRow; row_idx: number }>;
  num_rows_total: number;
  num_rows_per_page: number;
  partial: boolean;
}

/**
 * Fetch paginated rows from Hugging Face
 */
export async function fetchHFRows(offset = 0, length = 100): Promise<HFRowsResponse> {
  const url = new URL(`${HF_BASE_URL}/rows`);
  url.searchParams.set('dataset', HF_DATASET);
  url.searchParams.set('config', HF_CONFIG);
  url.searchParams.set('split', HF_SPLIT);
  url.searchParams.set('offset', offset.toString());
  url.searchParams.set('length', length.toString());

  const response = await fetch(url.toString(), {
    headers: process.env.HF_TOKEN ? { Authorization: `Bearer ${process.env.HF_TOKEN}` } : {},
  });

  if (!response.ok) {
    throw new Error(`HF API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Search schemes via Hugging Face API
 */
export async function searchHFSchemes(query: string, offset = 0, length = 50): Promise<HFSearchResponse> {
  const url = new URL(`${HF_BASE_URL}/search`);
  url.searchParams.set('dataset', HF_DATASET);
  url.searchParams.set('config', HF_CONFIG);
  url.searchParams.set('split', HF_SPLIT);
  url.searchParams.set('query', query);
  url.searchParams.set('offset', offset.toString());
  url.searchParams.set('length', length.toString());

  const response = await fetch(url.toString(), {
    headers: process.env.HF_TOKEN ? { Authorization: `Bearer ${process.env.HF_TOKEN}` } : {},
  });

  if (!response.ok) {
    throw new Error(`HF Search API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Transform HF row to Prisma-compatible format
 */
export function transformSchemeRow(row: SchemeRow) {
  return {
    slug: row.slug,
    name: row.name,
    description: row.description || '',
    ministry: row.ministry || null,
    department: row.department || null,
    state: row.state || 'Central',
    category: row.category || 'General',
    beneficiaryType: row.beneficiary_type || '',
    benefits: row.benefits || '',
    eligibilityText: row.eligibility_text || '',
    applicationProcess: row.application_process || '',
    documentsRequired: row.documents_required || '',
    applyUrl: row.apply_url || null,
    officialUrl: row.official_url || null,
    eligibilityAgeMin: row.eligibility_age_min,
    eligibilityAgeMax: row.eligibility_age_max,
    eligibilityGender: row.eligibility_gender || 'all',
    eligibilityCaste: JSON.stringify(row.eligibility_caste || []),
    eligibilityIncomeMax: row.eligibility_income_max,
    eligibilityResidence: row.eligibility_residence || 'both',
    eligibilityState: JSON.stringify(row.eligibility_state || []),
    eligibilityDisability: row.eligibility_disability || false,
    eligibilityBpl: row.eligibility_bpl || false,
    scrapedAt: new Date(row.scraped_at),
  };
}

/**
 * Filter schemes by user preferences
 */
export interface SchemeFilters {
  state?: string;
  category?: string;
  gender?: string;
  minAge?: number;
  maxAge?: number;
  maxIncome?: number;
  bpl?: boolean;
  disability?: boolean;
  residence?: 'urban' | 'rural' | 'both';
  search?: string;
}

export function filterSchemes(schemes: any[], filters: SchemeFilters) {
  return schemes.filter((scheme) => {
    // Parse JSON fields
    const eligibleStates: string[] = JSON.parse(scheme.eligibilityState || '[]');
    const eligibleCastes: string[] = JSON.parse(scheme.eligibilityCaste || '[]');

    // State filter: Include Central schemes and "All" state schemes
    if (filters.state) {
      const includesUserState = eligibleStates.includes(filters.state);
      const includesAll = eligibleStates.includes('All');
      const isCentral = scheme.state === 'Central';
      
      if (!includesUserState && !includesAll && !isCentral) {
        return false;
      }
    }

    // Category filter
    if (filters.category && scheme.category !== filters.category) {
      return false;
    }

    // Gender filter
    if (filters.gender && scheme.eligibilityGender !== 'all' && scheme.eligibilityGender !== filters.gender) {
      return false;
    }

    // Age filter
    if (filters.minAge !== undefined) {
      if (scheme.eligibilityAgeMin !== null && filters.minAge < scheme.eligibilityAgeMin) {
        return false;
      }
    }
    if (filters.maxAge !== undefined) {
      if (scheme.eligibilityAgeMax !== null && filters.maxAge > scheme.eligibilityAgeMax) {
        return false;
      }
    }

    // Income filter
    if (filters.maxIncome !== undefined && scheme.eligibilityIncomeMax !== null) {
      if (filters.maxIncome > scheme.eligibilityIncomeMax) {
        return false;
      }
    }

    // BPL filter
    if (filters.bpl === true && !scheme.eligibilityBpl) {
      return false;
    }

    // Disability filter
    if (filters.disability === true && !scheme.eligibilityDisability) {
      return false;
    }

    // Residence filter
    if (filters.residence && scheme.eligibilityResidence !== 'both' && scheme.eligibilityResidence !== filters.residence) {
      return false;
    }

    // Text search
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const searchable = [
        scheme.name,
        scheme.description,
        scheme.category,
        scheme.benefits,
        scheme.eligibilityText,
      ].join(' ').toLowerCase();
      
      if (!searchable.includes(searchLower)) {
        return false;
      }
    }

    return true;
  });
}
