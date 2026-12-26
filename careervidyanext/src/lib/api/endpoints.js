// ─────────────────────────────────────────────────────────────────────────────
// SINGLE SOURCE OF TRUTH for every backend URL the frontend calls.
//
//   import { ENDPOINTS } from "@/lib/api";
//   api.get(ENDPOINTS.course.bySlug(slug));
//
// Never hard-code "/api/v1/..." in a page or component — add it here, once.
// Paths are relative: Next.js rewrites /api/v1/* to the backend (next.config.mjs).
// ─────────────────────────────────────────────────────────────────────────────

const V1 = "/api/v1";
const enc = encodeURIComponent;

export const ENDPOINTS = Object.freeze({
  // Connected catalog — backend src/modules/catalog. Search, filters, compare and the
  // data that links courses ↔ universities ↔ specializations ↔ blogs ↔ coupons.
  catalog: {
    search: `${V1}/catalog/search`,
    suggest: `${V1}/catalog/suggest`,
    domains: `${V1}/catalog/domains`,
    courses: `${V1}/catalog/courses`,
    universities: `${V1}/catalog/universities`,
    specializations: `${V1}/catalog/specializations`,
    specializationPaths: `${V1}/catalog/specializations/paths`,
    courseGraph: (slug) => `${V1}/catalog/courses/${enc(slug)}/graph`,
    specialization: (course, slug) => `${V1}/catalog/courses/${enc(course)}/specializations/${enc(slug)}`,
    universityGraph: (slug) => `${V1}/catalog/universities/${enc(slug)}/graph`,
    compare: `${V1}/catalog/compare`,
    blogLinks: (slug) => `${V1}/catalog/blogs/${enc(slug)}/links`,
    admin: {
      report: `${V1}/catalog/admin/report`,
      pickers: `${V1}/catalog/admin/pickers`,
      domains: `${V1}/catalog/admin/domains`,
      domain: (id) => `${V1}/catalog/admin/domains/${id}`,
      specializations: `${V1}/catalog/admin/specializations`,
      specialization: (id) => `${V1}/catalog/admin/specializations/${id}`,
      offerings: `${V1}/catalog/admin/offerings`,
      offering: (id) => `${V1}/catalog/admin/offerings/${id}`,
      page: (kind, id) => `${V1}/catalog/admin/pages/${kind}/${id}`,
      blogLinks: (id) => `${V1}/catalog/admin/blogs/${id}/links`,
      resyncUniversity: (id) => `${V1}/catalog/admin/sync/university/${id}`,
      uploadImage: `${V1}/catalog/admin/upload-image`,
      courseDomain: (id) => `${V1}/catalog/admin/courses/${id}/domain`,
    },
  },

  auth: {
    sendOtp: `${V1}/send-otp`,
    verifyOtp: `${V1}/verify-otp`,
    refresh: `${V1}/refresh`,
    logout: `${V1}/logout`,
    me: `${V1}/me`, // admin / subadmin profile
    subAdmins: `${V1}/sub-admins`,
    assignAccess: `${V1}/assign-access`,
    revokeAccess: `${V1}/revoke-access`,
  },

  // Generic OTP (SMS / WhatsApp / email) — backend src/modules/otp
  otp: {
    send: `${V1}/otp/send`,
    verify: `${V1}/otp/verify`,
  },

  students: {
    root: `${V1}/students`,
    byId: (id) => `${V1}/students/${id}`,
    me: `${V1}/students/me`,
    appliedCourses: `${V1}/students/applied-courses`,
    notifications: `${V1}/students/notifications`,
    notificationsRead: `${V1}/students/notifications/read`,
  },

  counselor: {
    root: `${V1}/counselor`,
    byId: (id) => `${V1}/counselor/${id}`,
    login: `${V1}/counselor/login`,
    me: `${V1}/counselor/me`,
    forgotPassword: `${V1}/counselor/forgot-password`,
    resetPassword: `${V1}/counselor/reset-password`,
    teamLead: (id) => `${V1}/counselor/${id}/team-lead`,
    team: (id) => `${V1}/counselor/${id}/team`,
    myTeam: `${V1}/counselor/team/my-team`,
    teamLeads: `${V1}/counselor/team/leads`,
    notifications: `${V1}/counselor/notifications`,
    notificationsRead: `${V1}/counselor/notifications/read`,
    sessionHeartbeat: `${V1}/counselor/session/heartbeat`,
    sessionClose: `${V1}/counselor/session/close`,
    analytics: `${V1}/counselor/analytics`,
    analyticsById: (id) => `${V1}/counselor/analytics/${id}`,
    analyticsMe: `${V1}/counselor/analytics/me`,
    leaderboard: `${V1}/counselor/analytics/leaderboard`,
    hoursSummary: `${V1}/counselor/analytics/hours-summary`,
    hoursSummaryMe: `${V1}/counselor/analytics/hours-summary/me`,
    hoursSummaryById: (id) => `${V1}/counselor/analytics/hours-summary/${id}`,
  },

  course: {
    root: `${V1}/course`,
    short: `${V1}/short`,
    byId: (id) => `${V1}/course/${id}`,
    bySlug: (slug) => `${V1}/course/slug/${enc(slug)}`,
    search: `${V1}/course/search`,
    universities: (id) => `${V1}/course/${id}/universities`,
  },

  specialization: {
    root: `${V1}/specializations/course`,
    byId: (id) => `${V1}/specializations/course/${id}`,
    bySlug: (slug) => `${V1}/specializations/course/slug/${enc(slug)}`,
    bulkUpload: `${V1}/specializations/course/bulk-upload`,
  },

  university: {
    root: `${V1}/university`,
    options: `${V1}/university/options`,
    byId: (id) => `${V1}/university/${id}`,
    bySlug: (slug) => `${V1}/university/slug/${enc(slug)}`,
    search: `${V1}/university/search/all`,
  },

  blog: {
    root: `${V1}/blog`,
    byId: (id) => `${V1}/blog/${id}`,
    bySlug: (slug) => `${V1}/blog/slug/${enc(slug)}`,
    bulkExcel: `${V1}/blog/bulk-excel`,
    uploadImage: `${V1}/blog/upload-image`,
  },

  leads: {
    root: `${V1}/leads`,
    byId: (id) => `${V1}/leads/${id}`,
    timeline: (id) => `${V1}/leads/${id}/timeline`,
    autoAssign: (id) => `${V1}/leads/${id}/auto-assign`,
    upload: `${V1}/leads/upload`,
    analytics: `${V1}/leads/analytics`,
    assignSelected: `${V1}/leads/assign-selected`,
    bulkAutoAssign: `${V1}/leads/bulk-auto-assign`,
    bulkDelete: `${V1}/leads/bulk-delete`,
    byCounselor: `${V1}/leads/by-counselor`,
    dailySummary: `${V1}/leads/daily-summary`,
    statusSummary: `${V1}/leads/status-summary`,
    reassignInactive: `${V1}/leads/reassign-inactive`,
    rescoreAll: `${V1}/leads/rescore-all`,
    scoreBreakdown: `${V1}/leads/score-breakdown`,
    transfer: `${V1}/leads/transfer`,
    counselorLeads: `${V1}/counselor-leads`,
    assignmentConfig: `${V1}/assignment-config`,
    followupConfig: `${V1}/followup-config`,
    followupRunNow: `${V1}/followup-config/run-now`,
    automationLogs: `${V1}/automation-logs`,
  },

  leadAdmission: {
    root: `${V1}/ad`,
    byId: (id) => `${V1}/ad/${id}`,
    documents: (id) => `${V1}/ad/${id}/documents`,
    document: (id, docId) => `${V1}/ad/${id}/documents/${docId}`,
    verifyDocument: (id, docId) => `${V1}/ad/${id}/documents/${docId}/verify`,
    verifyAllDocuments: (id) => `${V1}/ad/${id}/documents/verify-all`,
    notifications: `${V1}/ad/notifications`,
  },

  admissions: {
    root: `${V1}/admissions`,
    byId: (id) => `${V1}/admissions/${id}`,
    status: `${V1}/admissions/status`,
    verify: (id) => `${V1}/admissions/${id}/verify`,
  },

  admissionFees: {
    all: `${V1}/admissionfess/all`,
    add: `${V1}/admissionfess/add`,
    bulkUpload: `${V1}/admissionfess/bulk-upload`,
    update: (id) => `${V1}/admissionfess/update/${id}`,
    remove: (id) => `${V1}/admissionfess/delete/${id}`,
  },

  // Career Finder tests — backend src/modules/assessment.
  assessments: {
    list: `${V1}/assessments`,
    take: (slug) => `${V1}/assessments/${encodeURIComponent(slug)}`,
    submit: (slug) => `${V1}/assessments/${encodeURIComponent(slug)}/submit`,
    myReports: `${V1}/assessments/reports/mine`,
    report: (id) => `${V1}/assessments/reports/${id}`,
    adminList: `${V1}/assessments/admin/list`,
    adminCreate: `${V1}/assessments/admin`,
    adminById: (id) => `${V1}/assessments/admin/${id}`,
    adminAttempts: `${V1}/assessments/admin/attempts`,
    adminAttempt: (id) => `${V1}/assessments/admin/attempts/${id}`,
  },

  // "Suggest me a university" questionnaire — backend src/modules/suggest.
  suggest: {
    options: `${V1}/suggest/options`,
    submit: `${V1}/suggest`,
    result: (code) => `${V1}/suggest/result/${encodeURIComponent(code)}`,
    list: `${V1}/suggest`,
    byId: (id) => `${V1}/suggest/${id}`,
  },

  callback: {
    request: `${V1}/callback/request`,
    quick: `${V1}/callback/quick`,
    all: `${V1}/callback/all`,
    byId: (id) => `${V1}/callback/${id}`,
    status: (id) => `${V1}/callback/${id}/status`,
  },

  slot: {
    available: `${V1}/slot/available`,
    book: (id) => `${V1}/slot/book/${id}`,
    add: `${V1}/slot/add`,
    adminAll: `${V1}/slot/admin/all`,
    approve: (id) => `${V1}/slot/admin/approve/${id}`,
    reject: (id) => `${V1}/slot/admin/reject/${id}`,
    update: (id) => `${V1}/slot/admin/update/${id}`,
    remove: (id) => `${V1}/slot/admin/delete/${id}`,
  },

  coupons: {
    root: `${V1}/coupons`,
    public: `${V1}/coupons/public`,
    lookup: `${V1}/coupons/lookup`,
    claim: `${V1}/coupons/claim`,
    byCourse: (courseId) => `${V1}/coupons/course/${courseId}`,
    toggle: (id) => `${V1}/coupons/${id}/toggle`,
    usage: (id) => `${V1}/coupons/${id}/usage`,
  },

  qa: {
    questions: `${V1}/qa/questions`,
    myQuestions: `${V1}/qa/questions/mine`,
    question: (id) => `${V1}/qa/questions/${id}`,
    answers: (questionId) => `${V1}/qa/questions/${questionId}/answers`,
    answer: (id) => `${V1}/qa/answers/${id}`,
    helpful: (id) => `${V1}/qa/answers/${id}/helpful`,
    questionAction: (id, action) => `${V1}/qa/questions/${id}/${action}`, // close | reopen
  },

  analytics: {
    sessionStart: `${V1}/analytics/session/start`,
    sessionHeartbeat: `${V1}/analytics/session/heartbeat`,
    sessionEnd: `${V1}/analytics/session/end`,
    pageEnter: `${V1}/analytics/page/enter`,
    pageExit: `${V1}/analytics/page/exit`,
    event: `${V1}/analytics/event`,
    courseView: `${V1}/analytics/course-view`,
    topCourses: `${V1}/analytics/courses/top`,
    dashboardSummary: `${V1}/analytics/dashboard-summary`,
    visitorJourney: (sessionId) => `${V1}/analytics/visitor-journey/${sessionId}`,
  },

  visitor: {
    track: `${V1}/track`,
    byId: (id) => `${V1}/visitor/${id}`,
    total: `${V1}/total`,
    unique: `${V1}/unique`,
    daily: `${V1}/daily`,
  },

  newsletter: {
    subscribe: `${V1}/subscribe`,
    unsubscribe: `${V1}/unsubscribe`,
    logs: `${V1}/logs`,
    logDeliveries: (id) => `${V1}/logs/${id}/deliveries`,
    subscriberById: (id) => `${V1}/subscribers/${id}`,
    subscribers: `${V1}/subscribers`,
    export: `${V1}/subscribers/export`,
    send: `${V1}/send`,
    analytics: `${V1}/newsletter/analytics`,
    preview: `${V1}/newsletter/preview`,
    sendTest: `${V1}/newsletter/send-test`,
  },

  content: {
    banner: `${V1}/banner`,
    bannerActive: `${V1}/banner/active`,
    bannerById: (id) => `${V1}/banner/${id}`,
    team: `${V1}/team`,
    teamById: (id) => `${V1}/team/${id}`,
    manageTeam: `${V1}/manage`,
    manageTeamById: (id) => `${V1}/manage/${id}`,
    ourStudents: `${V1}/ourstudent`,
    ourStudentById: (id) => `${V1}/ourstudent/${id}`,
    offer: `${V1}/offer`,
    offerById: (id) => `${V1}/offer/${id}`,
    offerByType: (type) => `${V1}/offer/type/${type}`,
    notifications: `${V1}/notifications`,
    notificationById: (id) => `${V1}/notifications/${id}`,
    reviews: `${V1}/review`,
    reviewsByCounsellor: (id) => `${V1}/review/${id}`,
    reviewsByUniversity: (id) => `${V1}/review/university/${id}`,
    reviewsByCourse: (courseId, universityId) =>
      universityId ? `${V1}/review/course/${courseId}/${universityId}` : `${V1}/review/course/${courseId}`,
    videos: `${V1}/videos`,
    videoAdd: `${V1}/videos/add`,
    videoById: (id) => `${V1}/videos/${id}`,
    states: `${V1}/states`,
    locationBulkUpload: `${V1}/bulk-upload`,
    districts: (state) => `${V1}/districts/${enc(state)}`,
    compare: `${V1}/`,
    getInTouch: `${V1}/getintouch`,
    getInTouchById: (id) => `${V1}/getintouch/${id}`,
  },

  careers: {
    jobs: `${V1}/addjob`,
    jobById: (id) => `${V1}/addjob/${id}`,
    resume: `${V1}/resume`,
  },

  tickets: {
    root: `${V1}/tickat`,
    byId: (id) => `${V1}/tickat/${id}`,
    notifyAll: `${V1}/tickat/notify-all`,
    broadcast: (id) => `${V1}/tickat/notify-all/${id}`,
    notify: (ticketId) => `${V1}/tickat/${ticketId}/notify`,
    resolve: (ticketId) => `${V1}/tickat/${ticketId}/resolve`,
  },

  employees: {
    root: `${V1}/employees`,
    byId: (id) => `${V1}/employees/${id}`,
    toggle: (id) => `${V1}/employees/${id}/toggle`,
    stats: `${V1}/employees/stats`,
    alerts: `${V1}/employees/alerts`,
    upload: `${V1}/employees/upload`,
    template: `${V1}/employees/upload/template`,
  },

  reports: {
    preview: `${V1}/reports/preview`,
    pdf: `${V1}/reports/export/pdf`,
    spreadsheet: `${V1}/reports/export/spreadsheet`,
  },

  admin: {
    securityConfig: `${V1}/security-config`,
    messagingStatus: `${V1}/system/messaging-status`,
  },
});

export default ENDPOINTS;
