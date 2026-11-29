import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { validateQuery } from '../../middleware/validate.js';
import { 
  fetchHFRows, 
  searchHFSchemes, 
  transformSchemeRow, 
  filterSchemes,
  type SchemeFilters 
} from './welfare.service.js';

const router = Router();

/**
 * GET /api/welfare/schemes
 * Fetch schemes with filters
 */
const schemesQuerySchema = z.object({
  state: z.string().optional(),
  category: z.string().optional(),
  gender: z.enum(['all', 'male', 'female']).optional(),
  minAge: z.coerce.number().min(0).max(120).optional(),
  maxAge: z.coerce.number().min(0).max(120).optional(),
  maxIncome: z.coerce.number().min(0).optional(),
  bpl: z.coerce.boolean().optional(),
  disability: z.coerce.boolean().optional(),
  residence: z.enum(['urban', 'rural', 'both']).optional(),
  search: z.string().max(200).optional(),
  limit: z.coerce.number().min(1).max(100).default(20).optional(),
  offset: z.coerce.number().min(0).default(0).optional(),
});

router.get('/schemes', validateQuery(schemesQuerySchema), asyncHandler(async (req, res) => {
  const filters = req.query as unknown as (z.infer<typeof schemesQuerySchema> & SchemeFilters);
  
  // Try to get from local DB first (cached data)
  let schemes = await prisma.governmentScheme.findMany({
    take: 1000, // Get a large batch for filtering
    orderBy: { createdAt: 'desc' },
  });

  // If DB is empty or outdated, we could optionally fetch from HF
  // For now, assume DB is populated via sync endpoint
  
  // Apply filters
  const filtered = filterSchemes(schemes, filters);
  
  // Paginate results
  const { limit = 20, offset = 0 } = filters;
  const paginated = filtered.slice(offset, offset + limit);
  
  // Transform for response (parse JSON fields)
  const results = paginated.map(scheme => ({
    ...scheme,
    eligibilityCaste: JSON.parse(scheme.eligibilityCaste),
    eligibilityState: JSON.parse(scheme.eligibilityState),
  }));

  res.json({
    schemes: results,
    total: filtered.length,
    limit,
    offset,
  });
}));

/**
 * GET /api/welfare/schemes/:slug
 * Get single scheme by slug
 */
router.get('/schemes/:slug', asyncHandler(async (req, res) => {
  const scheme = await prisma.governmentScheme.findUnique({
    where: { slug: req.params.slug },
  });

  if (!scheme) {
    return res.status(404).json({ 
      error: { code: 'NOT_FOUND', message: 'Scheme not found.' } 
    });
  }

  res.json({
    scheme: {
      ...scheme,
      eligibilityCaste: JSON.parse(scheme.eligibilityCaste),
      eligibilityState: JSON.parse(scheme.eligibilityState),
    },
  });
}));

/**
 * POST /api/welfare/sync
 * Sync schemes from Hugging Face to local DB
 * (Admin/maintenance endpoint - should be protected in production)
 */
router.post('/sync', asyncHandler(async (req, res) => {
  const batchSize = 100;
  let offset = 0;
  let totalSynced = 0;
  let hasMore = true;

  while (hasMore) {
    const response = await fetchHFRows(offset, batchSize);
    
    if (response.rows.length === 0) {
      hasMore = false;
      break;
    }

    // Upsert schemes to database
    for (const { row } of response.rows) {
      const transformed = transformSchemeRow(row);
      
      await prisma.governmentScheme.upsert({
        where: { slug: transformed.slug },
        create: transformed,
        update: transformed,
      });
      
      totalSynced++;
    }

    offset += batchSize;
    
    // Safety check: Don't sync more than 5000 schemes in one go
    if (totalSynced >= 5000) {
      hasMore = false;
    }
  }

  res.json({ 
    success: true, 
    synced: totalSynced,
    message: `Successfully synced ${totalSynced} schemes from Hugging Face.`
  });
}));

/**
 * GET /api/welfare/stats
 * Get scheme statistics
 */
router.get('/stats', asyncHandler(async (req, res) => {
  const total = await prisma.governmentScheme.count();
  
  const byState = await prisma.governmentScheme.groupBy({
    by: ['state'],
    _count: true,
  });

  const byCategory = await prisma.governmentScheme.groupBy({
    by: ['category'],
    _count: true,
  });

  res.json({
    total,
    byState: byState.map((s: any) => ({ state: s.state, count: s._count })),
    byCategory: byCategory.map((c: any) => ({ category: c.category, count: c._count })),
  });
}));

/**
 * GET /api/welfare/search
 * Live search using Hugging Face API
 */
const searchQuerySchema = z.object({
  q: z.string().min(1).max(200),
  limit: z.coerce.number().min(1).max(50).default(20).optional(),
});

router.get('/search', validateQuery(searchQuerySchema), asyncHandler(async (req, res) => {
  const { q, limit = 20 } = req.query as unknown as z.infer<typeof searchQuerySchema>;
  
  const response = await searchHFSchemes(q, 0, limit);
  
  const results = response.rows.map(({ row }) => ({
    ...transformSchemeRow(row),
    eligibilityCaste: row.eligibility_caste,
    eligibilityState: row.eligibility_state,
  }));

  res.json({
    schemes: results,
    total: response.num_rows_total,
    partial: response.partial,
  });
}));

export default router;
