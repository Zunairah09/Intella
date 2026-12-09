import swaggerJsdoc from 'swagger-jsdoc';

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'INTELLA REST API',
    version: '1.0.0',
    description:
      'INTELLA AI-assisted personalized learning and assessment platform API. All endpoints use /api/v1 prefix and JWT Bearer authentication.',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API v1',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Subjects' },
    { name: 'Materials' },
    { name: 'Assignments' },
    { name: 'Student Assignments' },
    { name: 'Submissions & Evaluation' },
    { name: 'AI Services' },
    { name: 'Analytics & Progress' },
    { name: 'Notifications' },
  ],
  paths: {
    '/auth/register': {
      post: { tags: ['Auth'], summary: 'Register a new user', security: [], responses: { 201: { description: 'Registered' } } },
    },
    '/auth/login': {
      post: { tags: ['Auth'], summary: 'Authenticate user and issue JWT', security: [], responses: { 200: { description: 'Authenticated' } } },
    },
    '/auth/logout': {
      post: { tags: ['Auth'], summary: 'Logout current user', responses: { 200: { description: 'Logged out' } } },
    },
    '/auth/me': {
      get: { tags: ['Auth'], summary: 'Get authenticated user profile', responses: { 200: { description: 'Current user' } } },
      put: { tags: ['Auth'], summary: 'Update authenticated user profile', responses: { 200: { description: 'Updated' } } },
    },
    '/users': {
      get: { tags: ['Users'], summary: 'List users/students (Faculty only)', responses: { 200: { description: 'User list' } } },
      post: { tags: ['Users'], summary: 'Create student/user account (Faculty only)', responses: { 201: { description: 'User created' } } },
    },
    '/users/{id}': {
      get: { tags: ['Users'], summary: 'Get user profile & progress (Faculty only)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'User details' } } },
      put: { tags: ['Users'], summary: 'Update user details & enrollments (Faculty only)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
      delete: { tags: ['Users'], summary: 'Delete user (Faculty only)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
    },
    '/subjects': {
      get: { tags: ['Subjects'], summary: 'List subjects (scoped by role)', responses: { 200: { description: 'Subject list' } } },
      post: { tags: ['Subjects'], summary: 'Create subject (Faculty only)', responses: { 201: { description: 'Created' } } },
    },
    '/subjects/{id}': {
      get: { tags: ['Subjects'], summary: 'Get subject detail', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Subject detail' } } },
      put: { tags: ['Subjects'], summary: 'Update subject', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
      delete: { tags: ['Subjects'], summary: 'Delete subject', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
    },
    '/subjects/{id}/structure': {
      get: { tags: ['Subjects'], summary: 'Get Subject -> Chapter -> Topic hierarchy', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Hierarchy' } } },
    },
    '/subjects/{id}/chapters': {
      post: { tags: ['Subjects'], summary: 'Create chapter under subject', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 201: { description: 'Chapter created' } } },
    },
    '/subjects/{id}/enrollments': {
      put: { tags: ['Subjects'], summary: 'Assign students to subject', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Enrollments updated' } } },
    },
    '/chapters/{id}/topics': {
      post: { tags: ['Subjects'], summary: 'Create topic with learning objectives under chapter', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 201: { description: 'Topic created' } } },
    },
    '/materials': {
      get: { tags: ['Materials'], summary: 'List study materials', responses: { 200: { description: 'Material list' } } },
      post: { tags: ['Materials'], summary: 'Upload PDF/doc or create study note (Faculty only)', responses: { 201: { description: 'Material created' } } },
    },
    '/materials/{id}': {
      get: { tags: ['Materials'], summary: 'Get study material', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Material detail' } } },
      put: { tags: ['Materials'], summary: 'Update study material', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
      delete: { tags: ['Materials'], summary: 'Delete study material', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
    },
    '/materials/{id}/download': {
      get: { tags: ['Materials'], summary: 'Download or preview uploaded file', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'File stream' } } },
    },
    '/assignments': {
      get: { tags: ['Assignments'], summary: 'List faculty assignments', responses: { 200: { description: 'Assignment list' } } },
      post: { tags: ['Assignments'], summary: 'Create assignment blueprint', responses: { 201: { description: 'Created' } } },
    },
    '/assignments/{id}': {
      get: { tags: ['Assignments'], summary: 'Get assignment detail', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Assignment detail' } } },
      put: { tags: ['Assignments'], summary: 'Update assignment', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
    },
    '/assignments/{id}/generate-questions': {
      post: { tags: ['Assignments'], summary: 'Generate personalized student question sets', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Generated' } } },
    },
    '/assignments/{id}/question-sets': {
      get: { tags: ['Assignments'], summary: 'View generated question sets for all target students', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Question sets' } } },
    },
    '/assignments/{id}/approve': {
      post: { tags: ['Assignments'], summary: 'Approve assignment & question sets (Faculty only)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Approved' } } },
    },
    '/assignments/{id}/publish': {
      post: { tags: ['Assignments'], summary: 'Publish approved assignment to students (Faculty only)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Published' } } },
    },
    '/personalized-questions/{questionId}': {
      put: { tags: ['Assignments'], summary: 'Edit a personalized question', parameters: [{ name: 'questionId', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
      delete: { tags: ['Assignments'], summary: 'Remove a personalized question', parameters: [{ name: 'questionId', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
    },
    '/personalized-questions/{questionId}/regenerate': {
      post: { tags: ['Assignments'], summary: 'Regenerate a single personalized question', parameters: [{ name: 'questionId', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Regenerated' } } },
    },
    '/students/me/assignments': {
      get: { tags: ['Student Assignments'], summary: 'List published assignments for authenticated student', responses: { 200: { description: 'Student assignments' } } },
    },
    '/students/me/assignments/{id}': {
      get: { tags: ['Student Assignments'], summary: 'Get student personalized assignment workspace data', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Workspace detail' } } },
    },
    '/assignments/{id}/draft': {
      put: { tags: ['Submissions & Evaluation'], summary: 'Save draft answers for assignment', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Draft saved' } } },
    },
    '/assignments/{id}/submissions': {
      post: { tags: ['Submissions & Evaluation'], summary: 'Submit assignment answers', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 201: { description: 'Submitted' } } },
    },
    '/submissions/{id}/draft': {
      put: { tags: ['Submissions & Evaluation'], summary: 'Save draft answers by submission ID', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Draft saved' } } },
    },
    '/submissions/{id}': {
      get: { tags: ['Submissions & Evaluation'], summary: 'Get submission details', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Submission detail' } } },
    },
    '/faculty/submissions': {
      get: { tags: ['Submissions & Evaluation'], summary: 'List submissions for faculty evaluation', responses: { 200: { description: 'Submission list' } } },
    },
    '/submissions/{id}/evaluate': {
      post: { tags: ['Submissions & Evaluation'], summary: 'Confirm faculty evaluation & final marks', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Evaluated' } } },
    },
    '/submissions/{id}/evaluation': {
      get: { tags: ['Submissions & Evaluation'], summary: 'Get evaluation and history', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Evaluation' } } },
    },
    '/submissions/{id}/reopen': {
      post: { tags: ['Submissions & Evaluation'], summary: 'Reopen submission for student revision', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Reopened' } } },
    },
    '/ai-flags/{flagId}': {
      patch: { tags: ['Submissions & Evaluation'], summary: 'Update AI-use review indicator status (Faculty only)', parameters: [{ name: 'flagId', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' } } },
    },
    '/ai/status': {
      get: { tags: ['AI Services'], summary: 'Check server-side AI provider configuration status', responses: { 200: { description: 'Status' } } },
    },
    '/ai/hints': {
      post: { tags: ['AI Services'], summary: 'Request guided AI hint without full answers', responses: { 200: { description: 'Hint response' } } },
    },
    '/ai/explanations': {
      post: { tags: ['AI Services'], summary: 'Request concept explanation grounded in approved materials', responses: { 200: { description: 'Explanation response' } } },
    },
    '/ai/evaluate': {
      post: { tags: ['AI Services'], summary: 'Request AI-assisted evaluation suggestion (Faculty only)', responses: { 200: { description: 'Suggestion' } } },
    },
    '/ai/conversations': {
      get: { tags: ['AI Services'], summary: 'List student AI assistant conversations', responses: { 200: { description: 'Conversations' } } },
    },
    '/students/me/progress': {
      get: { tags: ['Analytics & Progress'], summary: 'Get real-time student progress & marks', responses: { 200: { description: 'Progress metrics' } } },
    },
    '/faculty/analytics': {
      get: { tags: ['Analytics & Progress'], summary: 'Get faculty dashboard & analytics metrics', responses: { 200: { description: 'Analytics metrics' } } },
    },
    '/notifications': {
      get: { tags: ['Notifications'], summary: 'List user notifications', responses: { 200: { description: 'Notifications' } } },
    },
    '/notifications/{id}/read': {
      patch: { tags: ['Notifications'], summary: 'Mark a notification as read', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Marked read' } } },
    },
    '/notifications/read-all': {
      patch: { tags: ['Notifications'], summary: 'Mark all notifications as read', responses: { 200: { description: 'Marked all read' } } },
    },
  },
};

export const openApiSpec = swaggerJsdoc({
  definition: swaggerSpec,
  apis: [],
});
