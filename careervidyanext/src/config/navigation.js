// All header / mobile-menu links in one place. Add or reorder links here —
// the header components only render this data.
import { Calculator,
  GraduationCap, Handshake, IndianRupee, Users, Compass, Award, Briefcase, BookOpen,
  School, Landmark, Building2, Globe2, BadgeCheck, Library, FileText, Ticket, Scale,
  ShieldCheck, MessagesSquare,
} from "lucide-react";

export const POPULAR_COURSES = [
  { href: "/course/online-mba-1", label: "Online MBA", icon: GraduationCap },
  { href: "/course/1-year-online-mba", label: "One Year Online MBA", icon: GraduationCap },
  { href: "/course/online-mca", label: "Online MCA", icon: BookOpen },
  { href: "/course/bba-bachelor-of-business-administration", label: "Online BBA", icon: Briefcase },
  { href: "/course/online-bca-bachelor-of-computer-applications", label: "Online BCA", icon: BookOpen },
  { href: "/course/online-ba-bachelors-of-arts", label: "Online BA", icon: GraduationCap },
  { href: "/course/online-ma-masters-of-arts", label: "Online MA", icon: GraduationCap },
  { href: "/course/online-bcom-bachelors-of-commerce", label: "Online B.Com", icon: Briefcase },
  { href: "/course/mcom-master-of-commerce", label: "M.Com", icon: Briefcase },
  { href: "/course/btech-bachelors-of-technology", label: "B.Tech", icon: BookOpen },
];

export const TOP_UNIVERSITIES = [
  { href: "/university/amity-university-online", label: "Amity University", icon: Landmark },
  { href: "/university/lovely-professional-university", label: "LPU Online", icon: Building2 },
  { href: "/university/manipal-university-jaipur", label: "Manipal University", icon: School },
  { href: "/university/chandigarh-university-online", label: "Chandigarh University", icon: Landmark },
  { href: "/university/srm-university", label: "SRM University", icon: Building2 },
  { href: "/university/dy-patil-university-online-mumbai", label: "DY Patil University", icon: School },
  { href: "/university/chitkara-university", label: "Chitkara University", icon: Landmark },
  { href: "/university/kurukshetra-university-online", label: "Kurukshetra University", icon: Building2 },
  { href: "/university/shoolini-university-online", label: "Shoolini University", icon: School },
  { href: "/university/sharda-university", label: "Sharda University", icon: School },
  { href: "/university/noida-international-university", label: "Noida International University", icon: Globe2 },
  { href: "/university/gla-online", label: "GLA University Online", icon: Landmark },
  { href: "/university/dr-a-p-j-abdul-kalam-university", label: "Dr. APJ Abdul Kalam University", icon: BadgeCheck },
  { href: "/university/sikkim-manipal-university", label: "Sikkim Manipal (SMU)", icon: School },
  { href: "/university/jaipur-national-university", label: "Jaipur National University", icon: Landmark },
  { href: "/university/jain-university", label: "Jain University", icon: Building2 },
  { href: "/university/birla-institute-of-technology", label: "Birla Institute of Technology", icon: Library },
  { href: "/university/aks-university", label: "AKS University", icon: School },
  { href: "/university/era-university", label: "Era University", icon: Landmark },
  { href: "/university/sanskriti-university", label: "Sanskriti University", icon: Building2 },
];

export const WHY_CAREERVIDYA = [
  { href: "/why-careervidya/careervidya-care", label: "Continuous Career Guidance", icon: Compass },
  { href: "/verify-counsellor", label: "Verify Counsellor", icon: ShieldCheck },
  { href: "/connect-with-alumni", label: "Connect with Alumni", icon: Users },
  { href: "/working-professionals", label: "Balance your job and learning", icon: Briefcase },
];

export const MORE_RESOURCES = [
  { href: "/coupons", label: "Coupons", icon: Ticket },
  { href: "/top-universities", label: "Compare Universities", icon: Scale },
  { href: "/explore", label: "Explore Courses", icon: Compass },
  { href: "/emi-calculator", label: "EMI & ROI Calculator", icon: Calculator },
  { href: "/fake-universities-list", label: "Fake Universities List", icon: FileText },
  { href: "/questions-answers", label: "Questions & Answers", icon: MessagesSquare },
];

export const CAREER_FINDER = { href: "/why-careervidya/career-finder", label: "Career Finder", badge: "NEW" };

export const IMPACT_STATS = [
  { icon: GraduationCap, num: "15K+", label: "Admissions" },
  { icon: Handshake, num: "150+", label: "Partners" },
  { icon: IndianRupee, num: "37 LPA+", label: "Highest Pkg" },
  { icon: Users, num: "12K+", label: "Alumni" },
];

export const RECOGNITION = { badge: "AWARD 2025", title: "Winner: IBA 2025", sub: "Empowering Careers Globally", trust: "Trusted by 12,000+ alumni" };

// Desktop mega menus: each column is a slice of a list.
export const MEGA_MENUS = [
  {
    key: "programs",
    label: "EXPLORE PROGRAMS",
    href: "/explore",
    layout: "mega-panel-inner--2col",
    columns: [
      { heading: "Popular Courses", items: POPULAR_COURSES.slice(0, 5) },
      { heading: "More Courses", items: POPULAR_COURSES.slice(5) },
    ],
    viewAll: { href: "/explore", label: "View All Courses →" },
  },
  {
    key: "universities",
    label: "TOP UNIVERSITIES",
    href: "/top-universities",
    columns: [
      { heading: "Top Ranked", items: TOP_UNIVERSITIES.slice(0, 7) },
      { heading: "Most Popular", items: TOP_UNIVERSITIES.slice(7, 14) },
      { heading: "More Universities", items: TOP_UNIVERSITIES.slice(14) },
    ],
    viewAll: { href: "/top-universities", label: "View All Universities →" },
  },
];

export const MOBILE_SECTIONS = [
  { key: "courses", label: "Explore Programs", icon: GraduationCap, items: POPULAR_COURSES, viewAll: { href: "/explore", label: "View All Courses" } },
  { key: "universities", label: "Top Universities", icon: Landmark, items: TOP_UNIVERSITIES.slice(0, 8), viewAll: { href: "/top-universities", label: "View All Universities" } },
  { key: "more", label: "Why Career Vidya?", icon: BadgeCheck, items: [...WHY_CAREERVIDYA, CAREER_FINDER] },
  { key: "resources", label: "Resources", icon: Award, items: MORE_RESOURCES },
];
