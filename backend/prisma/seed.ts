import { PrismaClient, UserRole, DifficultyLevel, QuestionType, AssignmentStatus, QuestionSetStatus, GenerationSource, SubmissionStatus, AiFlagConfidence, AiFlagStatus, MaterialType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding INTELLA PostgreSQL database...');

  // Clean existing records in reverse dependency order for idempotency
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.aiMessage.deleteMany();
  await prisma.aiConversation.deleteMany();
  await prisma.aiFlag.deleteMany();
  await prisma.evaluationHistory.deleteMany();
  await prisma.evaluation.deleteMany();
  await prisma.submissionAnswer.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.personalizedQuestion.deleteMany();
  await prisma.studentQuestionSet.deleteMany();
  await prisma.assignmentQuestion.deleteMany();
  await prisma.assignmentTarget.deleteMany();
  await prisma.assignmentMaterial.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.studyMaterial.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.chapter.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.user.deleteMany();

  const facultyPasswordHash = await bcrypt.hash('Faculty@123', 10);
  const studentPasswordHash = await bcrypt.hash('Student@123', 10);

  const faculty1 = await prisma.user.create({
    data: {
      email: 'faculty@intella.edu',
      passwordHash: facultyPasswordHash,
      fullName: 'Dr. Elena Vance',
      role: UserRole.FACULTY,
      department: 'Data Science & Quantitative Methods',
    },
  });

  const faculty2 = await prisma.user.create({
    data: {
      email: 'faculty2@intella.edu',
      passwordHash: facultyPasswordHash,
      fullName: 'Prof. Marcus Sterling',
      role: UserRole.FACULTY,
      department: 'Computer Science',
    },
  });

  const student1 = await prisma.user.create({
    data: {
      email: 'student@intella.edu',
      passwordHash: studentPasswordHash,
      fullName: 'Aarav Patel',
      role: UserRole.STUDENT,
      studentCode: 'INT-2026-001',
      classYear: 'Year 2 - Section A',
    },
  });

  const student2 = await prisma.user.create({
    data: {
      email: 'maya@intella.edu',
      passwordHash: studentPasswordHash,
      fullName: 'Maya Lin',
      role: UserRole.STUDENT,
      studentCode: 'INT-2026-002',
      classYear: 'Year 2 - Section A',
    },
  });

  const student3 = await prisma.user.create({
    data: {
      email: 'liam@intella.edu',
      passwordHash: studentPasswordHash,
      fullName: 'Liam O\'Connor',
      role: UserRole.STUDENT,
      studentCode: 'INT-2026-003',
      classYear: 'Year 2 - Section A',
    },
  });

  const student4 = await prisma.user.create({
    data: {
      email: 'sofia@intella.edu',
      passwordHash: studentPasswordHash,
      fullName: 'Sofia Rodriguez',
      role: UserRole.STUDENT,
      studentCode: 'INT-2026-004',
      classYear: 'Year 2 - Section B',
    },
  });

  const subjectStat = await prisma.subject.create({
    data: {
      code: 'STAT-201',
      title: 'Applied Statistics & Data Analysis',
      description: 'Core statistical inference, correlation, regression, and hypothesis testing for empirical research.',
      facultyId: faculty1.id,
    },
  });

  const subjectCs = await prisma.subject.create({
    data: {
      code: 'CS-301',
      title: 'Algorithms & Problem Solving',
      description: 'Asymptotic complexity, divide-and-conquer, dynamic programming, and graph algorithms.',
      facultyId: faculty1.id,
    },
  });

  // Enroll students
  const students = [student1, student2, student3, student4];
  for (const s of students) {
    await prisma.enrollment.create({ data: { studentId: s.id, subjectId: subjectStat.id } });
  }
  for (const s of [student1, student2, student3]) {
    await prisma.enrollment.create({ data: { studentId: s.id, subjectId: subjectCs.id } });
  }

  // Chapters & Topics for STAT-201
  const statCh1 = await prisma.chapter.create({
    data: {
      subjectId: subjectStat.id,
      title: 'Chapter 1: Bivariate Relationships',
      description: 'Measuring direction and strength of linear relationships between quantitative variables.',
      orderIndex: 1,
    },
  });

  const statCh2 = await prisma.chapter.create({
    data: {
      subjectId: subjectStat.id,
      title: 'Chapter 2: Probability & Sampling',
      description: 'Probability distributions, expected value, variance, and sampling error.',
      orderIndex: 2,
    },
  });

  const topicCorr = await prisma.topic.create({
    data: {
      chapterId: statCh1.id,
      title: 'Pearson Correlation & Interpretation',
      description: 'Positive, negative, and zero linear correlation; correlation vs. causation.',
      learningObjectives: [
        'Distinguish between positive, negative, and zero linear correlation.',
        'Interpret the magnitude and sign of Pearson correlation coefficient r in real datasets.',
        'Explain why correlation does not imply causation using confounding variables.',
      ],
      orderIndex: 1,
    },
  });

  const topicReg = await prisma.topic.create({
    data: {
      chapterId: statCh1.id,
      title: 'Simple Linear Regression',
      description: 'Least-squares regression line, slope interpretation, and residuals.',
      learningObjectives: [
        'Interpret slope and intercept in a linear regression equation.',
        'Compute predicted values and residuals for given observations.',
      ],
      orderIndex: 2,
    },
  });

  const topicDist = await prisma.topic.create({
    data: {
      chapterId: statCh2.id,
      title: 'Normal Distribution & Z-Scores',
      description: 'Standardization, empirical rule, and tail probabilities.',
      learningObjectives: [
        'Calculate z-scores and compare observations across different scales.',
        'Apply the 68-95-99.7 empirical rule to bell-shaped distributions.',
      ],
      orderIndex: 1,
    },
  });

  // Chapters & Topics for CS-301
  const csCh1 = await prisma.chapter.create({
    data: {
      subjectId: subjectCs.id,
      title: 'Chapter 1: Divide and Conquer',
      description: 'Recurrence relations, merge sort, and binary search strategies.',
      orderIndex: 1,
    },
  });

  const topicMergeSort = await prisma.topic.create({
    data: {
      chapterId: csCh1.id,
      title: 'Merge Sort & Recurrence Analysis',
      description: 'Splitting, merging, and solving T(n) = 2T(n/2) + O(n).',
      learningObjectives: [
        'Trace the divide and merge phases of Merge Sort on small arrays.',
        'Justify why Merge Sort achieves O(n log n) worst-case time complexity.',
      ],
      orderIndex: 1,
    },
  });

  // Study Materials
  const matCorr = await prisma.studyMaterial.create({
    data: {
      title: 'Lecture Notes: Correlation Coefficient & Causation',
      description: 'Faculty-approved core reading covering Pearson r, scatterplots, and confounding variables.',
      type: MaterialType.NOTE,
      isApproved: true,
      subjectId: subjectStat.id,
      chapterId: statCh1.id,
      topicId: topicCorr.id,
      uploadedById: faculty1.id,
      contentText: `Pearson Correlation Coefficient (r) measures the strength and direction of a linear relationship between two quantitative variables X and Y.
Key properties:
1. Range: -1 <= r <= +1.
2. Positive correlation (r > 0): As X increases, Y tends to increase linearly (e.g., weekly focused study hours and exam scores).
3. Negative correlation (r < 0): As X increases, Y tends to decrease linearly (e.g., daily absences and final grade).
4. Zero correlation (r ≈ 0): No linear association, though non-linear patterns may still exist.
5. Magnitude: |r| close to 1 indicates tight clustering along a straight line; |r| close to 0 indicates weak linear fit.
6. Correlation vs. Causation: Observing strong r does NOT prove X causes Y. A lurking or confounding variable Z (such as prior preparation or socioeconomic access) may influence both X and Y.
Formula intuition: r = sum((x_i - mean_x)(y_i - mean_y)) / sqrt(sum(x_i - mean_x)^2 * sum(y_i - mean_y)^2).`,
    },
  });

  const matDist = await prisma.studyMaterial.create({
    data: {
      title: 'Guide: Z-Scores and Normal Distributions',
      description: 'Approved reference sheet for standardizing normal random variables.',
      type: MaterialType.NOTE,
      isApproved: true,
      subjectId: subjectStat.id,
      chapterId: statCh2.id,
      topicId: topicDist.id,
      uploadedById: faculty1.id,
      contentText: `A z-score measures how many standard deviations an observation x lies away from the population mean mu: z = (x - mu) / sigma.
Empirical Rule (68-95-99.7):
- Approximately 68% of values fall within 1 standard deviation of the mean.
- Approximately 95% fall within 2 standard deviations.
- Approximately 99.7% fall within 3 standard deviations.`,
    },
  });

  const matMerge = await prisma.studyMaterial.create({
    data: {
      title: 'CS-301 Notes: Divide and Conquer & Merge Sort',
      description: 'Approved notes on recursive splitting and linear-time merging.',
      type: MaterialType.NOTE,
      isApproved: true,
      subjectId: subjectCs.id,
      chapterId: csCh1.id,
      topicId: topicMergeSort.id,
      uploadedById: faculty1.id,
      contentText: `Merge Sort divides an array of size n into two halves of size n/2, recursively sorts each half, and merges the two sorted halves in O(n) time.
The recurrence relation is T(n) = 2T(n/2) + cn. Across log2(n) recursion levels, each level performs cn total merge work, yielding O(n log n) worst-case time and O(n) auxiliary space.`,
    },
  });

  // 1) GRADED ASSIGNMENT (Demonstrates completed end-to-end flow + progress stats + AI flag)
  const pastDeadline = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const assign1 = await prisma.assignment.create({
    data: {
      title: 'Assignment 1: Interpreting Correlation in Empirical Data',
      instructions: 'Answer each personalized question thoroughly using concepts from the approved correlation lecture notes. Justify every conclusion.',
      subjectId: subjectStat.id,
      chapterId: statCh1.id,
      topicId: topicCorr.id,
      learningObjectives: topicCorr.learningObjectives,
      difficulty: DifficultyLevel.MEDIUM,
      totalMarks: 10,
      deadline: pastDeadline,
      status: AssignmentStatus.GRADED,
      facultyId: faculty1.id,
      approvedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.assignmentMaterial.create({ data: { assignmentId: assign1.id, materialId: matCorr.id } });
  for (const s of students) {
    await prisma.assignmentTarget.create({ data: { assignmentId: assign1.id, studentId: s.id } });
  }

  const bp1Q1 = await prisma.assignmentQuestion.create({
    data: { assignmentId: assign1.id, questionType: QuestionType.CONCEPTUAL, marks: 5, orderIndex: 1, promptHint: 'Direction and magnitude of r' },
  });
  const bp1Q2 = await prisma.assignmentQuestion.create({
    data: { assignmentId: assign1.id, questionType: QuestionType.SCENARIO, marks: 5, orderIndex: 2, promptHint: 'Confounding variables' },
  });

  // Personalized sets for student 1 & 2 (graded) and student 3 (overdue/unsubmitted)
  const qs1 = await prisma.studentQuestionSet.create({
    data: {
      assignmentId: assign1.id,
      studentId: student1.id,
      status: QuestionSetStatus.GRADED,
      generationSource: GenerationSource.DEV_FALLBACK,
      approvedAt: assign1.approvedAt,
      questions: {
        create: [
          {
            blueprintQuestionId: bp1Q1.id,
            questionType: QuestionType.CONCEPTUAL,
            promptText: 'Explain the conceptual difference between a Pearson correlation of r = +0.82 and r = -0.82. Why do both indicate the same linear strength despite opposite signs?',
            expectedRubric: 'Identifies direction (+ increases together, - inverse), equal magnitude |0.82| meaning equally strong linear clustering.',
            learningObjective: topicCorr.learningObjectives[0],
            marks: 5,
            orderIndex: 1,
          },
          {
            blueprintQuestionId: bp1Q2.id,
            questionType: QuestionType.SCENARIO,
            promptText: 'A university study finds r = +0.76 between daily campus library coffee purchases and semester GPA. Does buying coffee cause higher grades? Identify at least one plausible confounding variable.',
            expectedRubric: 'States correlation does not imply causation; identifies study time/campus presence as confounding variable.',
            learningObjective: topicCorr.learningObjectives[2],
            marks: 5,
            orderIndex: 2,
          },
        ],
      },
    },
    include: { questions: true },
  });

  const qs2 = await prisma.studentQuestionSet.create({
    data: {
      assignmentId: assign1.id,
      studentId: student2.id,
      status: QuestionSetStatus.GRADED,
      generationSource: GenerationSource.DEV_FALLBACK,
      approvedAt: assign1.approvedAt,
      questions: {
        create: [
          {
            blueprintQuestionId: bp1Q1.id,
            questionType: QuestionType.CONCEPTUAL,
            promptText: 'If dataset A has r = +0.15 and dataset B has r = -0.78, which dataset exhibits a stronger linear relationship and why? Sketch or describe how their scatterplots would differ.',
            expectedRubric: 'Compares |r| magnitudes (0.78 > 0.15); describes tight downward slope vs scattered cloud.',
            learningObjective: topicCorr.learningObjectives[1],
            marks: 5,
            orderIndex: 1,
          },
          {
            blueprintQuestionId: bp1Q2.id,
            questionType: QuestionType.SCENARIO,
            promptText: 'In a city dataset, weekly hours spent using study-planner apps correlates at r = +0.71 with exam scores. Explain why mandating planner apps may not automatically raise scores.',
            expectedRubric: 'Distinguishes correlation from causation; mentions student motivation or baseline study habits as confounders.',
            learningObjective: topicCorr.learningObjectives[2],
            marks: 5,
            orderIndex: 2,
          },
        ],
      },
    },
    include: { questions: true },
  });

  // Submission + Evaluation for student1
  const sub1 = await prisma.submission.create({
    data: {
      assignmentId: assign1.id,
      studentId: student1.id,
      questionSetId: qs1.id,
      status: SubmissionStatus.GRADED,
      submittedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      answers: {
        create: [
          {
            personalizedQuestionId: qs1.questions[0].id,
            answerText: 'Both r = +0.82 and r = -0.82 have the same absolute magnitude |r| = 0.82, meaning the points cluster equally tightly around a straight line. The positive sign means Y rises as X rises, whereas the negative sign means Y decreases as X increases.',
          },
          {
            personalizedQuestionId: qs1.questions[1].id,
            answerText: 'No, correlation does not imply causation. A confounding variable here is total hours spent studying on campus: students who stay in the library longer both buy more coffee and study more, raising their GPA.',
          },
        ],
      },
    },
    include: { answers: true },
  });

  const eval1 = await prisma.evaluation.create({
    data: {
      submissionId: sub1.id,
      evaluatorId: faculty1.id,
      totalMarksAwarded: 9,
      maxMarks: 10,
      aiSuggestedMarks: 9,
      aiReasoning: 'Clear explanation of magnitude vs direction and strong identification of campus study duration as a confounder.',
      overallFeedback: 'Excellent conceptual clarity, Aarav. One minor addition could mention non-linear outliers, but your core reasoning is spot on.',
      isReleased: true,
      questionFeedbackJson: [
        { questionId: qs1.questions[0].id, marksAwarded: 4.5, maxMarks: 5, comment: 'Accurate distinction between sign and magnitude.' },
        { questionId: qs1.questions[1].id, marksAwarded: 4.5, maxMarks: 5, comment: 'Well-reasoned confounding variable.' },
      ],
    },
  });

  await prisma.evaluationHistory.create({
    data: {
      evaluationId: eval1.id,
      evaluatorId: faculty1.id,
      previousMarks: null,
      newMarks: 9,
      feedback: eval1.overallFeedback,
      note: 'Initial faculty evaluation confirmed',
    },
  });

  // Submission + AI Flag + Evaluation for student2
  const sub2 = await prisma.submission.create({
    data: {
      assignmentId: assign1.id,
      studentId: student2.id,
      questionSetId: qs2.id,
      status: SubmissionStatus.SUBMITTED,
      submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      answers: {
        create: [
          {
            personalizedQuestionId: qs2.questions[0].id,
            answerText: 'Dataset B exhibits a substantially stronger linear relationship because the absolute value |-0.78| = 0.78 exceeds |0.15| = 0.15. In a scatterplot, Dataset B would form a relatively narrow downward-sloping band, whereas Dataset A would appear widely dispersed with minimal linear trend.',
          },
          {
            personalizedQuestionId: qs2.questions[1].id,
            answerText: 'Correlation does not establish causation. Students with higher intrinsic academic motivation may simultaneously adopt planner apps and dedicate more deliberate practice to coursework, acting as a confounding variable.',
          },
        ],
      },
    },
    include: { answers: true },
  });

  await prisma.aiFlag.create({
    data: {
      submissionId: sub2.id,
      answerId: sub2.answers[0].id,
      reason: 'Formal boilerplate phrasing and uniform sentence cadence detected; faculty review recommended as a supporting check.',
      confidenceLevel: AiFlagConfidence.MEDIUM,
      indicatorLabel: 'Possible AI-generated content — review recommended',
      status: AiFlagStatus.PENDING_REVIEW,
    },
  });

  // 2) PUBLISHED ACTIVE ASSIGNMENT (Students can work on it right now)
  const futureDeadline = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const assign2 = await prisma.assignment.create({
    data: {
      title: 'Assignment 2: Z-Scores & Normal Distribution Applications',
      instructions: 'Complete both personalized questions using the Empirical Rule and z-score standardization. Save drafts as you work and submit before the deadline.',
      subjectId: subjectStat.id,
      chapterId: statCh2.id,
      topicId: topicDist.id,
      learningObjectives: topicDist.learningObjectives,
      difficulty: DifficultyLevel.MEDIUM,
      totalMarks: 10,
      deadline: futureDeadline,
      status: AssignmentStatus.PUBLISHED,
      facultyId: faculty1.id,
      approvedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      publishedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.assignmentMaterial.create({ data: { assignmentId: assign2.id, materialId: matDist.id } });
  for (const s of students) {
    await prisma.assignmentTarget.create({ data: { assignmentId: assign2.id, studentId: s.id } });
  }

  const bp2Q1 = await prisma.assignmentQuestion.create({
    data: { assignmentId: assign2.id, questionType: QuestionType.PROBLEM_SOLVING, marks: 5, orderIndex: 1 },
  });
  const bp2Q2 = await prisma.assignmentQuestion.create({
    data: { assignmentId: assign2.id, questionType: QuestionType.APPLICATION, marks: 5, orderIndex: 2 },
  });

  const activePrompts = [
    [
      'A statistics exam has mean 72 and standard deviation 8. A student scores 84. Calculate the z-score and explain what it indicates about their relative standing.',
      'Explain how the 68-95-99.7 rule helps estimate the percentage of observations between 56 and 88 for this exam.',
    ],
    [
      'A physics lab scores have mean 65 and standard deviation 5, while a chemistry quiz has mean 80 and standard deviation 10. If Maya scores 75 on physics and 90 on chemistry, compare her standardized z-scores.',
      'For a normal distribution of reaction times with mean 400 ms and SD 25 ms, what range captures roughly 95% of trials?',
    ],
    [
      'Daily delivery times follow a normal distribution with mean 32 minutes and standard deviation 4 minutes. Compute the z-score for a 24-minute delivery and interpret its sign.',
      'Why might an observation with z = +3.4 be flagged as unusual under the empirical rule?',
    ],
    [
      'Two scholarship exams have different scales: Exam X (mean 500, SD 50) and Exam Y (mean 100, SD 12). Which is relatively stronger: 575 on Exam X or 115 on Exam Y?',
      'Describe a real-world dataset where assuming a normal distribution would be inappropriate.',
    ],
  ];

  for (let i = 0; i < students.length; i++) {
    await prisma.studentQuestionSet.create({
      data: {
        assignmentId: assign2.id,
        studentId: students[i].id,
        status: QuestionSetStatus.PUBLISHED,
        generationSource: GenerationSource.DEV_FALLBACK,
        approvedAt: assign2.approvedAt,
        questions: {
          create: [
            {
              blueprintQuestionId: bp2Q1.id,
              questionType: QuestionType.PROBLEM_SOLVING,
              promptText: activePrompts[i][0],
              expectedRubric: 'Correct z = (x - mu)/sigma calculation and accurate interpretation of direction/magnitude.',
              learningObjective: topicDist.learningObjectives[0],
              marks: 5,
              orderIndex: 1,
            },
            {
              blueprintQuestionId: bp2Q2.id,
              questionType: QuestionType.APPLICATION,
              promptText: activePrompts[i][1],
              expectedRubric: 'Applies 68-95-99.7 rule accurately with clear reasoning.',
              learningObjective: topicDist.learningObjectives[1],
              marks: 5,
              orderIndex: 2,
            },
          ],
        },
      },
    });
  }

  // 3) PENDING APPROVAL ASSIGNMENT (Faculty can review, edit, regenerate, approve & publish)
  const assign3 = await prisma.assignment.create({
    data: {
      title: 'Assignment 3: Divide-and-Conquer Complexity Analysis',
      instructions: 'Trace the recursive execution of Merge Sort and justify its time and space complexity.',
      subjectId: subjectCs.id,
      chapterId: csCh1.id,
      topicId: topicMergeSort.id,
      learningObjectives: topicMergeSort.learningObjectives,
      difficulty: DifficultyLevel.HARD,
      totalMarks: 10,
      deadline: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
      status: AssignmentStatus.PENDING_APPROVAL,
      facultyId: faculty1.id,
    },
  });

  await prisma.assignmentMaterial.create({ data: { assignmentId: assign3.id, materialId: matMerge.id } });
  for (const s of [student1, student2, student3]) {
    await prisma.assignmentTarget.create({ data: { assignmentId: assign3.id, studentId: s.id } });
  }

  const bp3Q1 = await prisma.assignmentQuestion.create({
    data: { assignmentId: assign3.id, questionType: QuestionType.PROBLEM_SOLVING, marks: 5, orderIndex: 1 },
  });
  const bp3Q2 = await prisma.assignmentQuestion.create({
    data: { assignmentId: assign3.id, questionType: QuestionType.CONCEPTUAL, marks: 5, orderIndex: 2 },
  });

  for (let i = 0; i < 3; i++) {
    const sampleArrays = ['[38, 27, 43, 3, 9, 82, 10]', '[19, 7, 25, 12, 4, 31, 15]', '[52, 14, 61, 8, 23, 40, 2]'];
    await prisma.studentQuestionSet.create({
      data: {
        assignmentId: assign3.id,
        studentId: students[i].id,
        status: QuestionSetStatus.GENERATED,
        generationSource: GenerationSource.DEV_FALLBACK,
        questions: {
          create: [
            {
              blueprintQuestionId: bp3Q1.id,
              questionType: QuestionType.PROBLEM_SOLVING,
              promptText: `Trace Merge Sort step by step on the array ${sampleArrays[i]}. Show both the split tree and each merge step.`,
              expectedRubric: 'Correct recursive splits down to single elements and sorted merges back up.',
              learningObjective: topicMergeSort.learningObjectives[0],
              marks: 5,
              orderIndex: 1,
            },
            {
              blueprintQuestionId: bp3Q2.id,
              questionType: QuestionType.CONCEPTUAL,
              promptText: 'Using the recursion tree for T(n) = 2T(n/2) + cn, explain why Merge Sort remains O(n log n) even in the worst case, unlike naive Quicksort.',
              expectedRubric: 'Identifies log2(n) balanced levels with O(n) merge work per level.',
              learningObjective: topicMergeSort.learningObjectives[1],
              marks: 5,
              orderIndex: 2,
            },
          ],
        },
      },
    });
  }

  // Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: student1.id,
        type: 'MARKS_RELEASED',
        title: 'Marks Released: Assignment 1',
        message: 'Dr. Elena Vance released your evaluation (9/10) for Assignment 1: Interpreting Correlation in Empirical Data.',
        link: `/student/assignments/${assign1.id}`,
        isRead: false,
      },
      {
        userId: student1.id,
        type: 'NEW_ASSIGNMENT',
        title: 'New Assignment Published',
        message: 'Assignment 2: Z-Scores & Normal Distribution Applications is now available.',
        link: `/student/assignments/${assign2.id}`,
        isRead: false,
      },
      {
        userId: faculty1.id,
        type: 'NEW_SUBMISSION',
        title: 'Submission Ready for Review',
        message: 'Maya Lin submitted Assignment 1: Interpreting Correlation in Empirical Data (1 AI-use review indicator).',
        link: `/faculty/submissions/${sub2.id}`,
        isRead: false,
      },
      {
        userId: faculty1.id,
        type: 'APPROVAL_NEEDED',
        title: 'Question Sets Pending Approval',
        message: 'Assignment 3: Divide-and-Conquer Complexity Analysis has personalized question sets ready for your approval.',
        link: `/faculty/assignments/${assign3.id}/review`,
        isRead: false,
      },
    ],
  });

  // Sample AI Assistant Conversation for Student 1
  await prisma.aiConversation.create({
    data: {
      studentId: student1.id,
      assignmentId: assign2.id,
      title: 'Z-Scores Guidance',
      messages: {
        create: [
          {
            sender: 'STUDENT',
            actionType: 'HINT',
            content: 'Give me a hint on how to interpret a positive z-score.',
          },
          {
            sender: 'ASSISTANT',
            actionType: 'HINT',
            content: 'Think about the formula z = (x - mu) / sigma. If x is larger than the mean mu, what happens to the numerator? What does that tell you about whether the score is above or below average, and how does sigma act as the unit of measurement?',
            sourceUsed: matDist.title,
          },
        ],
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: faculty1.id,
      action: 'SEED_DATABASE',
      entityType: 'System',
      entityId: faculty1.id,
      metadata: { message: 'Initial demo academic environment seeded' },
    },
  });

  console.log('Seed completed successfully.');
  console.log('Faculty Demo Login: faculty@intella.edu / Faculty@123');
  console.log('Student Demo Login: student@intella.edu / Student@123');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
