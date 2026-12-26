// Every public page's SEO text lives here: change a title or description in
// this one file and the page, its Google snippet and its share card follow.
//
// Rules: URLs are lowercase-with-hyphens; titles under ~60 characters
// ("| CareerVidya" is added automatically); descriptions 120–160 characters.
// `noindex: true` keeps a page out of Google (login, checkout-style pages).

export const SITE = {
  url: "https://careervidya.in",
  name: "CareerVidya",
  locale: "en_IN",
  ogImage: "/og-banner.png",
  ogImageSize: { width: 750, height: 750 },
  twitter: "@CareerVidya",
  defaultTitle: "CareerVidya: Find the Right Course, University & Career Path",
  defaultDescription:
    "Compare UGC-approved online MBA, BBA, BCA and more from India's top universities. Free expert counselling, fee details and admission support with CareerVidya.",
};

export const PAGE_SEO = {
  "/": {
    title: "CareerVidya: Online Degrees, Universities & Career Guidance",
    description:
      "Compare UGC-approved online MBA, BBA, BCA, MCA and more from India's top universities. Free expert counselling, fees, EMI options and admission support.",
    keywords: ["online degree", "online MBA", "online university India", "career counselling", "CareerVidya"],
  },
  "/about-us": {
    title: "About Us – Trusted Education Guidance",
    description:
      "Learn about CareerVidya's mission to make higher education simple: verified course data, expert mentors and honest university comparisons for every learner.",
  },
  "/contact-us": {
    title: "Contact Us",
    description:
      "Talk to CareerVidya for admission guidance, course details or support. Call, WhatsApp, email or send a message and our counsellors will respond quickly.",
  },
  "/course": {
    title: "Online Courses from Top Universities",
    description:
      "Browse online MBA, BBA, BCA, MCA, BA, MA, B.Com and more from UGC-approved universities. Compare fees, duration, eligibility and specialisations.",
    keywords: ["online courses", "online MBA", "online BBA", "online BCA", "online MCA"],
  },
  "/university": {
    title: "Top Online Universities in India",
    description:
      "Explore UGC-DEB approved online universities in India. Compare rankings, accreditations, fees and programmes, then get free admission guidance.",
    keywords: ["online universities India", "UGC approved online university", "NAAC A+ online"],
  },
  "/top-universities": {
    title: "Compare Top Online Universities",
    description:
      "Compare India's top online universities side by side: fees, NAAC grade, NIRF rank, approvals and placement support. Pick the right university with confidence.",
  },
  "/find-your-best-fit-university": {
    title: "Suggest Me a University — Find Your Best Fit",
    description:
      "Answer a few questions and get matched with online universities that fit your budget, career goals and schedule. Free, quick and personalised.",
  },
  "/emi-calculator": {
    title: "Course EMI & ROI Calculator — Fees, Monthly EMI, Payback",
    description: "Pick an online course and university to see its fees, your monthly EMI over the course duration, total interest and how soon the course pays for itself.",
  },
  "/compare": {
    title: "Compare Universities",
    description: "Side-by-side comparison of the universities you selected.",
    noindex: true,
  },
  "/explore": {
    title: "Explore Online Courses & Universities",
    description:
      "Explore every online course and university on CareerVidya in one place. Filter by level, budget and specialisation to find your ideal programme.",
  },
  "/search": {
    title: "Search Universities & Courses",
    description: "Search CareerVidya for online universities, courses and specialisations.",
  },
  "/counselling": {
    title: "Free Career Counselling",
    description:
      "Book free one-to-one career counselling with CareerVidya experts. Get honest advice on the right online degree, university and specialisation for you.",
  },
  "/blog": {
    title: "Blog – Online Education & Career Tips",
    description:
      "Read guides on online degrees, university comparisons, admissions, scholarships and career growth from the CareerVidya editorial team.",
  },
  "/career": {
    title: "Careers at CareerVidya – Join Our Team",
    description:
      "Explore open positions at CareerVidya in counselling, sales, marketing and technology. Grow your career while helping students make better choices.",
  },
  "/apply-now": {
    title: "Apply for a Job",
    description: "Apply for an open position at CareerVidya and join our team.",
  },
  "/our-team": {
    title: "Meet Our Expert Career Counsellors",
    description:
      "Meet the CareerVidya counsellors and mentors who have guided thousands of students to the right online degree and university.",
  },
  "/why-careervidya/career-finder": {
    title: "Career Finder – Discover Your Career Path",
    description:
      "Use CareerVidya's free Career Finder to discover courses and careers that match your interests, skills and goals in a few minutes.",
  },
  "/why-careervidya/careervidya-care": {
    title: "CareerVidya Care – Support Beyond Admission",
    description:
      "How CareerVidya supports students end-to-end: counselling, admission, documents, exams and career guidance even after you enrol.",
  },
  "/why-careervidya/placement-support": {
    title: "Placement Assistance & Career Support",
    description:
      "Resume building, interview preparation and job opportunities: see how CareerVidya's placement support helps online degree learners get hired.",
  },
  "/mba/working-professionals": {
    title: "Online MBA for Working Professionals",
    description:
      "UGC-approved online MBA programmes for working professionals. Study on weekends, keep your job, pay in easy EMIs and get placement support.",
  },
  "/working-professionals": {
    title: "Online Degrees for Working Professionals",
    description:
      "Balance your job and learning with UGC-approved online degrees from top universities. Flexible classes, EMI options and career support.",
  },
  "/connect-with-alumni": {
    title: "Connect with Alumni",
    description:
      "Talk to real alumni of top online universities. Ask about classes, exams, placements and value before you choose your programme.",
  },
  "/continuing-education-programs": {
    title: "Continuing Education Programmes",
    description:
      "Upskill with short-term certificates and continuing education programmes from leading universities, designed for working learners.",
  },
  "/coupons": {
    title: "Admission Coupons & Offers",
    description:
      "Unlock CareerVidya coupons and subsidies on online degree admissions. Register to claim your discount on top university programmes.",
  },
  "/new-year": {
    title: "New Year Admission Offer",
    description: "Limited-time New Year offers on online degree admissions with CareerVidya.",
  },
  "/fake-universities-list": {
    title: "UGC Fake Universities List",
    description:
      "Check the latest UGC list of fake universities in India, state by state, so you never enrol in an unrecognised institution.",
  },
  "/questions-answers": {
    title: "Student Questions & Answers",
    description:
      "Real questions from students about online degrees, universities, fees and careers, answered by CareerVidya counsellors.",
  },
  "/verify-counsellor": {
    title: "Verify a CareerVidya Counsellor",
    description:
      "Check that the counsellor contacting you really works for CareerVidya. Enter their details to verify and stay safe from fraud.",
  },
  "/privacy-policy": {
    title: "Privacy Policy",
    description:
      "Read CareerVidya's privacy policy to understand how we collect, use and protect your personal information.",
  },
  "/terms-and-conditions": {
    title: "Terms & Conditions",
    description:
      "Read the terms and conditions for using CareerVidya's website, counselling and admission services.",
  },
  "/coursecomponent": { title: "Courses & Careers", description: "Courses and career guidance from CareerVidya.", noindex: true },
  "/coming-soon": { title: "Coming Soon", description: "This page is coming soon.", noindex: true },
  "/login": { title: "Student Login", description: "Log in to your CareerVidya student account.", noindex: true },
  "/signup": {
    title: "Create Your Free Account",
    description: "Create your free CareerVidya account to explore courses, get counselling and track your applications.",
  },
  "/counsellor-login": { title: "Counsellor Login", description: "CareerVidya counsellor login.", noindex: true },
  "/counsellor-login/forgot-password": { title: "Forgot Password", description: "Reset your counsellor password.", noindex: true },
  "/counsellor-login/reset-password": { title: "Reset Password", description: "Choose a new counsellor password.", noindex: true },
  "/newsletter/confirm": { title: "Confirm Subscription", description: "Confirm your newsletter subscription.", noindex: true },
  "/newsletter/unsubscribed": { title: "Unsubscribed", description: "You have been unsubscribed.", noindex: true },
};

// Sections that must never appear in Google (also sent as X-Robots-Tag).
export const PRIVATE_PREFIXES = ["/admin", "/counsellor-dashboard", "/user", "/counsellor-login", "/login"];

// Static pages listed in sitemap.xml (everything indexable above).
export const SITEMAP_PATHS = Object.entries(PAGE_SEO)
  .filter(([, v]) => !v.noindex)
  .map(([p]) => p);
