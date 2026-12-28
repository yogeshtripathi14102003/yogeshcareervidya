// Sidebar menus for the admin and counsellor dashboards.
// Add, rename or reorder links here; the DashboardShell only renders this data.
//
// `perm` is the permission key a sub-admin must have to see an item. It must
// match the keys already stored on sub-admin accounts, so don't change an
// existing `perm` when you rename a label; only `label` is shown on screen.
import {
  LayoutDashboard, Users, UserPlus, Tag, Image as ImageIcon, MessageSquare, Mail, Lock, Award,
  Trophy, TrendingUp, Settings2, Clock3, Flame, Calendar, FolderKanban, FileText, BarChart3,
  Briefcase, Video, MapPin, BookOpen, GraduationCap, Trash2, Upload, Bell, ClipboardCheck,
  Newspaper, ListChecks, PhoneCall, BadgeCheck, User, Settings, Ticket, History, Compass, CreditCard,
} from "lucide-react";

export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, perm: "dashboard" },
  { href: "/admin/visitors", label: "Visitors", icon: Users, perm: "visitors" },
  {
    id: "queries",
    label: "Admission & Queries",
    icon: ClipboardCheck,
    children: [
      { href: "/admin/students", label: "All Students", icon: Users, perm: "all students" },
      { href: "/admin/queries", label: "Get Queries", icon: MessageSquare, perm: "get queries" },
      { href: "/admin/apply-admission", label: "Apply Admission", icon: ClipboardCheck, perm: "apply admission" },
      { href: "/admin/add-subsidy", label: "Add Subsidy", icon: FileText, perm: "add subsidy" },
      { href: "/admin/callbacks", label: "Callback", icon: PhoneCall, perm: "callback" },
    ],
  },
  {
    id: "content",
    label: "Courses & Content",
    icon: GraduationCap,
    children: [
      { href: "/admin/catalog", label: "Catalog & Page Design", icon: Compass, perm: "catalog" },
      { href: "/admin/add-course", label: "Add Online Courses", icon: BookOpen, perm: "add online courses" },
      { href: "/admin/edit-course", label: "Edit Online Course", icon: BookOpen, perm: "edit online course" },
      { href: "/admin/add-university", label: "Add Universities", icon: GraduationCap, perm: "add universities" },
      { href: "/admin/universities", label: "Edit Universities", icon: BarChart3, perm: "edit   universities data" },
      { href: "/admin/add-blog", label: "Add Blog", icon: Newspaper, perm: "add blog" },
      { href: "/admin/blogs", label: "Blog List", icon: FileText, perm: "get blog list" },
      { href: "/admin/placed-students", label: "Placed Students", icon: Award, perm: "placed students" },
      { href: "/admin/add-team", label: "Add Team", icon: UserPlus, perm: "add team" },
      { href: "/admin/team", label: "Our Team", icon: Users, perm: "our team" },
      { href: "/admin/banners", label: "Banners", icon: ImageIcon, perm: "banners" },
      { href: "/admin/state", label: "States", icon: MapPin, perm: "state" },
      { href: "/admin/newsletter", label: "Newsletter", icon: Mail, perm: "newsletter" },
      { href: "/admin/career-tests", label: "Career Tests", icon: Compass, perm: "career tests" },
      { href: "/admin/add-coupon", label: "Add Coupon", icon: Tag, perm: "add coupon" },
    ],
  },
  {
    id: "jobs",
    label: "Jobs & Media",
    icon: Briefcase,
    children: [
      { href: "/admin/jobs", label: "Job Posts", icon: Briefcase, perm: "job posts" },
      { href: "/admin/applications", label: "Applications", icon: FileText, perm: "applications" },
      { href: "/admin/videos", label: "Videos", icon: Video, perm: "videos" },
    ],
  },
  {
    id: "crm",
    label: "CRM",
    icon: TrendingUp,
    children: [
      { href: "/admin/add-counsellor", label: "Add Counsellor", icon: UserPlus, perm: "addcounselor" },
      { href: "/admin/counsellor-report", label: "Counsellor Report", icon: FileText, perm: "counselor report" },
      { href: "/admin/detail-report", label: "Detail Report", icon: FileText, perm: "detail report" },
      { href: "/admin/lead-analytics", label: "Lead Analytics", icon: TrendingUp, perm: "leadanalytics" },
      { href: "/admin/suggestions", label: "University Suggestions", icon: ListChecks, perm: "suggestions" },
      { href: "/admin/counsellor-leaderboard", label: "Counsellor Leaderboard", icon: Trophy, perm: "counselorleaderboard" },
      { href: "/admin/smart-assignment", label: "Smart Assignment", icon: Settings2, perm: "assignmentconfig" },
      { href: "/admin/follow-up-automation", label: "Follow-up Automation", icon: Clock3, perm: "followupautomation" },
      { href: "/admin/lead-scoring", label: "AI Lead Scoring", icon: Flame, perm: "leadscoring" },
      { href: "/admin/reports", label: "Reports", icon: Calendar, perm: "reports" },
      { href: "/admin/qa", label: "Student Q&A", icon: MessageSquare, perm: "qapanel" },
    ],
  },
  {
    id: "documents",
    label: "Documents",
    icon: FileText,
    children: [
      { href: "/admin/document-check", label: "Document Check", icon: ClipboardCheck, perm: "admindocumentcheck" },
      { href: "/admin/document-delete", label: "Document Delete", icon: Trash2, perm: "documentdelete" },
      { href: "/admin/document-report", label: "Document Report", icon: BarChart3, perm: "docreport" },
    ],
  },
  {
    id: "employees",
    label: "Employees",
    icon: FolderKanban,
    children: [
      { href: "/admin/employees/upload", label: "Employee Upload", icon: Upload, perm: "employeeupload" },
      { href: "/admin/employees/dashboard", label: "Employee Dashboard", icon: LayoutDashboard, perm: "dashbord" },
      { href: "/admin/employees/alerts", label: "Employee Alerts", icon: Bell, perm: "employeealerts" },
      { href: "/admin/employees/list", label: "Employee List", icon: ListChecks, perm: "employeelist" },
    ],
  },
  {
    id: "security",
    label: "Security",
    icon: Lock,
    children: [
      { href: "/admin/security-settings", label: "Security Settings", icon: Settings2, perm: "securitysettings" },
      { href: "/admin/security", label: "Security", icon: Lock, perm: "security" },
    ],
  },
  { href: "/admin/slots", label: "Slot Management", icon: Calendar, perm: "slotmanagement" },
];

export const COUNSELOR_NAV = [
  { href: "/counsellor-dashboard/report", label: "Dashboard", icon: LayoutDashboard },
  { href: "/counsellor-dashboard/my-performance", label: "My Performance", icon: BadgeCheck },
  { href: "/counsellor-dashboard/lead", label: "Leads", icon: Users },
  { href: "/counsellor-dashboard/my-team", label: "My Team", icon: Users, teamLeadOnly: true },
  { href: "/counsellor-dashboard/profile", label: "Profile", icon: User },
  { href: "/counsellor-dashboard/referrals", label: "Referral & Admission", icon: Settings },
  { href: "/counsellor-dashboard/admission", label: "Admissions", icon: GraduationCap },
  { href: "/counsellor-dashboard/tickets", label: "Generate Ticket", icon: Ticket },
  { href: "/counsellor-dashboard/document-upload", label: "Document Upload", icon: Upload },
  { href: "/counsellor-dashboard/remark-history", label: "Remark History", icon: History },
  { href: "/counsellor-dashboard/qa", label: "Student Q&A", icon: MessageSquare },
];

export const STUDENT_NAV = [
  { href: "/user", label: "Dashboard", icon: LayoutDashboard },
  { href: "/user/profile", label: "My Profile", icon: User },
  { href: "/user/admission-status", label: "Admission Status", icon: GraduationCap },
  { href: "/user/courses", label: "My Courses", icon: BookOpen },
  { heading: "Resources" },
  { href: "/emi-calculator", label: "Best EMI Options", icon: CreditCard },
  { href: "/why-careervidya/career-finder", label: "Career Finder", icon: Compass },
  { href: "/connect-with-alumni", label: "Connect with Alumni", icon: Users },
  { href: "/user/qa", label: "Q&A Panel", icon: MessageSquare },
];

const norm = (s) => String(s || "").toLowerCase().trim();

/** Keeps only the items this user may open; drops groups that end up empty. */
export function filterNav(items, { role, permissions = [], isTeamLead = false } = {}) {
  const perms = new Set(permissions.map(norm));
  const allowed = (item) => {
    if (item.teamLeadOnly && !isTeamLead) return false;
    if (!item.perm || role === "admin") return true;
    return perms.has(norm(item.perm));
  };
  return items
    .map((item) => {
      if (!item.children) return allowed(item) ? item : null;
      const children = item.children.filter(allowed);
      return children.length ? { ...item, children } : null;
    })
    .filter(Boolean);
}
