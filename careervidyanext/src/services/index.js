// Feature services — pages call these, never axios/URLs directly.
//   import { courseService, otpService } from "@/services";
export { http, crud } from "./http.js";
export { authService } from "./auth.service.js";
export { otpService } from "./otp.service.js";
export { callbackService } from "./callback.service.js";
export {
  videoService,
  contentService,
  bannerService,
  offerService,
  notificationService,
  ourStudentService,
  enquiryService,
} from "./content.service.js";
export { catalogService, courseService, universityService, blogService, couponService, reviewService } from "./catalog.service.js";
export { slotService } from "./slot.service.js";
export { leadService } from "./lead.service.js";
export { counsellorService } from "./counsellor.service.js";
export { leadAdmissionService } from "./leadAdmission.service.js";
export { qaService } from "./qa.service.js";
export { jobService, applicationService, ticketService, admissionFeeService } from "./careers.service.js";
export { employeeService, reportService, visitorService, securityConfigService, dashboardService, studentService } from "./admin.service.js";
export { suggestService } from "./suggest.service.js";
export { assessmentService } from "./assessment.service.js";
