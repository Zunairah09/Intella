import { AiFlagConfidence, AiFlagStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

const AI_PHRASE_PATTERNS = [
  /\bin conclusion\b/i,
  /\bfurthermore\b.*\bmoreover\b/i,
  /\bdelve into\b/i,
  /\bcomprehensive overview\b/i,
  /\bit is important to note that\b/i,
  /\bin summary,?\s+this demonstrates\b/i,
  /\bas an ai\b/i,
  /\bplays a crucial role\b/i,
];

/**
 * Produces a non-accusatory supporting signal for faculty review.
 * Never auto-deducts marks and never blocks submissions.
 */
export async function scanSubmissionForAiSignals(submissionId: string) {
  const answers = await prisma.submissionAnswer.findMany({
    where: { submissionId },
  });

  const flagsToCreate: Array<{
    submissionId: string;
    answerId: string;
    reason: string;
    confidenceLevel: AiFlagConfidence;
    indicatorLabel: string;
    status: AiFlagStatus;
  }> = [];

  for (const ans of answers) {
    const text = ans.answerText.trim();
    if (text.length < 120) continue;

    const matchedPatterns = AI_PHRASE_PATTERNS.filter((re) => re.test(text));
    const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
    const avgSentenceLen = sentences.length > 0 ? text.split(/\s+/).length / sentences.length : 0;

    if (matchedPatterns.length >= 2 || (matchedPatterns.length >= 1 && avgSentenceLen > 24)) {
      flagsToCreate.push({
        submissionId,
        answerId: ans.id,
        reason: `Heuristic text review signal (${matchedPatterns.length} formulaic transition marker(s), avg sentence length ${avgSentenceLen.toFixed(1)} words). Supporting signal only — not proof.`,
        confidenceLevel: matchedPatterns.length >= 3 ? AiFlagConfidence.MEDIUM : AiFlagConfidence.LOW,
        indicatorLabel: 'Possible AI-generated content — review recommended',
        status: AiFlagStatus.PENDING_REVIEW,
      });
    }
  }

  if (flagsToCreate.length > 0) {
    await prisma.aiFlag.createMany({ data: flagsToCreate });
  }

  return flagsToCreate.length;
}
