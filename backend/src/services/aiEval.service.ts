import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError, ForbiddenError, NotFoundError } from '../utils/errors';
import { generateValidatedJson, isAiConfigured } from './ai.service';

const aiEvalSuggestionSchema = z.object({
  suggestedTotalMarks: z.number().min(0),
  reasoning: z.string().min(5),
  perQuestionSuggestions: z.array(
    z.object({
      questionId: z.string(),
      suggestedMarks: z.number().min(0),
      maxMarks: z.number().positive(),
      comment: z.string(),
    })
  ),
});

export async function generateAiEvaluationSuggestion(submissionId: string, facultyId: string) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      assignment: true,
      answers: {
        include: { personalizedQuestion: true },
      },
    },
  });

  if (!submission) {
    throw new NotFoundError('Submission not found');
  }

  if (submission.assignment.facultyId !== facultyId) {
    throw new ForbiddenError('You can only request AI evaluation suggestions for your own assignments');
  }

  if (!isAiConfigured()) {
    throw new AppError(
      'AI-assisted evaluation suggestion requires an external AI provider (AI_PROVIDER and AI_API_KEY). You may evaluate and confirm final marks manually.',
      503,
      'AI_PROVIDER_UNAVAILABLE'
    );
  }

  const qaBlock = submission.answers.map((a) => ({
    questionId: a.personalizedQuestionId,
    questionPrompt: a.personalizedQuestion.promptText,
    expectedRubric: a.personalizedQuestion.expectedRubric,
    maxMarks: a.personalizedQuestion.marks,
    studentAnswer: a.answerText,
  }));

  const suggestion = await generateValidatedJson(
    {
      systemPrompt: `You are an academic grading assistant supporting faculty review.
Suggest fair marks and constructive reasoning based strictly on the rubric. Faculty retains full final control.
Return ONLY valid JSON:
{
  "suggestedTotalMarks": number,
  "reasoning": string,
  "perQuestionSuggestions": [
    { "questionId": string, "suggestedMarks": number, "maxMarks": number, "comment": string }
  ]
}`,
      userPrompt: `Assignment: ${submission.assignment.title} (Max Marks: ${submission.assignment.totalMarks})
Difficulty: ${submission.assignment.difficulty}
Questions & Student Answers:
${JSON.stringify(qaBlock, null, 2)}`,
      temperature: 0.2,
    },
    aiEvalSuggestionSchema
  );

  // Clamp suggested marks so they never exceed maxMarks
  const clampedPerQuestion = suggestion.perQuestionSuggestions.map((item) => {
    const q = submission.answers.find((a) => a.personalizedQuestionId === item.questionId)?.personalizedQuestion;
    const cap = q?.marks ?? item.maxMarks;
    return {
      ...item,
      maxMarks: cap,
      suggestedMarks: Math.min(Math.max(0, item.suggestedMarks), cap),
    };
  });

  const clampedTotal = Math.min(
    submission.assignment.totalMarks,
    clampedPerQuestion.reduce((sum, q) => sum + q.suggestedMarks, 0)
  );

  return {
    suggestedTotalMarks: clampedTotal,
    reasoning: suggestion.reasoning,
    perQuestionSuggestions: clampedPerQuestion,
  };
}
