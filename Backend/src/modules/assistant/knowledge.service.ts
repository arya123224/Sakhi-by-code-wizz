import { prisma } from '../../lib/prisma.js';

export type EvidencePassage = { title: string; publisher: string; url: string; reviewedAt: Date; content: string };

const HEALTH_TOPIC = /\b(period|cycle|menstruat|cramp|pregnan|pcos|pcod|endometri|symptom|blood test|lab result|medical report|sleep|fatigue|hormone|health|medicine|medication|pain|bleed|mood)\b/i;

export async function retrieveEvidence(query: string): Promise<EvidencePassage[]> {
  if (!HEALTH_TOPIC.test(query)) return [];
  const terms = [...new Set(query.toLowerCase().match(/[a-z]{4,}/g) ?? [])].slice(0, 6);
  if (!terms.length) return [];

  const chunks = await prisma.knowledgeChunk.findMany({
    where: {
      source: { active: true },
      OR: terms.map((term) => ({ content: { contains: term, mode: 'insensitive' as const } })),
    },
    include: { source: { select: { title: true, publisher: true, url: true, reviewedAt: true } } },
    take: 5,
  });

  return chunks.map((chunk: any) => ({ ...chunk.source, content: chunk.content }));
}
