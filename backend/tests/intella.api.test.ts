import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';

describe('INTELLA End-to-End API & Security Workflows', () => {
  let facultyToken = '';
  let facultyId = '';
  let student1Token = '';
  let student1Id = '';
  let student2Token = '';
  let student2Id = '';

  let subjectId = '';
  let chapterId = '';
  let topicId = '';
  let materialId = '';
  let assignmentId = '';
  let student1QuestionId = '';
  let student2QuestionSetId = '';
  let submission1Id = '';
  let aiFlagId = '';

  beforeAll(async () => {
    // Register faculty
    const facRes = await request(app).post('/api/v1/auth/register').send({
      email: 'prof.vance@intella.edu',
      password: 'Password123!',
      fullName: 'Dr. Elena Vance',
      role: 'FACULTY',
      department: 'Statistics',
    });
    expect(facRes.status).toBe(201);
    facultyToken = facRes.body.data.token;
    facultyId = facRes.body.data.user.id;
  });

  it('1. Faculty login & current user verification', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'prof.vance@intella.edu',
      password: 'Password123!',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('FACULTY');
    facultyToken = res.body.data.token;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.id).toBe(facultyId);
  });

  it('2. Faculty creates student accounts & student login works', async () => {
    const s1Create = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        email: 'aarav@intella.edu',
        password: 'Student123!',
        fullName: 'Aarav Patel',
        role: 'STUDENT',
        studentCode: 'INT-101',
        classYear: 'Year 2',
      });
    expect(s1Create.status).toBe(201);
    student1Id = s1Create.body.data.id;

    const s2Create = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        email: 'maya@intella.edu',
        password: 'Student123!',
        fullName: 'Maya Lin',
        role: 'STUDENT',
        studentCode: 'INT-102',
        classYear: 'Year 2',
      });
    expect(s2Create.status).toBe(201);
    student2Id = s2Create.body.data.id;

    const s1Login = await request(app).post('/api/v1/auth/login').send({
      email: 'aarav@intella.edu',
      password: 'Student123!',
    });
    expect(s1Login.status).toBe(200);
    expect(s1Login.body.data.user.role).toBe('STUDENT');
    student1Token = s1Login.body.data.token;

    const s2Login = await request(app).post('/api/v1/auth/login').send({
      email: 'maya@intella.edu',
      password: 'Student123!',
    });
    expect(s2Login.status).toBe(200);
    student2Token = s2Login.body.data.token;
  });

  it('3. Role-based authorization blocks students from faculty endpoints', async () => {
    const createSubjectAttempt = await request(app)
      .post('/api/v1/subjects')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({ code: 'HACK-101', title: 'Unauthorized Subject' });
    expect(createSubjectAttempt.status).toBe(403);

    const analyticsAttempt = await request(app)
      .get('/api/v1/faculty/analytics')
      .set('Authorization', `Bearer ${student1Token}`);
    expect(analyticsAttempt.status).toBe(403);

    const listUsersAttempt = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${student1Token}`);
    expect(listUsersAttempt.status).toBe(403);
  });

  it('4. Subject, chapter, topic creation & student enrollment', async () => {
    const subjRes = await request(app)
      .post('/api/v1/subjects')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        code: 'STAT-201',
        title: 'Applied Statistics',
        description: 'Correlation and inference',
      });
    expect(subjRes.status).toBe(201);
    subjectId = subjRes.body.data.id;

    const chapRes = await request(app)
      .post(`/api/v1/subjects/${subjectId}/chapters`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({ title: 'Chapter 1: Bivariate Analysis' });
    expect(chapRes.status).toBe(201);
    chapterId = chapRes.body.data.id;

    const topicRes = await request(app)
      .post(`/api/v1/chapters/${chapterId}/topics`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        title: 'Correlation',
        learningObjectives: [
          'Distinguish positive and negative correlation',
          'Explain why correlation does not imply causation',
        ],
      });
    expect(topicRes.status).toBe(201);
    topicId = topicRes.body.data.id;

    const enrollRes = await request(app)
      .put(`/api/v1/subjects/${subjectId}/enrollments`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({ studentIds: [student1Id, student2Id] });
    expect(enrollRes.status).toBe(200);
  });

  it('5. Study material upload & student read-only access', async () => {
    const matRes = await request(app)
      .post('/api/v1/materials')
      .set('Authorization', `Bearer ${facultyToken}`)
      .field('title', 'Correlation Lecture Notes')
      .field('subjectId', subjectId)
      .field('chapterId', chapterId)
      .field('topicId', topicId)
      .field('type', 'NOTE')
      .field(
        'contentText',
        'Pearson correlation r ranges from -1 to +1. Positive correlation indicates variables move together; negative indicates inverse relationship.'
      );
    expect(matRes.status).toBe(201);
    materialId = matRes.body.data.id;

    const studentMats = await request(app)
      .get('/api/v1/materials')
      .set('Authorization', `Bearer ${student1Token}`);
    expect(studentMats.status).toBe(200);
    expect(studentMats.body.data.length).toBe(1);

    const studentUploadAttempt = await request(app)
      .post('/api/v1/materials')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({ title: 'Hack', subjectId, type: 'NOTE', contentText: 'nope' });
    expect(studentUploadAttempt.status).toBe(403);
  });

  it('6. Assignment creation validates marks sum & creates blueprint', async () => {
    const badMarks = await request(app)
      .post('/api/v1/assignments')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        title: 'Correlation Assignment',
        instructions: 'Answer carefully',
        subjectId,
        chapterId,
        topicId,
        learningObjectives: ['Distinguish positive and negative correlation'],
        materialIds: [materialId],
        difficulty: 'MEDIUM',
        totalMarks: 10,
        deadline: new Date(Date.now() + 86400000).toISOString(),
        targetStudentIds: [student1Id, student2Id],
        questions: [{ questionType: 'CONCEPTUAL', marks: 4 }],
      });
    expect(badMarks.status).toBe(400);

    const goodRes = await request(app)
      .post('/api/v1/assignments')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        title: 'Correlation Assignment',
        instructions: 'Answer all personalized questions using approved materials.',
        subjectId,
        chapterId,
        topicId,
        learningObjectives: [
          'Distinguish positive and negative correlation',
          'Explain why correlation does not imply causation',
        ],
        materialIds: [materialId],
        difficulty: 'MEDIUM',
        totalMarks: 10,
        deadline: new Date(Date.now() + 86400000).toISOString(),
        targetStudentIds: [student1Id, student2Id],
        questions: [
          { questionType: 'CONCEPTUAL', marks: 5, orderIndex: 1 },
          { questionType: 'SCENARIO', marks: 5, orderIndex: 2 },
        ],
      });
    expect(goodRes.status).toBe(201);
    assignmentId = goodRes.body.data.id;
  });

  it('7. Personalized question generation produces distinct question sets per student & remains hidden until published', async () => {
    const genRes = await request(app)
      .post(`/api/v1/assignments/${assignmentId}/generate-questions`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(genRes.status).toBe(200);
    expect(genRes.body.data.length).toBe(2);

    const set1 = genRes.body.data.find((s: any) => s.studentId === student1Id);
    const set2 = genRes.body.data.find((s: any) => s.studentId === student2Id);
    expect(set1.generationSource).toBe('DEV_FALLBACK');
    expect(set1.questions[0].promptText).not.toBe(set2.questions[0].promptText);

    student1QuestionId = set1.questions[0].id;
    student2QuestionSetId = set2.id;

    // Student cannot see unpublished assignment
    const unpublishedCheck = await request(app)
      .get(`/api/v1/students/me/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${student1Token}`);
    expect(unpublishedCheck.status).toBe(403);
  });

  it('8. Faculty review, edit, approve & publish workflow', async () => {
    // Cannot publish before approval
    const prematurePub = await request(app)
      .post(`/api/v1/assignments/${assignmentId}/publish`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(prematurePub.status).toBe(400);

    // Edit one personalized question
    const editQ = await request(app)
      .put(`/api/v1/personalized-questions/${student1QuestionId}`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({ promptText: 'Updated by faculty: Compare r=+0.8 and r=-0.8 conceptually.' });
    expect(editQ.status).toBe(200);
    expect(editQ.body.data.isEditedByFaculty).toBe(true);

    const approveRes = await request(app)
      .post(`/api/v1/assignments/${assignmentId}/approve`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(approveRes.status).toBe(200);

    const pubRes = await request(app)
      .post(`/api/v1/assignments/${assignmentId}/publish`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.status).toBe('PUBLISHED');
  });

  it('9. Student assignment access & strict cross-student isolation', async () => {
    const listRes = await request(app)
      .get('/api/v1/students/me/assignments')
      .set('Authorization', `Bearer ${student1Token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);

    const detailRes = await request(app)
      .get(`/api/v1/students/me/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${student1Token}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.questionSet.studentId).toBe(student1Id);
    expect(detailRes.body.data.questionSet.id).not.toBe(student2QuestionSetId);
  });

  it('10. Draft saving, assignment submission, AI flag check & duplicate prevention', async () => {
    const wsRes = await request(app)
      .get(`/api/v1/students/me/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${student1Token}`);
    const questions = wsRes.body.data.questionSet.questions;

    const draftRes = await request(app)
      .put(`/api/v1/assignments/${assignmentId}/draft`)
      .set('Authorization', `Bearer ${student1Token}`)
      .send({
        answers: [
          { personalizedQuestionId: questions[0].id, answerText: 'Draft answer 1' },
          { personalizedQuestionId: questions[1].id, answerText: 'Draft answer 2' },
        ],
      });
    expect(draftRes.status).toBe(200);
    expect(draftRes.body.data.status).toBe('DRAFT');

    const submitRes = await request(app)
      .post(`/api/v1/assignments/${assignmentId}/submissions`)
      .set('Authorization', `Bearer ${student1Token}`)
      .send({
        answers: [
          {
            personalizedQuestionId: questions[0].id,
            answerText:
              'Both values have the exact same magnitude of 0.8, meaning equally strong linear clustering. In conclusion, it is important to note that furthermore moreover positive means upward and negative means downward.',
          },
          {
            personalizedQuestionId: questions[1].id,
            answerText: 'Correlation does not imply causation because confounding variables can drive both metrics.',
          },
        ],
      });
    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.status).toBe('SUBMITTED');
    submission1Id = submitRes.body.data.id;

    // Student 2 cannot access Student 1 submission
    const s2Snooping = await request(app)
      .get(`/api/v1/submissions/${submission1Id}`)
      .set('Authorization', `Bearer ${student2Token}`);
    expect(s2Snooping.status).toBe(403);

    // Duplicate submission blocked
    const dupRes = await request(app)
      .post(`/api/v1/assignments/${assignmentId}/submissions`)
      .set('Authorization', `Bearer ${student1Token}`)
      .send({ answers: [] });
    expect(dupRes.status).toBe(400);

    // Editing draft after submission blocked
    const postSubmitDraft = await request(app)
      .put(`/api/v1/assignments/${assignmentId}/draft`)
      .set('Authorization', `Bearer ${student1Token}`)
      .send({ answers: [{ personalizedQuestionId: questions[0].id, answerText: 'Tamper' }] });
    expect(postSubmitDraft.status).toBe(400);
  });

  it('11. Faculty evaluation validates max marks, reviews AI flag, and student progress updates accurately', async () => {
    const subDetail = await request(app)
      .get(`/api/v1/submissions/${submission1Id}`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(subDetail.status).toBe(200);
    expect(subDetail.body.data.aiFlags.length).toBeGreaterThan(0);
    aiFlagId = subDetail.body.data.aiFlags[0].id;

    // Faculty dismisses or marks reviewed without auto-deducting
    const flagPatch = await request(app)
      .patch(`/api/v1/ai-flags/${aiFlagId}`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({ status: 'REVIEWED', facultyNote: 'Student reasoning is authentic.' });
    expect(flagPatch.status).toBe(200);

    // Exceeding max marks rejected
    const badEval = await request(app)
      .post(`/api/v1/submissions/${submission1Id}/evaluate`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({ totalMarksAwarded: 15, overallFeedback: 'Too high' });
    expect(badEval.status).toBe(400);

    // Valid evaluation succeeds
    const goodEval = await request(app)
      .post(`/api/v1/submissions/${submission1Id}/evaluate`)
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        totalMarksAwarded: 9,
        overallFeedback: 'Strong conceptual understanding.',
        isReleased: true,
      });
    expect(goodEval.status).toBe(200);
    expect(goodEval.body.data.totalMarksAwarded).toBe(9);

    // Student progress accurately reflects 9/10 and 1/1 completed (no duplicate counting)
    const progRes = await request(app)
      .get('/api/v1/students/me/progress')
      .set('Authorization', `Bearer ${student1Token}`);
    expect(progRes.status).toBe(200);
    expect(progRes.body.data.summary.marksObtained).toBe(9);
    expect(progRes.body.data.summary.totalMarks).toBe(10);
    expect(progRes.body.data.summary.completedAssignments).toBe(1);
    expect(progRes.body.data.summary.averagePercentage).toBe(90);
  });

  it('12. AI Hint Assistant honestly reports unavailable when no external AI key is configured', async () => {
    const hintRes = await request(app)
      .post('/api/v1/ai/hints')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({
        assignmentId,
        actionType: 'HINT',
        message: 'Give me a hint on correlation vs causation',
      });
    expect(hintRes.status).toBe(503);
    expect(hintRes.body.error.code).toBe('AI_PROVIDER_UNAVAILABLE');
  });
});
