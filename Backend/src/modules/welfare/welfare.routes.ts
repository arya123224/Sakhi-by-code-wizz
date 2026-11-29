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
  
  let schemes: any[] = [];
  try {
    schemes = await prisma.governmentScheme.findMany({
      take: 1000,
      orderBy: { createdAt: 'desc' },
    });
  } catch (err) {
    console.warn('[Welfare] Database query failed, using empty scheme set for fallback:', err);
  }

  // If DB is empty, try fetching from Hugging Face or fallback
  if (schemes.length === 0) {
    try {
      const hfResponse = await fetchHFRows(0, 100);
      if (hfResponse?.rows && hfResponse.rows.length > 0) {
        schemes = hfResponse.rows.map(({ row }: any) => {
          const transformed = transformSchemeRow(row);
          return {
            id: transformed.slug,
            ...transformed,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
        });
      }
    } catch (hfErr) {
      console.warn('[Welfare] Hugging Face live fetch failed (optional):', hfErr);
    }
  }
  
  // Apply filters
  const filtered = filterSchemes(schemes, filters);
  
  // Paginate results
  const { limit = 20, offset = 0 } = filters;
  const paginated = filtered.slice(offset, offset + limit);
  
  // Transform for response (parse JSON fields safely)
  const results = paginated.map(scheme => {
    let caste = [];
    let states = [];
    try {
      caste = typeof scheme.eligibilityCaste === 'string' ? JSON.parse(scheme.eligibilityCaste) : scheme.eligibilityCaste || [];
    } catch { caste = []; }
    try {
      states = typeof scheme.eligibilityState === 'string' ? JSON.parse(scheme.eligibilityState) : scheme.eligibilityState || [];
    } catch { states = []; }
    return {
      ...scheme,
      eligibilityCaste: caste,
      eligibilityState: states,
    };
  });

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
