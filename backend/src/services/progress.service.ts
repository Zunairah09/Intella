import { AssignmentStatus, SubmissionStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

const VISIBLE_STUDENT_ASSIGNMENT_STATUSES: AssignmentStatus[] = [
  AssignmentStatus.PUBLISHED,
  AssignmentStatus.IN_PROGRESS,
  AssignmentStatus.SUBMITTED,
  AssignmentStatus.UNDER_REVIEW,
  AssignmentStatus.GRADED,
];

export async function calculateStudentProgress(studentId: string) {
  const targets = await prisma.assignmentTarget.findMany({
    where: {
      studentId,
      assignment: {
        status: { in: VISIBLE_STUDENT_ASSIGNMENT_STATUSES },
      },
    },
    include: {
      assignment: {
        include: {
          subject: { select: { id: true, code: true, title: true } },
          topic: { select: { id: true, title: true } },
          submissions: {
            where: { studentId },
            include: {
              evaluation: true,
            },
          },
        },
      },
    },
    orderBy: { assignment: { deadline: 'asc' } },
  });

  const now = new Date();
  let totalAssignments = targets.length;
  let completedAssignments = 0;
  let pendingAssignments = 0;
  let overdueAssignments = 0;
  let marksObtained = 0;
  let totalPossibleMarksGraded = 0;

  const subjectMap = new Map<
    string,
    {
      subjectId: string;
      code: string;
      title: string;
      assignmentsCount: number;
      completedCount: number;
      marksObtained: number;
      totalMarks: number;
    }
  >();

  const topicMap = new Map<
    string,
    {
      topicId: string;
      title: string;
      subjectCode: string;
      assignmentsCount: number;
      completedCount: number;
      marksObtained: number;
      totalMarks: number;
    }
  >();

  const assignmentBreakdown: Array<{
    assignmentId: string;
    title: string;
    subjectCode: string;
    subjectTitle: string;
    topicTitle: string | null;
    deadline: Date;
    status: string;
    marksObtained: number | null;
    totalMarks: number;
    isOverdue: boolean;
  }> = [];

  for (const target of targets) {
    const a = target.assignment;
    const submission = a.submissions[0] || null;
    const isSubmitted =
      submission &&
      (submission.status === SubmissionStatus.SUBMITTED ||
        submission.status === SubmissionStatus.UNDER_REVIEW ||
        submission.status === SubmissionStatus.GRADED);

    const isOverdue = !isSubmitted && new Date(a.deadline) < now;
    if (isSubmitted) {
      completedAssignments += 1;
    } else if (isOverdue) {
      overdueAssignments += 1;
      pendingAssignments += 1;
    } else {
      pendingAssignments += 1;
    }

    const evaluation = submission?.evaluation;
    const releasedMarks = evaluation && evaluation.isReleased ? evaluation.totalMarksAwarded : null;

    if (releasedMarks !== null) {
      marksObtained += releasedMarks;
      totalPossibleMarksGraded += a.totalMarks;
    }

    // Subject aggregation
    const subjEntry = subjectMap.get(a.subject.id) || {
      subjectId: a.subject.id,
      code: a.subject.code,
      title: a.subject.title,
      assignmentsCount: 0,
      completedCount: 0,
      marksObtained: 0,
      totalMarks: 0,
    };
    subjEntry.assignmentsCount += 1;
    if (isSubmitted) subjEntry.completedCount += 1;
    if (releasedMarks !== null) {
      subjEntry.marksObtained += releasedMarks;
      subjEntry.totalMarks += a.totalMarks;
    }
    subjectMap.set(a.subject.id, subjEntry);

    // Topic aggregation
    if (a.topic) {
      const topicEntry = topicMap.get(a.topic.id) || {
        topicId: a.topic.id,
        title: a.topic.title,
        subjectCode: a.subject.code,
        assignmentsCount: 0,
        completedCount: 0,
        marksObtained: 0,
        totalMarks: 0,
      };
      topicEntry.assignmentsCount += 1;
      if (isSubmitted) topicEntry.completedCount += 1;
      if (releasedMarks !== null) {
        topicEntry.marksObtained += releasedMarks;
        topicEntry.totalMarks += a.totalMarks;
      }
      topicMap.set(a.topic.id, topicEntry);
    }

    assignmentBreakdown.push({
      assignmentId: a.id,
      title: a.title,
      subjectCode: a.subject.code,
      subjectTitle: a.subject.title,
      topicTitle: a.topic?.title || null,
      deadline: a.deadline,
      status: submission ? submission.status : isOverdue ? 'OVERDUE' : 'PENDING',
      marksObtained: releasedMarks,
      totalMarks: a.totalMarks,
      isOverdue,
    });
  }

  const averagePercentage =
    totalPossibleMarksGraded > 0 ? Number(((marksObtained / totalPossibleMarksGraded) * 100).toFixed(1)) : 0;
  const completionRate =
    totalAssignments > 0 ? Number(((completedAssignments / totalAssignments) * 100).toFixed(1)) : 0;

  return {
    summary: {
      totalAssignments,
      completedAssignments,
      pendingAssignments,
      overdueAssignments,
      marksObtained: Number(marksObtained.toFixed(2)),
      totalMarks: totalPossibleMarksGraded,
      averagePercentage,
      completionRate,
    },
    subjectPerformance: Array.from(subjectMap.values()).map((s) => ({
      ...s,
      averagePercentage: s.totalMarks > 0 ? Number(((s.marksObtained / s.totalMarks) * 100).toFixed(1)) : 0,
      completionRate: s.assignmentsCount > 0 ? Number(((s.completedCount / s.assignmentsCount) * 100).toFixed(1)) : 0,
    })),
    topicPerformance: Array.from(topicMap.values()).map((t) => ({
      ...t,
      averagePercentage: t.totalMarks > 0 ? Number(((t.marksObtained / t.totalMarks) * 100).toFixed(1)) : 0,
    })),
    assignments: assignmentBreakdown,
  };
}
