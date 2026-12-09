import {
  AssignmentStatus,
  DifficultyLevel,
  GenerationSource,
  QuestionSetStatus,
  QuestionType,
} from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError, NotFoundError } from '../utils/errors';
import { generateValidatedJson, isAiConfigured } from './ai.service';

const aiGeneratedQuestionItemSchema = z.object({
  orderIndex: z.number().int().min(1),
  questionType: z.nativeEnum(QuestionType),
  promptText: z.string().min(10),
  expectedRubric: z.string().min(5),
  learningObjective: z.string().min(3),
  marks: z.number().int().min(1),
});

const aiQuestionSetOutputSchema = z.object({
  questions: z.array(aiGeneratedQuestionItemSchema).min(1),
});

const SCENARIO_CONTEXTS = [
  'an undergraduate university research lab studying student study habits and test outcomes',
  'a municipal transit team analyzing daily commute duration versus passenger satisfaction',
  'a hospital wellness clinic tracking weekly exercise sessions against resting heart rate',
  'an e-commerce product team reviewing checkout latency versus completion rate',
  'an environmental monitoring group comparing tree canopy coverage with neighborhood summer temperatures',
  'a software engineering team measuring code review turnaround against defect density',
];

function buildDevFallbackQuestionPrompt(params: {
  studentIndex: number;
  questionType: QuestionType;
  difficulty: DifficultyLevel;
  topicTitle: string;
  subjectTitle: string;
  learningObjective: string;
  materialSnippet: string;
  promptHint?: string | null;
}): { promptText: string; expectedRubric: string } {
  const context = SCENARIO_CONTEXTS[params.studentIndex % SCENARIO_CONTEXTS.length];
  const difficultyNote =
    params.difficulty === DifficultyLevel.HARD
      ? 'Include boundary cases, potential limitations, and a rigorous step-by-step justification.'
      : params.difficulty === DifficultyLevel.MEDIUM
      ? 'Support your answer with clear reasoning and reference the underlying principle.'
      : 'Explain clearly in your own words with one concrete example.';

  const focusHint = params.promptHint ? ` Focus area: ${params.promptHint}.` : '';
  const sourceCue = params.materialSnippet
    ? ` Ground your explanation in the approved material concepts (${params.materialSnippet.slice(0, 120).replace(/\s+/g, ' ').trim()}...).`
    : '';

  switch (params.questionType) {
    case QuestionType.CONCEPTUAL:
      return {
        promptText: `[DEV FALLBACK · Variant ${params.studentIndex + 1}] In ${params.subjectTitle} (${params.topicTitle}), address the objective "${params.learningObjective}". Explain the core mechanism in your own words and contrast it with a common misconception.${focusHint} ${difficultyNote}${sourceCue}`,
        expectedRubric: `Accurately defines core concept for "${params.learningObjective}", avoids misconception, calibrated for ${params.difficulty} difficulty.`,
      };
    case QuestionType.SCENARIO:
      return {
        promptText: `[DEV FALLBACK · Variant ${params.studentIndex + 1}] Consider ${context}. Using "${params.topicTitle}" to satisfy "${params.learningObjective}", analyze what conclusions can and cannot be drawn from the observed pattern.${focusHint} ${difficultyNote}`,
        expectedRubric: `Applies "${params.learningObjective}" to the scenario accurately and distinguishes valid inferences from unsupported claims.`,
      };
    case QuestionType.PROBLEM_SOLVING:
      return {
        promptText: `[DEV FALLBACK · Variant ${params.studentIndex + 1}] Solve a structured problem in "${params.topicTitle}" targeting "${params.learningObjective}" using sample parameters (offset factor k=${params.studentIndex + 2}, sample size n=${(params.studentIndex + 3) * 10}). Show each intermediate step and interpret the final result.${focusHint} ${difficultyNote}`,
        expectedRubric: `Shows valid step-by-step methodology for "${params.learningObjective}" and interprets the numerical/logical outcome.`,
      };
    case QuestionType.APPLICATION:
      return {
        promptText: `[DEV FALLBACK · Variant ${params.studentIndex + 1}] Apply "${params.topicTitle}" to design a brief evaluation plan for ${context} that tests "${params.learningObjective}".${focusHint} ${difficultyNote}`,
        expectedRubric: `Translates "${params.learningObjective}" into an actionable real-world application.`,
      };
    case QuestionType.SHORT_QUIZ:
    default:
      return {
        promptText: `[DEV FALLBACK · Variant ${params.studentIndex + 1}] Briefly answer for "${params.topicTitle}": How does "${params.learningObjective}" apply when interpreting evidence in ${context}?${focusHint} ${difficultyNote}`,
        expectedRubric: `Concise, accurate statement addressing "${params.learningObjective}".`,
      };
  }
}

export async function generateQuestionSetsForAssignment(assignmentId: string, facultyId: string) {
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    include: {
      subject: true,
      chapter: true,
      topic: true,
      materials: { include: { material: true } },
      questions: { orderBy: { orderIndex: 'asc' } },
      targetStudents: { include: { student: true } },
    },
  });

  if (!assignment) {
    throw new NotFoundError('Assignment not found');
  }

  if (assignment.facultyId !== facultyId) {
    throw new AppError('You can only generate questions for your own assignments', 403, 'FORBIDDEN');
  }

  const approvedMaterials = assignment.materials
    .map((m) => m.material)
    .filter((m) => m.isApproved);

  if (approvedMaterials.length === 0) {
    throw new AppError('At least one faculty-approved study material is required for question generation', 400, 'NO_APPROVED_MATERIALS');
  }

  const materialContext = approvedMaterials
    .map((m) => `Title: ${m.title}\nContent:\n${(m.contentText || m.description || '').slice(0, 3500)}`)
    .join('\n\n---\n\n');

  const blueprintSum = assignment.questions.reduce((acc, q) => acc + q.marks, 0);
  if (blueprintSum !== assignment.totalMarks) {
    throw new AppError(
      `Blueprint question marks (${blueprintSum}) must equal assignment total marks (${assignment.totalMarks})`,
      400,
      'MARKS_MISMATCH'
    );
  }

  const aiEnabled = isAiConfigured();
  const createdSets = [];
  const usedPrompts: string[] = [];

  for (let i = 0; i < assignment.targetStudents.length; i++) {
    const target = assignment.targetStudents[i];
    let generationSource: GenerationSource = aiEnabled ? GenerationSource.AI : GenerationSource.DEV_FALLBACK;
    let generationLog = aiEnabled
      ? 'Generated via configured server-side AI provider.'
      : 'DEV_FALLBACK: External AI_PROVIDER/AI_API_KEY not configured; generated deterministic syllabus-aligned variant.';

    let generatedItems: Array<{
      orderIndex: number;
      questionType: QuestionType;
      promptText: string;
      expectedRubric: string;
      learningObjective: string;
      marks: number;
    }> = [];

    if (aiEnabled) {
      try {
        const systemPrompt = `You are INTELLA's academic assessment generator.
Generate a personalized set of questions for ONE student based strictly on the provided faculty-approved study materials.
Rules:
1. Assess the exact same learning objectives at the exact same ${assignment.difficulty} difficulty level.
2. Match each blueprint slot's exact orderIndex, questionType, and marks.
3. Do NOT repeat identical wording or scenarios already used for previous students.
4. Stay strictly within the syllabus and approved materials.
5. Output ONLY valid JSON: { "questions": [ { "orderIndex": number, "questionType": "...", "promptText": "...", "expectedRubric": "...", "learningObjective": "...", "marks": number } ] }`;

        const userPrompt = `Subject: ${assignment.subject.title} (${assignment.subject.code})
Chapter: ${assignment.chapter?.title || 'N/A'}
Topic: ${assignment.topic?.title || 'General'}
Learning Objectives: ${assignment.learningObjectives.join(' | ')}
Difficulty: ${assignment.difficulty}
Instructions: ${assignment.instructions}
Student Variant Index: ${i + 1} (for ${target.student.fullName})

Question Blueprint Slots (MUST preserve exact orderIndex, questionType, and marks):
${JSON.stringify(
  assignment.questions.map((q) => ({
    orderIndex: q.orderIndex,
    questionType: q.questionType,
    marks: q.marks,
    promptHint: q.promptHint,
  }))
)}

Previously generated prompts to avoid repeating:
${usedPrompts.slice(-6).join('\n')}

Faculty-Approved Study Materials:
${materialContext}`;

        const aiResult = await generateValidatedJson(
          { systemPrompt, userPrompt, temperature: 0.7 },
          aiQuestionSetOutputSchema
        );

        const aiSum = aiResult.questions.reduce((acc, q) => acc + q.marks, 0);
        if (aiResult.questions.length !== assignment.questions.length || aiSum !== assignment.totalMarks) {
          throw new Error('AI response question count or marks sum did not match blueprint');
        }

        generatedItems = aiResult.questions;
      } catch (err) {
        generationSource = GenerationSource.DEV_FALLBACK;
        generationLog = `AI provider failed (${err instanceof Error ? err.message : 'unknown error'}); fell back to DEV_FALLBACK generator.`;
      }
    }

    if (generatedItems.length === 0) {
      generatedItems = assignment.questions.map((bp, qIdx) => {
        const lo = assignment.learningObjectives[qIdx % assignment.learningObjectives.length];
        const fallback = buildDevFallbackQuestionPrompt({
          studentIndex: i + qIdx,
          questionType: bp.questionType,
          difficulty: assignment.difficulty,
          topicTitle: assignment.topic?.title || assignment.subject.title,
          subjectTitle: assignment.subject.title,
          learningObjective: lo,
          materialSnippet: approvedMaterials[0]?.contentText || approvedMaterials[0]?.description || '',
          promptHint: bp.promptHint,
        });
        return {
          orderIndex: bp.orderIndex,
          questionType: bp.questionType,
          promptText: fallback.promptText,
          expectedRubric: fallback.expectedRubric,
          learningObjective: lo,
          marks: bp.marks,
        };
      });
    }

    usedPrompts.push(...generatedItems.map((q) => q.promptText));

    const savedSet = await prisma.$transaction(async (tx) => {
      await tx.studentQuestionSet.deleteMany({
        where: { assignmentId: assignment.id, studentId: target.studentId },
      });

      return tx.studentQuestionSet.create({
        data: {
          assignmentId: assignment.id,
          studentId: target.studentId,
          status: QuestionSetStatus.GENERATED,
          generationSource,
          generationLog,
          questions: {
            create: generatedItems.map((item, idx) => ({
              blueprintQuestionId: assignment.questions[idx]?.id || null,
              questionType: item.questionType,
              promptText: item.promptText,
              expectedRubric: item.expectedRubric,
              learningObjective: item.learningObjective,
              marks: assignment.questions[idx]?.marks ?? item.marks,
              orderIndex: assignment.questions[idx]?.orderIndex ?? item.orderIndex,
            })),
          },
        },
        include: {
          student: { select: { id: true, fullName: true, email: true, studentCode: true } },
          questions: { orderBy: { orderIndex: 'asc' } },
        },
      });
    });

    createdSets.push(savedSet);
  }

  await prisma.assignment.update({
    where: { id: assignment.id },
    data: { status: AssignmentStatus.PENDING_APPROVAL },
  });

  return createdSets;
}

export async function regenerateSinglePersonalizedQuestion(questionId: string, facultyId: string) {
  const existing = await prisma.personalizedQuestion.findUnique({
    where: { id: questionId },
    include: {
      questionSet: {
        include: {
          assignment: {
            include: {
              subject: true,
              topic: true,
              materials: { include: { material: true } },
            },
          },
          student: true,
        },
      },
    },
  });

  if (!existing) {
    throw new NotFoundError('Personalized question not found');
  }

  const assignment = existing.questionSet.assignment;
  if (assignment.facultyId !== facultyId) {
    throw new AppError('Unauthorized to modify this question', 403, 'FORBIDDEN');
  }

  const approvedMaterial = assignment.materials.find((m) => m.material.isApproved)?.material;
  const lo = existing.learningObjective || assignment.learningObjectives[0] || 'Core Topic Objective';
  const variantSeed = Math.floor(Math.random() * 100) + 1;

  if (isAiConfigured() && approvedMaterial) {
    const singleSchema = z.object({
      promptText: z.string().min(10),
      expectedRubric: z.string().min(5),
    });

    try {
      const result = await generateValidatedJson(
        {
          systemPrompt:
            'Regenerate ONE fresh personalized assessment question at the same difficulty and learning objective, avoiding the previous wording. Return ONLY JSON: { "promptText": "...", "expectedRubric": "..." }',
          userPrompt: `Subject: ${assignment.subject.title}
Topic: ${assignment.topic?.title || 'General'}
Learning Objective: ${lo}
Difficulty: ${assignment.difficulty}
Question Type: ${existing.questionType}
Marks: ${existing.marks}
Previous Question to Replace: ${existing.promptText}
Approved Material: ${(approvedMaterial.contentText || approvedMaterial.description || '').slice(0, 3000)}`,
          temperature: 0.8,
        },
        singleSchema
      );

      return prisma.personalizedQuestion.update({
        where: { id: questionId },
        data: {
          promptText: result.promptText,
          expectedRubric: result.expectedRubric,
          isEditedByFaculty: false,
        },
      });
    } catch {
      // Fall through to clearly labelled dev fallback
    }
  }

  const fallback = buildDevFallbackQuestionPrompt({
    studentIndex: variantSeed,
    questionType: existing.questionType,
    difficulty: assignment.difficulty,
    topicTitle: assignment.topic?.title || assignment.subject.title,
    subjectTitle: assignment.subject.title,
    learningObjective: lo,
    materialSnippet: approvedMaterial?.contentText || approvedMaterial?.description || '',
    promptHint: 'Fresh regenerated variant',
  });

  return prisma.personalizedQuestion.update({
    where: { id: questionId },
    data: {
      promptText: fallback.promptText,
      expectedRubric: fallback.expectedRubric,
      isEditedByFaculty: false,
    },
  });
}
