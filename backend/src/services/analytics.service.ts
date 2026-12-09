import { AssignmentStatus, SubmissionStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';

export async function getFacultyAnalytics(
  facultyId: string,
  filters?: { subjectId?: string; startDate?: string; endDate?: string }
) {
  const assignmentWhere: Record<string, unknown> = {
    facultyId,
    ...(filters?.subjectId ? { subjectId: filters.subjectId } : {}),
  };

  if (filters?.startDate || filters?.endDate) {
    assignmentWhere.createdAt = {
      ...(filters.startDate ? { gte: new Date(filters.startDate) } : {}),
      ...(filters.endDate ? { lte: new Date(filters.endDate) } : {}),
    };
  }

  const [subjects, assignments, enrollments] = await Promise.all([
    prisma.subject.findMany({
      where: { facultyId, ...(filters?.subjectId ? { id: filters.subjectId } : {}) },
      select: { id: true, code: true, title: true },
    }),
    prisma.assignment.findMany({
      where: assignmentWhere,
      include: {
        subject: { select: { id: true, code: true, title: true } },
        topic: { select: { id: true, title: true } },
        targetStudents: {
          include: {
            student: { select: { id: true, fullName: true, email: true, studentCode: true } },
          },
        },
        submissions: {
          include: {
            student: { select: { id: true, fullName: true, email: true, studentCode: true } },
            evaluation: true,
            aiFlags: true,
          },
        },
      },
      orderBy: { deadline: 'asc' },
    }),
    prisma.enrollment.findMany({
      where: {
        subject: { facultyId, ...(filters?.subjectId ? { id: filters.subjectId } : {}) },
      },
      select: { studentId: true },
    }),
  ]);

  const uniqueStudentIds = new Set(enrollments.map((e) => e.studentId));
  const totalStudentsCount =
    uniqueStudentIds.size > 0
      ? uniqueStudentIds.size
      : await prisma.user.count({ where: { role: UserRole.STUDENT } });

  const now = new Date();
  let totalTargetPairs = 0;
  let totalCompletedPairs = 0;
  let pendingEvaluationCount = 0;
  let overdueCount = 0;
  let totalMarksAwarded = 0;
  let totalGradedMaxMarks = 0;

  const subjectPerfMap = new Map<
    string,
    { subjectId: string; code: string; title: string; marks: number; maxMarks: number; submissions: number; targets: number }
  >();

  const topicPerfMap = new Map<
    string,
    { topicId: string; title: string; subjectCode: string; marks: number; maxMarks: number; evaluatedCount: number }
  >();

  const studentStatsMap = new Map<
    string,
    {
      studentId: string;
      fullName: string;
      studentCode: string | null;
      email: string;
      assignedCount: number;
      completedCount: number;
      overdueCount: number;
      marksObtained: number;
      totalMarks: number;
    }
  >();

  const completionChart: Array<{
    assignmentId: string;
    title: string;
    subjectCode: string;
    submitted: number;
    pending: number;
    overdue: number;
    total: number;
  }> = [];

  const submissionTrendsMap = new Map<string, number>();

  for (const a of assignments) {
    const isPublished =
      a.status === AssignmentStatus.PUBLISHED ||
      a.status === AssignmentStatus.IN_PROGRESS ||
      a.status === AssignmentStatus.SUBMITTED ||
      a.status === AssignmentStatus.UNDER_REVIEW ||
      a.status === AssignmentStatus.GRADED;

    let aSubmitted = 0;
    let aPending = 0;
    let aOverdue = 0;

    for (const target of a.targetStudents) {
      const sEntry = studentStatsMap.get(target.studentId) || {
        studentId: target.studentId,
        fullName: target.student.fullName,
        studentCode: target.student.studentCode,
        email: target.student.email,
        assignedCount: 0,
        completedCount: 0,
        overdueCount: 0,
        marksObtained: 0,
        totalMarks: 0,
      };

      const sub = a.submissions.find((s) => s.studentId === target.studentId);
      const submitted =
        sub &&
        (sub.status === SubmissionStatus.SUBMITTED ||
          sub.status === SubmissionStatus.UNDER_REVIEW ||
          sub.status === SubmissionStatus.GRADED);

      if (isPublished) {
        totalTargetPairs += 1;
        sEntry.assignedCount += 1;

        if (submitted) {
          totalCompletedPairs += 1;
          aSubmitted += 1;
          sEntry.completedCount += 1;

          if (sub.submittedAt) {
            const day = sub.submittedAt.toISOString().slice(0, 10);
            submissionTrendsMap.set(day, (submissionTrendsMap.get(day) || 0) + 1);
          }
          if (sub.status === SubmissionStatus.SUBMITTED || sub.status === SubmissionStatus.UNDER_REVIEW) {
            pendingEvaluationCount += 1;
          }
        } else if (new Date(a.deadline) < now) {
          overdueCount += 1;
          aOverdue += 1;
          sEntry.overdueCount += 1;
        } else {
          aPending += 1;
        }
      }

      if (sub?.evaluation) {
        totalMarksAwarded += sub.evaluation.totalMarksAwarded;
        totalGradedMaxMarks += sub.evaluation.maxMarks;
        sEntry.marksObtained += sub.evaluation.totalMarksAwarded;
        sEntry.totalMarks += sub.evaluation.maxMarks;

        const subjPerf = subjectPerfMap.get(a.subject.id) || {
          subjectId: a.subject.id,
          code: a.subject.code,
          title: a.subject.title,
          marks: 0,
          maxMarks: 0,
          submissions: 0,
          targets: 0,
        };
        subjPerf.marks += sub.evaluation.totalMarksAwarded;
        subjPerf.maxMarks += sub.evaluation.maxMarks;
        subjPerf.submissions += 1;
        subjectPerfMap.set(a.subject.id, subjPerf);

        if (a.topic) {
          const topPerf = topicPerfMap.get(a.topic.id) || {
            topicId: a.topic.id,
            title: a.topic.title,
            subjectCode: a.subject.code,
            marks: 0,
            maxMarks: 0,
            evaluatedCount: 0,
          };
          topPerf.marks += sub.evaluation.totalMarksAwarded;
          topPerf.maxMarks += sub.evaluation.maxMarks;
          topPerf.evaluatedCount += 1;
          topicPerfMap.set(a.topic.id, topPerf);
        }
      }

      studentStatsMap.set(target.studentId, sEntry);
    }

    if (isPublished) {
      completionChart.push({
        assignmentId: a.id,
        title: a.title.length > 26 ? `${a.title.slice(0, 26)}...` : a.title,
        subjectCode: a.subject.code,
        submitted: aSubmitted,
        pending: aPending,
        overdue: aOverdue,
        total: a.targetStudents.length,
      });
    }
  }

  const allSubmissions = assignments
    .flatMap((a) =>
      a.submissions
        .filter((s) => s.status !== SubmissionStatus.DRAFT)
        .map((s) => ({
          id: s.id,
          assignmentId: a.id,
          assignmentTitle: a.title,
          subjectCode: a.subject.code,
          studentName: s.student.fullName,
          studentCode: s.student.studentCode,
          status: s.status,
          submittedAt: s.submittedAt,
          marksAwarded: s.evaluation?.totalMarksAwarded ?? null,
          maxMarks: a.totalMarks,
          pendingFlagsCount: s.aiFlags.filter((f) => f.status === 'PENDING_REVIEW').length,
        }))
    )
    .sort((x, y) => {
      const tx = x.submittedAt ? new Date(x.submittedAt).getTime() : 0;
      const ty = y.submittedAt ? new Date(y.submittedAt).getTime() : 0;
      return ty - tx;
    });

  const upcomingDeadlines = assignments
    .filter((a) => new Date(a.deadline) >= now)
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      title: a.title,
      subjectCode: a.subject.code,
      deadline: a.deadline,
      status: a.status,
      assignedCount: a.targetStudents.length,
      submittedCount: a.submissions.filter((s) => s.status !== SubmissionStatus.DRAFT).length,
    }));

  const studentsNeedingSupport = Array.from(studentStatsMap.values())
    .map((s) => {
      const averagePercentage = s.totalMarks > 0 ? Number(((s.marksObtained / s.totalMarks) * 100).toFixed(1)) : null;
      return {
        ...s,
        averagePercentage,
      };
    })
    .filter((s) => s.overdueCount > 0 || (s.averagePercentage !== null && s.averagePercentage < 65));

  const overallCompletionRate =
    totalTargetPairs > 0 ? Number(((totalCompletedPairs / totalTargetPairs) * 100).toFixed(1)) : 0;
  const averagePerformance =
    totalGradedMaxMarks > 0 ? Number(((totalMarksAwarded / totalGradedMaxMarks) * 100).toFixed(1)) : 0;

  return {
    overview: {
      totalStudents: totalStudentsCount,
      totalSubjects: subjects.length,
      totalAssignments: assignments.length,
      pendingSubmissions: pendingEvaluationCount,
      completedAssignments: assignments.filter((a) => a.status === AssignmentStatus.GRADED).length,
      overdueAssignments: overdueCount,
      overallCompletionRate,
      averagePerformance,
    },
    completionChart,
    submissionTrends: Array.from(submissionTrendsMap.entries())
      .map(([date, count]) => ({ date, submissions: count }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    subjectPerformance: Array.from(subjectPerfMap.values()).map((s) => ({
      ...s,
      averagePercentage: s.maxMarks > 0 ? Number(((s.marks / s.maxMarks) * 100).toFixed(1)) : 0,
    })),
    topicPerformance: Array.from(topicPerfMap.values()).map((t) => ({
      ...t,
      averagePercentage: t.maxMarks > 0 ? Number(((t.marks / t.maxMarks) * 100).toFixed(1)) : 0,
    })),
    recentSubmissions: allSubmissions.slice(0, 6),
    upcomingDeadlines,
    studentsNeedingSupport,
  };
}
