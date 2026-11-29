/**
 * Sync Government Schemes from Hugging Face
 * Run this script to populate the database with schemes
 * 
 * Usage: node sync-schemes.mjs
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const HF_DATASET = 'smartduketech/indian-government-schemes-2025';
const HF_CONFIG = 'default';
const HF_SPLIT = 'train';
const HF_BASE_URL = 'https://datasets-server.huggingface.co';

async function fetchHFRows(offset = 0, length = 100) {
  const url = new URL(`${HF_BASE_URL}/rows`);
  url.searchParams.set('dataset', HF_DATASET);
  url.searchParams.set('config', HF_CONFIG);
  url.searchParams.set('split', HF_SPLIT);
  url.searchParams.set('offset', offset.toString());
  url.searchParams.set('length', length.toString());

  console.log(`Fetching rows ${offset} to ${offset + length}...`);

  const response = await fetch(url.toString(), {
    headers: process.env.HF_TOKEN ? { Authorization: `Bearer ${process.env.HF_TOKEN}` } : {},
  });

  if (!response.ok) {
    throw new Error(`HF API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

function transformSchemeRow(row) {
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

async function main() {
  console.log('???  Starting Government Schemes Sync from Hugging Face...\n');

  const batchSize = 100;
  let offset = 0;
  let totalSynced = 0;
  let hasMore = true;

  while (hasMore) {
    try {
      const response = await fetchHFRows(offset, batchSize);

      if (response.rows.length === 0) {
        hasMore = false;
        break;
      }

      console.log(`Processing ${response.rows.length} schemes...`);

      for (const { row } of response.rows) {
        const transformed = transformSchemeRow(row);

        await prisma.governmentScheme.upsert({
          where: { slug: transformed.slug },
          create: transformed,
          update: transformed,
        });

        totalSynced++;
        if (totalSynced % 100 === 0) {
          console.log(`? Synced ${totalSynced} schemes...`);
        }
      }

      offset += batchSize;

      // Safety limit: don't sync more than 5000 in one go
      if (totalSynced >= 5000) {
        hasMore = false;
      }
    } catch (error) {
      console.error(`? Error at offset ${offset}:`, error.message);
      hasMore = false;
    }
  }

  console.log(`\n? Sync complete! Total schemes synced: ${totalSynced}`);
}

main()
  .catch((error) => {
    console.error('? Sync failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
