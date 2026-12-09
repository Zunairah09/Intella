import { AiActionType, AiMessageSender } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError, ForbiddenError, NotFoundError } from '../utils/errors';
import { generateTextCompletion, isAiConfigured } from './ai.service';

const ACTION_INSTRUCTIONS: Record<AiActionType, string> = {
  HINT: 'Give a concise, progressive conceptual hint that nudges the student toward the next step without revealing the final answer.',
  EXPLAIN: 'Explain the underlying concept clearly using the faculty-approved study material, then ask a short check-for-understanding question.',
  SIMPLIFY: 'Re-explain the concept in simpler, step-by-step plain language with a relatable analogy.',
  GUIDING_QUESTION: 'Ask 1-2 Socratic guiding questions that help the student break the problem down on their own.',
  UNDERSTAND_MISTAKE: 'Help the student identify conceptual gaps or reasoning errors in their current attempt without writing the corrected final answer for them.',
  GENERAL: 'Provide helpful, guided academic coaching strictly grounded in the approved study materials without completing the assignment.',
};

export async function processStudentAiAssistance(params: {
  studentId: string;
  assignmentId?: string | null;
  personalizedQuestionId?: string | null;
  conversationId?: string | null;
  actionType: AiActionType;
  message: string;
  studentAttempt?: string;
}) {
  if (!isAiConfigured()) {
    throw new AppError(
      'The AI Learning Assistant is currently unavailable because no external AI provider (AI_PROVIDER / AI_API_KEY) is configured on the server.',
      503,
      'AI_PROVIDER_UNAVAILABLE'
    );
  }

  let materialContext = '';
  let sourceTitle = 'Enrolled Subject Approved Materials';
  let assignmentContext = '';

  if (params.assignmentId) {
    const assignment = await prisma.assignment.findUnique({
      where: { id: params.assignmentId },
      include: {
        subject: true,
        topic: true,
        targetStudents: { where: { studentId: params.studentId } },
        materials: { include: { material: true } },
      },
    });

    if (!assignment) {
      throw new NotFoundError('Assignment not found');
    }

    if (assignment.targetStudents.length === 0) {
      throw new ForbiddenError('You are not assigned to this assignment');
    }

    const approvedMaterials = assignment.materials
      .map((m) => m.material)
      .filter((m) => m.isApproved);

    sourceTitle = approvedMaterials.map((m) => m.title).join(', ') || sourceTitle;
    materialContext = approvedMaterials
      .map((m) => `### ${m.title}\n${(m.contentText || m.description || '').slice(0, 3000)}`)
      .join('\n\n');

    assignmentContext = `Assignment: ${assignment.title}\nSubject: ${assignment.subject.title}\nTopic: ${assignment.topic?.title || 'General'}\nLearning Objectives: ${assignment.learningObjectives.join('; ')}`;
  } else {
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId: params.studentId },
      select: { subjectId: true },
    });
    const subjectIds = enrollments.map((e) => e.subjectId);
    const materials = await prisma.studyMaterial.findMany({
      where: { subjectId: { in: subjectIds }, isApproved: true },
      take: 5,
      orderBy: { updatedAt: 'desc' },
    });
    sourceTitle = materials.map((m) => m.title).join(', ') || sourceTitle;
    materialContext = materials
      .map((m) => `### ${m.title}\n${(m.contentText || m.description || '').slice(0, 2000)}`)
      .join('\n\n');
  }

  let questionContext = '';
  if (params.personalizedQuestionId) {
    const pq = await prisma.personalizedQuestion.findUnique({
      where: { id: params.personalizedQuestionId },
      include: { questionSet: true },
    });
    if (!pq || pq.questionSet.studentId !== params.studentId) {
      throw new ForbiddenError('Cannot access this personalized question');
    }
    questionContext = `Active Student Question (${pq.questionType}, ${pq.marks} marks): ${pq.promptText}`;
  }

  let conversation = params.conversationId
    ? await prisma.aiConversation.findUnique({
        where: { id: params.conversationId },
        include: { messages: { orderBy: { createdAt: 'asc' }, take: 12 } },
      })
    : null;

  if (conversation && conversation.studentId !== params.studentId) {
    throw new ForbiddenError('You cannot access another student conversation');
  }

  if (!conversation) {
    conversation = await prisma.aiConversation.create({
      data: {
        studentId: params.studentId,
        assignmentId: params.assignmentId || null,
        title: params.message.slice(0, 60),
      },
      include: { messages: true },
    });
  }

  const historyText = conversation.messages
    .map((m) => `${m.sender}: ${m.content}`)
    .join('\n');

  const systemPrompt = `You are INTELLA's Guided AI Learning Assistant.
Philosophy: Help students understand concepts and reason independently — NEVER give the complete final answer to an active assignment question.
Rules:
1. Use ONLY the provided faculty-approved study materials as your factual knowledge source. Do not invent facts outside the syllabus.
2. Mode instruction (${params.actionType}): ${ACTION_INSTRUCTIONS[params.actionType]}
3. Keep responses encouraging, structured, concise (under 220 words), and pedagogically sound.`;

  const userPrompt = `${assignmentContext}
${questionContext}

Approved Study Materials:
${materialContext || 'No approved material text provided; focus on asking clarifying questions about the concept.'}

Recent Conversation:
${historyText || 'None'}

Student Request (${params.actionType}): ${params.message}
${params.studentAttempt ? `Student's Current Attempt:\n${params.studentAttempt}` : ''}`;

  const assistantReply = await generateTextCompletion({
    systemPrompt,
    userPrompt,
    temperature: 0.4,
    maxTokens: 700,
  });

  const saved = await prisma.$transaction(async (tx) => {
    await tx.aiMessage.create({
      data: {
        conversationId: conversation!.id,
        sender: AiMessageSender.STUDENT,
        actionType: params.actionType,
        content: params.message,
      },
    });

    const replyMsg = await tx.aiMessage.create({
      data: {
        conversationId: conversation!.id,
        sender: AiMessageSender.ASSISTANT,
        actionType: params.actionType,
        content: assistantReply,
        sourceUsed: sourceTitle,
      },
    });

    await tx.aiConversation.update({
      where: { id: conversation!.id },
      data: { updatedAt: new Date() },
    });

    return replyMsg;
  });

  return {
    conversationId: conversation.id,
    message: saved,
    sourceUsed: sourceTitle,
  };
}
