import { vi } from 'vitest';
import path from 'path';
import fs from 'fs';

// Ensure test env defaults
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-for-intella-suite';
process.env.AI_PROVIDER = 'none';
process.env.AI_API_KEY = '';
process.env.UPLOAD_DIR = path.resolve(process.cwd(), './uploads-test');

if (!fs.existsSync(process.env.UPLOAD_DIR)) {
  fs.mkdirSync(process.env.UPLOAD_DIR, { recursive: true });
}

const { mockPrisma } = vi.hoisted(() => {
  if (process.env.RUN_INTEGRATION_PG === 'true') {
    return { mockPrisma: null };
  }

  const store: Record<string, any[]> = {
    user: [],
    subject: [],
    chapter: [],
    topic: [],
    enrollment: [],
    studyMaterial: [],
    assignment: [],
    assignmentMaterial: [],
    assignmentTarget: [],
    assignmentQuestion: [],
    studentQuestionSet: [],
    personalizedQuestion: [],
    submission: [],
    submissionAnswer: [],
    evaluation: [],
    evaluationHistory: [],
    aiFlag: [],
    aiConversation: [],
    aiMessage: [],
    notification: [],
    auditLog: [],
  };

  let idSeq = 1;
  const genUuid = () => {
    const n = (idSeq++).toString(16).padStart(12, '0');
    return `00000000-0000-4000-8000-${n}`;
  };

  function matchesWhere(row: any, where: any): boolean {
    if (!where) return true;
    for (const [k, v] of Object.entries(where)) {
      if (v === undefined) continue;
      if (k === 'OR' && Array.isArray(v)) {
        if (!v.some((sub) => matchesWhere(row, sub))) return false;
        continue;
      }
      if (k === 'assignmentId_studentId' && typeof v === 'object' && v !== null) {
        if (row.assignmentId !== (v as any).assignmentId || row.studentId !== (v as any).studentId) return false;
        continue;
      }
      if (k === 'submissionId_personalizedQuestionId' && typeof v === 'object' && v !== null) {
        if (row.submissionId !== (v as any).submissionId || row.personalizedQuestionId !== (v as any).personalizedQuestionId)
          return false;
        continue;
      }
      if (typeof v === 'object' && v !== null && !(v instanceof Date)) {
        const val = v as any;
        if ('in' in val) {
          if (!val.in.includes(row[k])) return false;
          continue;
        }
        if ('not' in val) {
          if (row[k] === val.not) return false;
          continue;
        }
        if ('contains' in val) {
          const hay = String(row[k] || '').toLowerCase();
          if (!hay.includes(String(val.contains).toLowerCase())) return false;
          continue;
        }
        if ('some' in val) {
          if (k === 'enrollments') {
            const matched = store.enrollment.some((e) => e.studentId === row.id && matchesWhere(e, val.some));
            if (!matched) return false;
            continue;
          }
        }
        if (k === 'subject') {
          const subj = store.subject.find((s) => s.id === row.subjectId);
          if (!subj || !matchesWhere(subj, val)) return false;
          continue;
        }
        if (k === 'assignment') {
          const assign = store.assignment.find((a) => a.id === row.assignmentId);
          if (!assign || !matchesWhere(assign, val)) return false;
          continue;
        }
      }
      if (row[k] !== v) return false;
    }
    return true;
  }

  function hydrate(model: string, row: any, include?: any): any {
    if (!row) return null;
    const copy = { ...row };
    if (!include) return copy;

    if (model === 'user') {
      if (include.enrollments) {
        copy.enrollments = store.enrollment
          .filter((e) => e.studentId === row.id)
          .map((e) => ({
            ...e,
            subject: store.subject.find((s) => s.id === e.subjectId) || null,
          }));
      }
      if (include.submissions) {
        copy.submissions = store.submission
          .filter((s) => s.studentId === row.id)
          .map((s) => hydrate('submission', s, include.submissions.include));
      }
    }

    if (model === 'subject') {
      if (include.faculty) copy.faculty = store.user.find((u) => u.id === row.facultyId) || null;
      if (include.chapters) {
        copy.chapters = store.chapter
          .filter((c) => c.subjectId === row.id)
          .map((c) => hydrate('chapter', c, include.chapters.include));
      }
      if (include.enrollments) {
        copy.enrollments = store.enrollment
          .filter((e) => e.subjectId === row.id)
          .map((e) => ({ ...e, student: store.user.find((u) => u.id === e.studentId) || null }));
      }
      if (include.materials) {
        copy.materials = store.studyMaterial.filter((m) => m.subjectId === row.id);
      }
      if (include._count) {
        copy._count = {
          chapters: store.chapter.filter((c) => c.subjectId === row.id).length,
          enrollments: store.enrollment.filter((e) => e.subjectId === row.id).length,
          materials: store.studyMaterial.filter((m) => m.subjectId === row.id).length,
          assignments: store.assignment.filter((a) => a.subjectId === row.id).length,
        };
      }
    }

    if (model === 'chapter') {
      if (include.subject) copy.subject = store.subject.find((s) => s.id === row.subjectId) || null;
      if (include.topics) {
        copy.topics = store.topic
          .filter((t) => t.chapterId === row.id)
          .map((t) => hydrate('topic', t, include.topics.include));
      }
    }

    if (model === 'topic') {
      if (include.materials) {
        copy.materials = store.studyMaterial.filter((m) => m.topicId === row.id);
      }
    }

    if (model === 'studyMaterial') {
      if (include.subject) {
        copy.subject = hydrate('subject', store.subject.find((s) => s.id === row.subjectId), include.subject.include);
      }
      if (include.chapter) copy.chapter = store.chapter.find((c) => c.id === row.chapterId) || null;
      if (include.topic) copy.topic = store.topic.find((t) => t.id === row.topicId) || null;
      if (include.uploadedBy) copy.uploadedBy = store.user.find((u) => u.id === row.uploadedById) || null;
    }

    if (model === 'assignment') {
      if (include.subject) copy.subject = store.subject.find((s) => s.id === row.subjectId) || null;
      if (include.chapter) copy.chapter = store.chapter.find((c) => c.id === row.chapterId) || null;
      if (include.topic) copy.topic = store.topic.find((t) => t.id === row.topicId) || null;
      if (include.questions) copy.questions = store.assignmentQuestion.filter((q) => q.assignmentId === row.id);
      if (include.materials) {
        copy.materials = store.assignmentMaterial
          .filter((am) => am.assignmentId === row.id)
          .map((am) => ({ ...am, material: store.studyMaterial.find((m) => m.id === am.materialId) || null }));
      }
      if (include.targetStudents) {
        let ts = store.assignmentTarget.filter((t) => t.assignmentId === row.id);
        if (include.targetStudents.where) ts = ts.filter((t) => matchesWhere(t, include.targetStudents.where));
        copy.targetStudents = ts.map((t) => ({ ...t, student: store.user.find((u) => u.id === t.studentId) || null }));
      }
      if (include.questionSets) {
        let qss = store.studentQuestionSet.filter((qs) => qs.assignmentId === row.id);
        if (include.questionSets.where) qss = qss.filter((qs) => matchesWhere(qs, include.questionSets.where));
        copy.questionSets = qss.map((qs) => hydrate('studentQuestionSet', qs, include.questionSets.include));
      }
      if (include.submissions) {
        let subs = store.submission.filter((s) => s.assignmentId === row.id);
        if (include.submissions.where) subs = subs.filter((s) => matchesWhere(s, include.submissions.where));
        copy.submissions = subs.map((s) => hydrate('submission', s, include.submissions.include));
      }
      if (include._count) {
        copy._count = {
          targetStudents: store.assignmentTarget.filter((t) => t.assignmentId === row.id).length,
          questionSets: store.studentQuestionSet.filter((qs) => qs.assignmentId === row.id).length,
          submissions: store.submission.filter((s) => s.assignmentId === row.id).length,
        };
      }
    }

    if (model === 'assignmentTarget') {
      if (include.assignment) {
        copy.assignment = hydrate(
          'assignment',
          store.assignment.find((a) => a.id === row.assignmentId),
          include.assignment.include
        );
      }
      if (include.student) copy.student = store.user.find((u) => u.id === row.studentId) || null;
    }

    if (model === 'studentQuestionSet') {
      if (include.student) copy.student = store.user.find((u) => u.id === row.studentId) || null;
      if (include.assignment) {
        copy.assignment = hydrate(
          'assignment',
          store.assignment.find((a) => a.id === row.assignmentId),
          include.assignment.include
        );
      }
      if (include.questions) {
        copy.questions = store.personalizedQuestion
          .filter((q) => q.questionSetId === row.id)
          .sort((a, b) => a.orderIndex - b.orderIndex);
      }
    }

    if (model === 'personalizedQuestion') {
      if (include.questionSet) {
        copy.questionSet = hydrate(
          'studentQuestionSet',
          store.studentQuestionSet.find((qs) => qs.id === row.questionSetId),
          include.questionSet.include
        );
      }
    }

    if (model === 'submission') {
      if (include.student) copy.student = store.user.find((u) => u.id === row.studentId) || null;
      if (include.assignment) {
        copy.assignment = hydrate(
          'assignment',
          store.assignment.find((a) => a.id === row.assignmentId),
          include.assignment.include
        );
      }
      if (include.questionSet) {
        copy.questionSet = hydrate(
          'studentQuestionSet',
          store.studentQuestionSet.find((qs) => qs.id === row.questionSetId),
          include.questionSet.include
        );
      }
      if (include.answers) {
        copy.answers = store.submissionAnswer
          .filter((a) => a.submissionId === row.id)
          .map((a) => ({
            ...a,
            personalizedQuestion: store.personalizedQuestion.find((pq) => pq.id === a.personalizedQuestionId) || null,
          }));
      }
      if (include.evaluation) {
        const ev = store.evaluation.find((e) => e.submissionId === row.id) || null;
        copy.evaluation = ev ? hydrate('evaluation', ev, include.evaluation.include) : null;
      }
      if (include.aiFlags) {
        copy.aiFlags = store.aiFlag.filter((f) => f.submissionId === row.id);
      }
    }

    if (model === 'evaluation') {
      if (include.history) {
        copy.history = store.evaluationHistory
          .filter((h) => h.evaluationId === row.id)
          .map((h) => ({ ...h, evaluator: store.user.find((u) => u.id === h.evaluatorId) || null }));
      }
    }

    if (model === 'aiFlag') {
      if (include.submission) {
        copy.submission = hydrate(
          'submission',
          store.submission.find((s) => s.id === row.submissionId),
          include.submission.include
        );
      }
    }

    if (model === 'aiConversation') {
      if (include.messages) copy.messages = store.aiMessage.filter((m) => m.conversationId === row.id);
      if (include.assignment) copy.assignment = store.assignment.find((a) => a.id === row.assignmentId) || null;
    }

    return copy;
  }

  function makeModelProxy(model: string) {
    const table = () => store[model];

    return {
      findMany: async (args: any = {}) => {
        let rows = table().filter((r) => matchesWhere(r, args.where));
        if (args.skip) rows = rows.slice(args.skip);
        if (args.take) rows = rows.slice(0, args.take);
        return rows.map((r) => hydrate(model, r, args.include));
      },
      findUnique: async (args: any = {}) => {
        const found = table().find((r) => matchesWhere(r, args.where));
        return found ? hydrate(model, found, args.include) : null;
      },
      findFirst: async (args: any = {}) => {
        const found = table().find((r) => matchesWhere(r, args.where));
        return found ? hydrate(model, found, args.include) : null;
      },
      count: async (args: any = {}) => {
        return table().filter((r) => matchesWhere(r, args.where)).length;
      },
      create: async (args: any) => {
        const now = new Date();
        const data = { ...args.data };
        const nestedQuestions = data.questions?.create;
        if (nestedQuestions) delete data.questions;
        const nestedAnswers = data.answers?.create;
        if (nestedAnswers) delete data.answers;

        const row = {
          id: data.id || genUuid(),
          createdAt: now,
          updatedAt: now,
          ...data,
        };
        if (model === 'studyMaterial' && row.isApproved === undefined) row.isApproved = true;
        if (model === 'user' && row.status === undefined) row.status = 'ACTIVE';
        if (model === 'assignment' && row.status === undefined) row.status = 'DRAFT';

        table().push(row);

        if (model === 'studentQuestionSet' && Array.isArray(nestedQuestions)) {
          for (const nq of nestedQuestions) {
            store.personalizedQuestion.push({
              id: genUuid(),
              questionSetId: row.id,
              createdAt: now,
              updatedAt: now,
              isEditedByFaculty: false,
              ...nq,
            });
          }
        }
        if (model === 'submission' && Array.isArray(nestedAnswers)) {
          for (const na of nestedAnswers) {
            store.submissionAnswer.push({
              id: genUuid(),
              submissionId: row.id,
              updatedAt: now,
              ...na,
            });
          }
        }

        return hydrate(model, row, args.include);
      },
      createMany: async (args: any) => {
        const items = args.data || [];
        const now = new Date();
        for (const item of items) {
          table().push({ id: genUuid(), createdAt: now, updatedAt: now, ...item });
        }
        return { count: items.length };
      },
      update: async (args: any) => {
        const idx = table().findIndex((r) => matchesWhere(r, args.where));
        if (idx === -1) throw new Error(`Not found in ${model}`);
        table()[idx] = { ...table()[idx], ...args.data, updatedAt: new Date() };
        return hydrate(model, table()[idx], args.include);
      },
      updateMany: async (args: any) => {
        let count = 0;
        for (let i = 0; i < table().length; i++) {
          if (matchesWhere(table()[i], args.where)) {
            table()[i] = { ...table()[i], ...args.data, updatedAt: new Date() };
            count++;
          }
        }
        return { count };
      },
      upsert: async (args: any) => {
        const idx = table().findIndex((r) => matchesWhere(r, args.where));
        if (idx >= 0) {
          table()[idx] = { ...table()[idx], ...args.update, updatedAt: new Date() };
          return hydrate(model, table()[idx], args.include);
        }
        return makeModelProxy(model).create({ data: args.create, include: args.include });
      },
      delete: async (args: any) => {
        const idx = table().findIndex((r) => matchesWhere(r, args.where));
        if (idx === -1) throw new Error(`Not found in ${model}`);
        const [removed] = table().splice(idx, 1);
        return removed;
      },
      deleteMany: async (args: any = {}) => {
        const before = table().length;
        store[model] = table().filter((r) => !matchesWhere(r, args.where));
        return { count: before - store[model].length };
      },
    };
  }

  const instance: any = {
    $connect: async () => undefined,
    $disconnect: async () => undefined,
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(instance),
  };

  for (const key of Object.keys(store)) {
    instance[key] = makeModelProxy(key);
  }

  return { mockPrisma: instance };
});

if (mockPrisma) {
  vi.mock('../src/config/prisma', () => ({
    prisma: mockPrisma,
  }));
}
