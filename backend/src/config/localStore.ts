import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DATA_DIR = path.resolve(process.cwd(), './data');
const DATA_FILE = path.join(DATA_DIR, 'local-db.json');

type StoreTables = Record<string, any[]>;

const EMPTY_STORE: StoreTables = {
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

let seq = 1;
function uuid() {
  const n = (seq++).toString(16).padStart(12, '0');
  return `10000000-0000-4000-8000-${n}`;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

function reviveDates(_key: string, value: unknown) {
  if (typeof value === 'string' && ISO_DATE_RE.test(value)) {
    return new Date(value);
  }
  return value;
}

function saveStore(store: StoreTables) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function seedInitialLocalData(store: StoreTables) {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000);
  const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000);

  const facultyHash = bcrypt.hashSync('Faculty@123', 10);
  const studentHash = bcrypt.hashSync('Student@123', 10);

  const faculty1Id = uuid();
  const faculty2Id = uuid();
  const student1Id = uuid();
  const student2Id = uuid();
  const student3Id = uuid();
  const student4Id = uuid();

  store.user.push(
    {
      id: faculty1Id,
      email: 'faculty@intella.edu',
      passwordHash: facultyHash,
      fullName: 'Dr. Elena Vance',
      role: 'FACULTY',
      studentCode: null,
      classYear: null,
      department: 'Data Science & Quantitative Methods',
      status: 'ACTIVE',
      createdAt: daysAgo(30),
      updatedAt: daysAgo(30),
    },
    {
      id: faculty2Id,
      email: 'faculty2@intella.edu',
      passwordHash: facultyHash,
      fullName: 'Prof. Marcus Sterling',
      role: 'FACULTY',
      studentCode: null,
      classYear: null,
      department: 'Computer Science',
      status: 'ACTIVE',
      createdAt: daysAgo(30),
      updatedAt: daysAgo(30),
    },
    {
      id: student1Id,
      email: 'student@intella.edu',
      passwordHash: studentHash,
      fullName: 'Aarav Patel',
      role: 'STUDENT',
      studentCode: 'INT-2026-001',
      classYear: 'Year 2 - Section A',
      department: null,
      status: 'ACTIVE',
      createdAt: daysAgo(25),
      updatedAt: daysAgo(25),
    },
    {
      id: student2Id,
      email: 'maya@intella.edu',
      passwordHash: studentHash,
      fullName: 'Maya Lin',
      role: 'STUDENT',
      studentCode: 'INT-2026-002',
      classYear: 'Year 2 - Section A',
      department: null,
      status: 'ACTIVE',
      createdAt: daysAgo(25),
      updatedAt: daysAgo(25),
    },
    {
      id: student3Id,
      email: 'liam@intella.edu',
      passwordHash: studentHash,
      fullName: "Liam O'Connor",
      role: 'STUDENT',
      studentCode: 'INT-2026-003',
      classYear: 'Year 2 - Section A',
      department: null,
      status: 'ACTIVE',
      createdAt: daysAgo(25),
      updatedAt: daysAgo(25),
    },
    {
      id: student4Id,
      email: 'sofia@intella.edu',
      passwordHash: studentHash,
      fullName: 'Sofia Rodriguez',
      role: 'STUDENT',
      studentCode: 'INT-2026-004',
      classYear: 'Year 2 - Section B',
      department: null,
      status: 'ACTIVE',
      createdAt: daysAgo(25),
      updatedAt: daysAgo(25),
    }
  );

  const statId = uuid();
  const csId = uuid();
  store.subject.push(
    {
      id: statId,
      code: 'STAT-201',
      title: 'Applied Statistics & Data Analysis',
      description: 'Core statistical inference, correlation, regression, and hypothesis testing for empirical research.',
      facultyId: faculty1Id,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(20),
    },
    {
      id: csId,
      code: 'CS-301',
      title: 'Algorithms & Problem Solving',
      description: 'Asymptotic complexity, divide-and-conquer, dynamic programming, and graph algorithms.',
      facultyId: faculty1Id,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(20),
    }
  );

  const studentIds = [student1Id, student2Id, student3Id, student4Id];
  for (const sid of studentIds) {
    store.enrollment.push({ id: uuid(), studentId: sid, subjectId: statId, enrolledAt: daysAgo(20) });
  }
  for (const sid of [student1Id, student2Id, student3Id]) {
    store.enrollment.push({ id: uuid(), studentId: sid, subjectId: csId, enrolledAt: daysAgo(20) });
  }

  const statCh1Id = uuid();
  const statCh2Id = uuid();
  const csCh1Id = uuid();
  store.chapter.push(
    { id: statCh1Id, subjectId: statId, title: 'Chapter 1: Bivariate Relationships', description: 'Measuring direction and strength of linear relationships.', orderIndex: 1, createdAt: daysAgo(18), updatedAt: daysAgo(18) },
    { id: statCh2Id, subjectId: statId, title: 'Chapter 2: Probability & Sampling', description: 'Normal distributions, standardization, and sampling error.', orderIndex: 2, createdAt: daysAgo(18), updatedAt: daysAgo(18) },
    { id: csCh1Id, subjectId: csId, title: 'Chapter 1: Divide and Conquer', description: 'Recurrence relations and merge sort.', orderIndex: 1, createdAt: daysAgo(18), updatedAt: daysAgo(18) }
  );

  const topicCorrId = uuid();
  const topicDistId = uuid();
  const topicMergeId = uuid();
  const corrLos = [
    'Distinguish between positive, negative, and zero linear correlation.',
    'Interpret the magnitude and sign of Pearson correlation coefficient r in real datasets.',
    'Explain why correlation does not imply causation using confounding variables.',
  ];
  const distLos = [
    'Calculate z-scores and compare observations across different scales.',
    'Apply the 68-95-99.7 empirical rule to bell-shaped distributions.',
  ];
  const mergeLos = [
    'Trace the divide and merge phases of Merge Sort on small arrays.',
    'Justify why Merge Sort achieves O(n log n) worst-case time complexity.',
  ];

  store.topic.push(
    { id: topicCorrId, chapterId: statCh1Id, title: 'Pearson Correlation & Interpretation', description: 'Positive, negative, and zero linear correlation; correlation vs. causation.', learningObjectives: corrLos, orderIndex: 1, createdAt: daysAgo(18), updatedAt: daysAgo(18) },
    { id: topicDistId, chapterId: statCh2Id, title: 'Normal Distribution & Z-Scores', description: 'Standardization and empirical rule.', learningObjectives: distLos, orderIndex: 1, createdAt: daysAgo(18), updatedAt: daysAgo(18) },
    { id: topicMergeId, chapterId: csCh1Id, title: 'Merge Sort & Recurrence Analysis', description: 'Splitting, merging, and solving T(n) = 2T(n/2) + O(n).', learningObjectives: mergeLos, orderIndex: 1, createdAt: daysAgo(18), updatedAt: daysAgo(18) }
  );

  const matCorrId = uuid();
  const matDistId = uuid();
  const matMergeId = uuid();
  store.studyMaterial.push(
    {
      id: matCorrId,
      title: 'Lecture Notes: Correlation Coefficient & Causation',
      description: 'Faculty-approved core reading covering Pearson r, scatterplots, and confounding variables.',
      type: 'NOTE',
      contentText:
        'Pearson Correlation Coefficient (r) measures the strength and direction of a linear relationship between two quantitative variables X and Y (-1 <= r <= +1). Positive r indicates variables move together; negative r indicates inverse movement. Observing strong r does NOT prove causation because confounding variables may drive both.',
      fileName: null,
      filePath: null,
      mimeType: null,
      fileSize: null,
      isApproved: true,
      subjectId: statId,
      chapterId: statCh1Id,
      topicId: topicCorrId,
      uploadedById: faculty1Id,
      createdAt: daysAgo(15),
      updatedAt: daysAgo(15),
    },
    {
      id: matDistId,
      title: 'Guide: Z-Scores and Normal Distributions',
      description: 'Approved reference sheet for standardizing normal random variables.',
      type: 'NOTE',
      contentText:
        'A z-score measures how many standard deviations an observation x lies away from the mean mu: z = (x - mu) / sigma. Empirical Rule: 68% within 1 SD, 95% within 2 SD, 99.7% within 3 SD.',
      fileName: null,
      filePath: null,
      mimeType: null,
      fileSize: null,
      isApproved: true,
      subjectId: statId,
      chapterId: statCh2Id,
      topicId: topicDistId,
      uploadedById: faculty1Id,
      createdAt: daysAgo(12),
      updatedAt: daysAgo(12),
    },
    {
      id: matMergeId,
      title: 'CS-301 Notes: Divide and Conquer & Merge Sort',
      description: 'Approved notes on recursive splitting and linear-time merging.',
      type: 'NOTE',
      contentText:
        'Merge Sort divides an array of size n into two halves, recursively sorts each half, and merges in O(n) time, giving T(n) = 2T(n/2) + cn = O(n log n) worst-case time.',
      fileName: null,
      filePath: null,
      mimeType: null,
      fileSize: null,
      isApproved: true,
      subjectId: csId,
      chapterId: csCh1Id,
      topicId: topicMergeId,
      uploadedById: faculty1Id,
      createdAt: daysAgo(10),
      updatedAt: daysAgo(10),
    }
  );

  // Assignment 1 (Graded)
  const assign1Id = uuid();
  store.assignment.push({
    id: assign1Id,
    title: 'Assignment 1: Interpreting Correlation in Empirical Data',
    instructions: 'Answer each personalized question thoroughly using concepts from the approved correlation lecture notes.',
    subjectId: statId,
    chapterId: statCh1Id,
    topicId: topicCorrId,
    learningObjectives: corrLos,
    difficulty: 'MEDIUM',
    totalMarks: 10,
    deadline: daysAgo(2),
    status: 'GRADED',
    facultyId: faculty1Id,
    approvedAt: daysAgo(7),
    publishedAt: daysAgo(7),
    createdAt: daysAgo(8),
    updatedAt: daysAgo(2),
  });
  store.assignmentMaterial.push({ id: uuid(), assignmentId: assign1Id, materialId: matCorrId });
  for (const sid of studentIds) {
    store.assignmentTarget.push({ id: uuid(), assignmentId: assign1Id, studentId: sid, assignedAt: daysAgo(7) });
  }
  const bp1Q1 = uuid();
  const bp1Q2 = uuid();
  store.assignmentQuestion.push(
    { id: bp1Q1, assignmentId: assign1Id, questionType: 'CONCEPTUAL', marks: 5, orderIndex: 1, promptHint: 'Direction and magnitude of r' },
    { id: bp1Q2, assignmentId: assign1Id, questionType: 'SCENARIO', marks: 5, orderIndex: 2, promptHint: 'Confounding variables' }
  );

  const qs1Id = uuid();
  const qs1q1 = uuid();
  const qs1q2 = uuid();
  store.studentQuestionSet.push({
    id: qs1Id,
    assignmentId: assign1Id,
    studentId: student1Id,
    status: 'GRADED',
    generationSource: 'DEV_FALLBACK',
    generationLog: 'Seeded local demo question set',
    generatedAt: daysAgo(7),
    approvedAt: daysAgo(7),
    createdAt: daysAgo(7),
    updatedAt: daysAgo(7),
  });
  store.personalizedQuestion.push(
    {
      id: qs1q1,
      questionSetId: qs1Id,
      blueprintQuestionId: bp1Q1,
      questionType: 'CONCEPTUAL',
      promptText: 'Explain the conceptual difference between a Pearson correlation of r = +0.82 and r = -0.82. Why do both indicate the same linear strength despite opposite signs?',
      expectedRubric: 'Identifies direction vs equal magnitude |0.82|.',
      learningObjective: corrLos[0],
      marks: 5,
      orderIndex: 1,
      isEditedByFaculty: false,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
    },
    {
      id: qs1q2,
      questionSetId: qs1Id,
      blueprintQuestionId: bp1Q2,
      questionType: 'SCENARIO',
      promptText: 'A university study finds r = +0.76 between daily campus library coffee purchases and semester GPA. Does buying coffee cause higher grades? Identify a plausible confounding variable.',
      expectedRubric: 'Distinguishes correlation from causation; identifies study hours on campus.',
      learningObjective: corrLos[2],
      marks: 5,
      orderIndex: 2,
      isEditedByFaculty: false,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
    }
  );

  const qs2Id = uuid();
  const qs2q1 = uuid();
  const qs2q2 = uuid();
  store.studentQuestionSet.push({
    id: qs2Id,
    assignmentId: assign1Id,
    studentId: student2Id,
    status: 'SUBMITTED',
    generationSource: 'DEV_FALLBACK',
    generationLog: 'Seeded local demo question set',
    generatedAt: daysAgo(7),
    approvedAt: daysAgo(7),
    createdAt: daysAgo(7),
    updatedAt: daysAgo(7),
  });
  store.personalizedQuestion.push(
    {
      id: qs2q1,
      questionSetId: qs2Id,
      blueprintQuestionId: bp1Q1,
      questionType: 'CONCEPTUAL',
      promptText: 'If dataset A has r = +0.15 and dataset B has r = -0.78, which dataset exhibits a stronger linear relationship and why?',
      expectedRubric: 'Compares |r| magnitudes (0.78 > 0.15).',
      learningObjective: corrLos[1],
      marks: 5,
      orderIndex: 1,
      isEditedByFaculty: false,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
    },
    {
      id: qs2q2,
      questionSetId: qs2Id,
      blueprintQuestionId: bp1Q2,
      questionType: 'SCENARIO',
      promptText: 'Weekly hours spent using study-planner apps correlates at r = +0.71 with exam scores. Explain why mandating planner apps may not automatically raise scores.',
      expectedRubric: 'Mentions student motivation or baseline study habits as confounders.',
      learningObjective: corrLos[2],
      marks: 5,
      orderIndex: 2,
      isEditedByFaculty: false,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
    }
  );

  const sub1Id = uuid();
  store.submission.push({
    id: sub1Id,
    assignmentId: assign1Id,
    studentId: student1Id,
    questionSetId: qs1Id,
    status: 'GRADED',
    submittedAt: daysAgo(3),
    lastSavedAt: daysAgo(3),
    reopenedAt: null,
    createdAt: daysAgo(3),
    updatedAt: daysAgo(2),
  });
  store.submissionAnswer.push(
    {
      id: uuid(),
      submissionId: sub1Id,
      personalizedQuestionId: qs1q1,
      answerText: 'Both r = +0.82 and r = -0.82 have the same absolute magnitude |r| = 0.82, meaning equal linear clustering tightness. Positive means Y increases with X; negative means Y decreases as X increases.',
      updatedAt: daysAgo(3),
    },
    {
      id: uuid(),
      submissionId: sub1Id,
      personalizedQuestionId: qs1q2,
      answerText: 'No, correlation does not imply causation. A confounding variable is total time spent studying at the campus library, which increases both coffee purchases and GPA.',
      updatedAt: daysAgo(3),
    }
  );
  const eval1Id = uuid();
  store.evaluation.push({
    id: eval1Id,
    submissionId: sub1Id,
    evaluatorId: faculty1Id,
    totalMarksAwarded: 9,
    maxMarks: 10,
    aiSuggestedMarks: 9,
    aiReasoning: 'Clear explanation of magnitude vs direction and strong confounding variable.',
    overallFeedback: 'Excellent conceptual clarity, Aarav.',
    questionFeedbackJson: null,
    isReleased: true,
    evaluatedAt: daysAgo(2),
    updatedAt: daysAgo(2),
  });
  store.evaluationHistory.push({
    id: uuid(),
    evaluationId: eval1Id,
    evaluatorId: faculty1Id,
    previousMarks: null,
    newMarks: 9,
    feedback: 'Excellent conceptual clarity, Aarav.',
    note: 'Initial faculty evaluation confirmed',
    createdAt: daysAgo(2),
  });

  const sub2Id = uuid();
  const sub2Ans1Id = uuid();
  store.submission.push({
    id: sub2Id,
    assignmentId: assign1Id,
    studentId: student2Id,
    questionSetId: qs2Id,
    status: 'SUBMITTED',
    submittedAt: daysAgo(1),
    lastSavedAt: daysAgo(1),
    reopenedAt: null,
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  });
  store.submissionAnswer.push(
    {
      id: sub2Ans1Id,
      submissionId: sub2Id,
      personalizedQuestionId: qs2q1,
      answerText: 'Dataset B exhibits a substantially stronger linear relationship because |-0.78| = 0.78 exceeds |0.15| = 0.15. In conclusion, it is important to note that furthermore moreover Dataset B forms a tighter downward-sloping band.',
      updatedAt: daysAgo(1),
    },
    {
      id: uuid(),
      submissionId: sub2Id,
      personalizedQuestionId: qs2q2,
      answerText: 'Correlation does not establish causation because intrinsic motivation acts as a confounding variable.',
      updatedAt: daysAgo(1),
    }
  );
  store.aiFlag.push({
    id: uuid(),
    submissionId: sub2Id,
    answerId: sub2Ans1Id,
    reason: 'Heuristic text review signal (formal transition markers). Supporting signal only — not proof.',
    confidenceLevel: 'MEDIUM',
    indicatorLabel: 'Possible AI-generated content — review recommended',
    status: 'PENDING_REVIEW',
    reviewedById: null,
    facultyNote: null,
    createdAt: daysAgo(1),
    reviewedAt: null,
  });

  // Assignment 2 (Published & Active)
  const assign2Id = uuid();
  store.assignment.push({
    id: assign2Id,
    title: 'Assignment 2: Z-Scores & Normal Distribution Applications',
    instructions: 'Complete both personalized questions using the Empirical Rule and z-score standardization.',
    subjectId: statId,
    chapterId: statCh2Id,
    topicId: topicDistId,
    learningObjectives: distLos,
    difficulty: 'MEDIUM',
    totalMarks: 10,
    deadline: daysAhead(5),
    status: 'PUBLISHED',
    facultyId: faculty1Id,
    approvedAt: daysAgo(1),
    publishedAt: daysAgo(1),
    createdAt: daysAgo(2),
    updatedAt: daysAgo(1),
  });
  store.assignmentMaterial.push({ id: uuid(), assignmentId: assign2Id, materialId: matDistId });
  const bp2Q1 = uuid();
  const bp2Q2 = uuid();
  store.assignmentQuestion.push(
    { id: bp2Q1, assignmentId: assign2Id, questionType: 'PROBLEM_SOLVING', marks: 5, orderIndex: 1, promptHint: null },
    { id: bp2Q2, assignmentId: assign2Id, questionType: 'APPLICATION', marks: 5, orderIndex: 2, promptHint: null }
  );

  const activePrompts = [
    [
      'A statistics exam has mean 72 and standard deviation 8. A student scores 84. Calculate the z-score and explain what it indicates about their relative standing.',
      'Explain how the 68-95-99.7 rule helps estimate the percentage of observations between 56 and 88 for this exam.',
    ],
    [
      'Physics lab scores have mean 65 (SD 5) and chemistry quiz scores have mean 80 (SD 10). Compare standardized z-scores for 75 in physics and 90 in chemistry.',
      'For a normal distribution of reaction times with mean 400 ms and SD 25 ms, what range captures roughly 95% of trials?',
    ],
    [
      'Daily delivery times follow a normal distribution with mean 32 minutes and SD 4 minutes. Compute the z-score for a 24-minute delivery and interpret its sign.',
      'Why might an observation with z = +3.4 be flagged as unusual under the empirical rule?',
    ],
    [
      'Two exams have different scales: Exam X (mean 500, SD 50) and Exam Y (mean 100, SD 12). Which is stronger: 575 on Exam X or 115 on Exam Y?',
      'Describe a real-world dataset where assuming a normal distribution would be inappropriate.',
    ],
  ];

  for (let i = 0; i < studentIds.length; i++) {
    store.assignmentTarget.push({ id: uuid(), assignmentId: assign2Id, studentId: studentIds[i], assignedAt: daysAgo(1) });
    const qSetId = uuid();
    store.studentQuestionSet.push({
      id: qSetId,
      assignmentId: assign2Id,
      studentId: studentIds[i],
      status: 'PUBLISHED',
      generationSource: 'DEV_FALLBACK',
      generationLog: 'Seeded local demo question set',
      generatedAt: daysAgo(1),
      approvedAt: daysAgo(1),
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    });
    store.personalizedQuestion.push(
      {
        id: uuid(),
        questionSetId: qSetId,
        blueprintQuestionId: bp2Q1,
        questionType: 'PROBLEM_SOLVING',
        promptText: activePrompts[i][0],
        expectedRubric: 'Correct z = (x - mu)/sigma calculation and interpretation.',
        learningObjective: distLos[0],
        marks: 5,
        orderIndex: 1,
        isEditedByFaculty: false,
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
      {
        id: uuid(),
        questionSetId: qSetId,
        blueprintQuestionId: bp2Q2,
        questionType: 'APPLICATION',
        promptText: activePrompts[i][1],
        expectedRubric: 'Applies 68-95-99.7 rule accurately.',
        learningObjective: distLos[1],
        marks: 5,
        orderIndex: 2,
        isEditedByFaculty: false,
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      }
    );
  }

  // Assignment 3 (Pending Approval)
  const assign3Id = uuid();
  store.assignment.push({
    id: assign3Id,
    title: 'Assignment 3: Divide-and-Conquer Complexity Analysis',
    instructions: 'Trace the recursive execution of Merge Sort and justify its time and space complexity.',
    subjectId: csId,
    chapterId: csCh1Id,
    topicId: topicMergeId,
    learningObjectives: mergeLos,
    difficulty: 'HARD',
    totalMarks: 10,
    deadline: daysAhead(9),
    status: 'PENDING_APPROVAL',
    facultyId: faculty1Id,
    approvedAt: null,
    publishedAt: null,
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  });
  store.assignmentMaterial.push({ id: uuid(), assignmentId: assign3Id, materialId: matMergeId });
  const bp3Q1 = uuid();
  const bp3Q2 = uuid();
  store.assignmentQuestion.push(
    { id: bp3Q1, assignmentId: assign3Id, questionType: 'PROBLEM_SOLVING', marks: 5, orderIndex: 1, promptHint: null },
    { id: bp3Q2, assignmentId: assign3Id, questionType: 'CONCEPTUAL', marks: 5, orderIndex: 2, promptHint: null }
  );
  const sampleArrays = ['[38, 27, 43, 3, 9, 82, 10]', '[19, 7, 25, 12, 4, 31, 15]', '[52, 14, 61, 8, 23, 40, 2]'];
  for (let i = 0; i < 3; i++) {
    store.assignmentTarget.push({ id: uuid(), assignmentId: assign3Id, studentId: studentIds[i], assignedAt: daysAgo(1) });
    const qSetId = uuid();
    store.studentQuestionSet.push({
      id: qSetId,
      assignmentId: assign3Id,
      studentId: studentIds[i],
      status: 'GENERATED',
      generationSource: 'DEV_FALLBACK',
      generationLog: 'Seeded local demo question set',
      generatedAt: daysAgo(1),
      approvedAt: null,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    });
    store.personalizedQuestion.push(
      {
        id: uuid(),
        questionSetId: qSetId,
        blueprintQuestionId: bp3Q1,
        questionType: 'PROBLEM_SOLVING',
        promptText: `Trace Merge Sort step by step on ${sampleArrays[i]}. Show both split and merge steps.`,
        expectedRubric: 'Correct recursive splits and sorted merges.',
        learningObjective: mergeLos[0],
        marks: 5,
        orderIndex: 1,
        isEditedByFaculty: false,
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
      {
        id: uuid(),
        questionSetId: qSetId,
        blueprintQuestionId: bp3Q2,
        questionType: 'CONCEPTUAL',
        promptText: 'Using T(n) = 2T(n/2) + cn, explain why Merge Sort achieves O(n log n) worst-case complexity.',
        expectedRubric: 'Identifies log2(n) levels with O(n) merge work per level.',
        learningObjective: mergeLos[1],
        marks: 5,
        orderIndex: 2,
        isEditedByFaculty: false,
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      }
    );
  }

  store.notification.push(
    {
      id: uuid(),
      userId: student1Id,
      type: 'MARKS_RELEASED',
      title: 'Marks Released: Assignment 1',
      message: 'Dr. Elena Vance released your evaluation (9/10) for Assignment 1.',
      link: `/student/assignments/${assign1Id}`,
      isRead: false,
      readAt: null,
      createdAt: daysAgo(2),
    },
    {
      id: uuid(),
      userId: student1Id,
      type: 'NEW_ASSIGNMENT',
      title: 'New Assignment Published',
      message: 'Assignment 2: Z-Scores & Normal Distribution Applications is now available.',
      link: `/student/assignments/${assign2Id}`,
      isRead: false,
      readAt: null,
      createdAt: daysAgo(1),
    },
    {
      id: uuid(),
      userId: faculty1Id,
      type: 'NEW_SUBMISSION',
      title: 'Submission Ready for Review',
      message: 'Maya Lin submitted Assignment 1 (1 AI-use review indicator).',
      link: `/faculty/submissions/${sub2Id}`,
      isRead: false,
      readAt: null,
      createdAt: daysAgo(1),
    },
    {
      id: uuid(),
      userId: faculty1Id,
      type: 'APPROVAL_NEEDED',
      title: 'Question Sets Pending Approval',
      message: 'Assignment 3: Divide-and-Conquer Complexity Analysis is awaiting your approval.',
      link: `/faculty/assignments/${assign3Id}/review`,
      isRead: false,
      readAt: null,
      createdAt: daysAgo(1),
    }
  );

  saveStore(store);
}

function loadStore(): StoreTables {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw, reviveDates) as StoreTables;
      const merged: StoreTables = { ...structuredClone(EMPTY_STORE), ...parsed };
      if (merged.user && merged.user.length > 0) {
        return merged;
      }
    } catch {
      // Re-seed if file was corrupted
    }
  }
  const fresh = structuredClone(EMPTY_STORE);
  seedInitialLocalData(fresh);
  return fresh;
}

export function createLocalPrismaClient() {
  const store = loadStore();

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
        if (
          row.submissionId !== (v as any).submissionId ||
          row.personalizedQuestionId !== (v as any).personalizedQuestionId
        ) {
          return false;
        }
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
        if ('gte' in val || 'lte' in val) {
          const rowTime = row[k] ? new Date(row[k]).getTime() : 0;
          if (val.gte && rowTime < new Date(val.gte).getTime()) return false;
          if (val.lte && rowTime > new Date(val.lte).getTime()) return false;
          continue;
        }
        if ('some' in val && k === 'enrollments') {
          const matched = store.enrollment.some(
            (e) => (e.studentId === row.id || e.subjectId === row.id) && matchesWhere(e, val.some)
          );
          if (!matched) return false;
          continue;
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

  function applySelect(obj: any, select?: any): any {
    if (!obj || !select) return obj;
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(select)) {
      if (v === true) {
        out[k] = obj[k];
      } else if (typeof v === 'object' && v !== null) {
        if (k === 'enrollments' && Array.isArray(obj.enrollments)) {
          out[k] = obj.enrollments;
        } else if (k === 'submissions' && Array.isArray(obj.submissions)) {
          out[k] = obj.submissions;
        } else {
          out[k] = obj[k];
        }
      }
    }
    return out;
  }

  function hydrate(model: string, row: any, include?: any, select?: any): any {
    if (!row) return null;
    const copy = { ...row };
    const inc =
      include ||
      (model === 'user' && select && (select.enrollments || select.submissions)
        ? { enrollments: select.enrollments, submissions: select.submissions }
        : undefined);
    if (!inc) return select ? applySelect(copy, select) : copy;

    if (model === 'user') {
      if (inc.enrollments) {
        copy.enrollments = store.enrollment
          .filter((e) => e.studentId === row.id)
          .map((e) => ({
            ...e,
            subject: store.subject.find((s) => s.id === e.subjectId) || null,
          }));
      }
      if (inc.submissions) {
        copy.submissions = store.submission
          .filter((s) => s.studentId === row.id)
          .map((s) => hydrate('submission', s, inc.submissions.include));
      }
    }

    if (model === 'subject') {
      if (inc.faculty) copy.faculty = store.user.find((u) => u.id === row.facultyId) || null;
      if (inc.chapters) {
        copy.chapters = store.chapter
          .filter((c) => c.subjectId === row.id)
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map((c) => hydrate('chapter', c, inc.chapters.include));
      }
      if (inc.enrollments) {
        copy.enrollments = store.enrollment
          .filter((e) => e.subjectId === row.id)
          .map((e) => ({ ...e, student: store.user.find((u) => u.id === e.studentId) || null }));
      }
      if (inc.materials) {
        let mats = store.studyMaterial.filter((m) => m.subjectId === row.id);
        if (inc.materials.where) mats = mats.filter((m) => matchesWhere(m, inc.materials.where));
        copy.materials = mats;
      }
      if (inc._count) {
        copy._count = {
          chapters: store.chapter.filter((c) => c.subjectId === row.id).length,
          enrollments: store.enrollment.filter((e) => e.subjectId === row.id).length,
          materials: store.studyMaterial.filter((m) => m.subjectId === row.id).length,
          assignments: store.assignment.filter((a) => a.subjectId === row.id).length,
        };
      }
    }

    if (model === 'chapter') {
      if (inc.subject) copy.subject = store.subject.find((s) => s.id === row.subjectId) || null;
      if (inc.topics) {
        copy.topics = store.topic
          .filter((t) => t.chapterId === row.id)
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map((t) => hydrate('topic', t, inc.topics.include));
      }
    }

    if (model === 'topic') {
      if (inc.materials) {
        let mats = store.studyMaterial.filter((m) => m.topicId === row.id);
        if (inc.materials.where) mats = mats.filter((m) => matchesWhere(m, inc.materials.where));
        copy.materials = mats;
      }
    }

    if (model === 'studyMaterial') {
      if (inc.subject) {
        copy.subject = hydrate('subject', store.subject.find((s) => s.id === row.subjectId), inc.subject.include);
      }
      if (inc.chapter) copy.chapter = store.chapter.find((c) => c.id === row.chapterId) || null;
      if (inc.topic) copy.topic = store.topic.find((t) => t.id === row.topicId) || null;
      if (inc.uploadedBy) copy.uploadedBy = store.user.find((u) => u.id === row.uploadedById) || null;
    }

    if (model === 'assignment') {
      if (inc.subject) copy.subject = store.subject.find((s) => s.id === row.subjectId) || null;
      if (inc.chapter) copy.chapter = store.chapter.find((c) => c.id === row.chapterId) || null;
      if (inc.topic) copy.topic = store.topic.find((t) => t.id === row.topicId) || null;
      if (inc.questions) {
        copy.questions = store.assignmentQuestion
          .filter((q) => q.assignmentId === row.id)
          .sort((a, b) => a.orderIndex - b.orderIndex);
      }
      if (inc.materials) {
        copy.materials = store.assignmentMaterial
          .filter((am) => am.assignmentId === row.id)
          .map((am) => ({ ...am, material: store.studyMaterial.find((m) => m.id === am.materialId) || null }));
      }
      if (inc.targetStudents) {
        let ts = store.assignmentTarget.filter((t) => t.assignmentId === row.id);
        if (inc.targetStudents.where) ts = ts.filter((t) => matchesWhere(t, inc.targetStudents.where));
        copy.targetStudents = ts.map((t) => ({ ...t, student: store.user.find((u) => u.id === t.studentId) || null }));
      }
      if (inc.questionSets) {
        let qss = store.studentQuestionSet.filter((qs) => qs.assignmentId === row.id);
        if (inc.questionSets.where) qss = qss.filter((qs) => matchesWhere(qs, inc.questionSets.where));
        copy.questionSets = qss.map((qs) => hydrate('studentQuestionSet', qs, inc.questionSets.include));
      }
      if (inc.submissions) {
        let subs = store.submission.filter((s) => s.assignmentId === row.id);
        if (inc.submissions.where) subs = subs.filter((s) => matchesWhere(s, inc.submissions.where));
        copy.submissions = subs.map((s) => hydrate('submission', s, inc.submissions.include));
      }
      if (inc._count) {
        copy._count = {
          targetStudents: store.assignmentTarget.filter((t) => t.assignmentId === row.id).length,
          questionSets: store.studentQuestionSet.filter((qs) => qs.assignmentId === row.id).length,
          submissions: store.submission.filter((s) => s.assignmentId === row.id).length,
        };
      }
    }

    if (model === 'assignmentTarget') {
      if (inc.assignment) {
        copy.assignment = hydrate(
          'assignment',
          store.assignment.find((a) => a.id === row.assignmentId),
          inc.assignment.include
        );
      }
      if (inc.student) copy.student = store.user.find((u) => u.id === row.studentId) || null;
    }

    if (model === 'studentQuestionSet') {
      if (inc.student) copy.student = store.user.find((u) => u.id === row.studentId) || null;
      if (inc.assignment) {
        copy.assignment = hydrate(
          'assignment',
          store.assignment.find((a) => a.id === row.assignmentId),
          inc.assignment.include
        );
      }
      if (inc.questions) {
        copy.questions = store.personalizedQuestion
          .filter((q) => q.questionSetId === row.id)
          .sort((a, b) => a.orderIndex - b.orderIndex);
      }
    }

    if (model === 'personalizedQuestion') {
      if (inc.questionSet) {
        copy.questionSet = hydrate(
          'studentQuestionSet',
          store.studentQuestionSet.find((qs) => qs.id === row.questionSetId),
          inc.questionSet.include
        );
      }
    }

    if (model === 'submission') {
      if (inc.student) copy.student = store.user.find((u) => u.id === row.studentId) || null;
      if (inc.assignment) {
        copy.assignment = hydrate(
          'assignment',
          store.assignment.find((a) => a.id === row.assignmentId),
          inc.assignment.include
        );
      }
      if (inc.questionSet) {
        copy.questionSet = hydrate(
          'studentQuestionSet',
          store.studentQuestionSet.find((qs) => qs.id === row.questionSetId),
          inc.questionSet.include
        );
      }
      if (inc.answers) {
        copy.answers = store.submissionAnswer
          .filter((a) => a.submissionId === row.id)
          .map((a) => ({
            ...a,
            personalizedQuestion: store.personalizedQuestion.find((pq) => pq.id === a.personalizedQuestionId) || null,
          }));
      }
      if (inc.evaluation) {
        const ev = store.evaluation.find((e) => e.submissionId === row.id) || null;
        copy.evaluation = ev ? hydrate('evaluation', ev, inc.evaluation.include) : null;
      }
      if (inc.aiFlags) {
        copy.aiFlags = store.aiFlag
          .filter((f) => f.submissionId === row.id)
          .map((f) => ({
            ...f,
            reviewedBy: f.reviewedById ? store.user.find((u) => u.id === f.reviewedById) || null : null,
          }));
      }
    }

    if (model === 'evaluation') {
      if (inc.history) {
        copy.history = store.evaluationHistory
          .filter((h) => h.evaluationId === row.id)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .map((h) => ({ ...h, evaluator: store.user.find((u) => u.id === h.evaluatorId) || null }));
      }
    }

    if (model === 'aiFlag') {
      if (inc.submission) {
        copy.submission = hydrate(
          'submission',
          store.submission.find((s) => s.id === row.submissionId),
          inc.submission.include
        );
      }
    }

    if (model === 'aiConversation') {
      if (inc.messages) copy.messages = store.aiMessage.filter((m) => m.conversationId === row.id);
      if (inc.assignment) copy.assignment = store.assignment.find((a) => a.id === row.assignmentId) || null;
    }

    return select ? applySelect(copy, select) : copy;
  }

  function makeModelProxy(model: string) {
    const table = () => store[model];

    return {
      findMany: async (args: any = {}) => {
        let rows = table().filter((r) => matchesWhere(r, args.where));
        if (args.orderBy && typeof args.orderBy === 'object') {
          const [[field, dir]] = Object.entries(args.orderBy) as [string, unknown][];
          if (typeof dir === 'string') {
            rows = [...rows].sort((a, b) => {
              const av = a[field] instanceof Date ? a[field].getTime() : String(a[field] || '');
              const bv = b[field] instanceof Date ? b[field].getTime() : String(b[field] || '');
              if (av < bv) return dir === 'desc' ? 1 : -1;
              if (av > bv) return dir === 'desc' ? -1 : 1;
              return 0;
            });
          }
        }
        if (args.skip) rows = rows.slice(args.skip);
        if (args.take) rows = rows.slice(0, args.take);
        return rows.map((r) => hydrate(model, r, args.include, args.select));
      },
      findUnique: async (args: any = {}) => {
        const found = table().find((r) => matchesWhere(r, args.where));
        return found ? hydrate(model, found, args.include, args.select) : null;
      },
      findFirst: async (args: any = {}) => {
        const found = table().find((r) => matchesWhere(r, args.where));
        return found ? hydrate(model, found, args.include, args.select) : null;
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
          id: data.id || uuid(),
          createdAt: now,
          updatedAt: now,
          ...data,
        };
        if (model === 'studyMaterial' && row.isApproved === undefined) row.isApproved = true;
        if (model === 'user' && row.status === undefined) row.status = 'ACTIVE';
        if (model === 'assignment' && row.status === undefined) row.status = 'DRAFT';
        if (model === 'notification' && row.isRead === undefined) row.isRead = false;

        table().push(row);

        if (model === 'studentQuestionSet' && Array.isArray(nestedQuestions)) {
          for (const nq of nestedQuestions) {
            store.personalizedQuestion.push({
              id: uuid(),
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
              id: uuid(),
              submissionId: row.id,
              updatedAt: now,
              ...na,
            });
          }
        }

        saveStore(store);
        return hydrate(model, row, args.include, args.select);
      },
      createMany: async (args: any) => {
        const items = args.data || [];
        const now = new Date();
        for (const item of items) {
          table().push({ id: uuid(), createdAt: now, updatedAt: now, isRead: false, ...item });
        }
        saveStore(store);
        return { count: items.length };
      },
      update: async (args: any) => {
        const idx = table().findIndex((r) => matchesWhere(r, args.where));
        if (idx === -1) throw new Error(`Record not found in ${model}`);
        table()[idx] = { ...table()[idx], ...args.data, updatedAt: new Date() };
        saveStore(store);
        return hydrate(model, table()[idx], args.include, args.select);
      },
      updateMany: async (args: any) => {
        let count = 0;
        for (let i = 0; i < table().length; i++) {
          if (matchesWhere(table()[i], args.where)) {
            table()[i] = { ...table()[i], ...args.data, updatedAt: new Date() };
            count++;
          }
        }
        saveStore(store);
        return { count };
      },
      upsert: async (args: any) => {
        const idx = table().findIndex((r) => matchesWhere(r, args.where));
        if (idx >= 0) {
          table()[idx] = { ...table()[idx], ...args.update, updatedAt: new Date() };
          saveStore(store);
          return hydrate(model, table()[idx], args.include);
        }
        return makeModelProxy(model).create({ data: args.create, include: args.include });
      },
      delete: async (args: any) => {
        const idx = table().findIndex((r) => matchesWhere(r, args.where));
        if (idx === -1) throw new Error(`Record not found in ${model}`);
        const [removed] = table().splice(idx, 1);
        saveStore(store);
        return removed;
      },
      deleteMany: async (args: any = {}) => {
        const before = table().length;
        store[model] = table().filter((r) => !matchesWhere(r, args.where));
        saveStore(store);
        return { count: before - store[model].length };
      },
    };
  }

  const client: any = {
    $connect: async () => undefined,
    $disconnect: async () => undefined,
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(client),
  };

  for (const key of Object.keys(store)) {
    client[key] = makeModelProxy(key);
  }

  return client;
}
