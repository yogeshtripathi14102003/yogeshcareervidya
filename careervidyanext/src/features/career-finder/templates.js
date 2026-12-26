// Ready-made Career Finder tests the admin can load with one click and then edit.
// Each option gives points (0–3) to the result paths it points towards.

const q = (text, options, extra = {}) => ({
  text,
  multiple: false,
  hint: "",
  section: "",
  ...extra,
  options: options.map(([t, scores]) => ({ text: t, scores })),
});

export const AFTER_12TH = {
  title: "Career Analysis for 11th & 12th Class",
  description: "Are you a high school student? Looking for a bright future? Take our assessment and know which stream and course after 12th suits you.",
  audience: "11th & 12th students",
  theme: "blue",
  durationMin: 10,
  order: 1,
  isActive: true,
  resultIntro: "Based on your interests, strengths and the way you like to work, this is the path that fits you best after 12th.",
  results: [
    { key: "engineering", name: "Engineering & Technology", color: "#1d4ed8", summary: "You enjoy maths, logic and building or fixing things. Engineering and technology careers reward exactly that.", careers: ["Software Engineer", "Civil Engineer", "Mechanical Engineer", "Electronics Engineer", "Data Analyst"], courses: ["B.Tech", "B.Sc (PCM)", "Diploma in Engineering"], courseSlugs: ["btech-bachelors-of-technology", "bsc-bachelor-of-science", ""] },
    { key: "computers", name: "Computers & IT", color: "#0891b2", summary: "You like computers, apps and solving problems step by step. IT has many well-paid roles, and you can start without a B.Tech.", careers: ["Software Developer", "Web Developer", "Cyber Security Analyst", "Cloud Engineer", "UI Developer"], courses: ["BCA", "B.Sc (Computer Science)", "B.Tech (CSE)"], courseSlugs: ["online-bca-bachelor-of-computer-applications", "bsc-bachelor-of-science", "btech-bachelors-of-technology"] },
    { key: "medical", name: "Medical & Life Sciences", color: "#059669", summary: "You care about people's health and enjoy biology. Medicine, pharmacy and allied health fit you.", careers: ["Doctor", "Pharmacist", "Physiotherapist", "Lab Technologist", "Nutritionist"], courses: ["MBBS / BDS", "B.Pharma", "B.Sc (Biology / Nursing)"], courseSlugs: ["", "bpharma-bachelors-of-pharmacy", "bsc-bachelor-of-science"] },
    { key: "commerce", name: "Commerce & Finance", color: "#b45309", summary: "Numbers, money and how businesses earn interest you. Accounting, banking and finance are strong options.", careers: ["Chartered Accountant", "Banker", "Financial Analyst", "Tax Consultant", "Accountant"], courses: ["B.Com", "BBA (Finance)", "CA / CS foundation"], courseSlugs: ["online-bcom-bachelors-of-commerce", "bba-bachelor-of-business-administration", ""] },
    { key: "management", name: "Business & Management", color: "#c2410c", summary: "You like leading, planning and talking to people. Management, marketing and your own business suit you.", careers: ["Business Manager", "Marketing Manager", "HR Manager", "Entrepreneur", "Sales Manager"], courses: ["BBA", "BMS", "B.Com + MBA later"], courseSlugs: ["bba-bachelor-of-business-administration", "bms-bachelors-of-management-studies", "online-bcom-bachelors-of-commerce"] },
    { key: "humanities", name: "Arts, Humanities & Law", color: "#7c3aed", summary: "You read, write, argue well and care about society. Law, civil services, teaching and media are good fits.", careers: ["Lawyer", "Civil Servant (IAS/IPS)", "Teacher", "Psychologist", "Journalist"], courses: ["BA", "LLB (BA LLB)", "B.Ed later"], courseSlugs: ["online-ba-bachelors-of-arts", "llb-bachelors-of-laws", "bed-bachelors-of-education"] },
    { key: "design", name: "Design, Media & Creative", color: "#db2777", summary: "You think in pictures and ideas. Design, animation, content and media careers let you create every day.", careers: ["Graphic Designer", "UI/UX Designer", "Animator", "Content Creator", "Fashion Designer"], courses: ["B.Des", "BA (Mass Communication)", "BCA (Multimedia)"], courseSlugs: ["", "online-ba-bachelors-of-arts", "online-bca-bachelor-of-computer-applications"] },
  ],
  questions: [
    q("Which subject do you enjoy the most?", [
      ["Maths and Physics", { engineering: 3, computers: 2 }],
      ["Biology and Chemistry", { medical: 3 }],
      ["Accounts, Economics or Business Studies", { commerce: 3, management: 1 }],
      ["History, Political Science or Languages", { humanities: 3 }],
      ["Art, Drawing or Music", { design: 3 }],
    ], { section: "Interests" }),
    q("Your stream in 11th / 12th is…", [
      ["Science with Maths (PCM)", { engineering: 2, computers: 2 }],
      ["Science with Biology (PCB)", { medical: 3 }],
      ["Commerce", { commerce: 2, management: 2 }],
      ["Arts / Humanities", { humanities: 2, design: 1 }],
      ["Not decided yet", {}],
    ], { section: "Background" }),
    q("In your free time you would rather…", [
      ["Build or repair something, or solve puzzles", { engineering: 3 }],
      ["Code, game or try new apps", { computers: 3 }],
      ["Help someone who is unwell or read about the human body", { medical: 3 }],
      ["Plan a small business or track money", { commerce: 2, management: 2 }],
      ["Read, write, debate or watch the news", { humanities: 3 }],
      ["Draw, edit videos, take photos", { design: 3 }],
    ], { section: "Interests" }),
    q("Which work would make you proud?", [
      ["Designing a bridge, machine or robot", { engineering: 3 }],
      ["Making an app used by lakhs of people", { computers: 3 }],
      ["Saving a patient's life", { medical: 3 }],
      ["Growing a company's profit", { commerce: 2, management: 2 }],
      ["Winning a case or changing a law", { humanities: 3 }],
      ["Creating a brand or a film people love", { design: 3 }],
    ], { section: "Goals" }),
    q("How do you feel about maths?", [
      ["I love it and score well", { engineering: 3, computers: 2, commerce: 1 }],
      ["It is fine when it is practical, like money or data", { commerce: 2, management: 1, computers: 1 }],
      ["I manage, but it is not my favourite", { medical: 1, humanities: 1, design: 1 }],
      ["I avoid it", { humanities: 2, design: 2 }],
    ], { section: "Strengths" }),
    q("In a group project you usually…", [
      ["Lead the team and divide the work", { management: 3 }],
      ["Do the calculations and the technical part", { engineering: 2, computers: 2 }],
      ["Write and present the ideas", { humanities: 2, management: 1 }],
      ["Make the slides and visuals look great", { design: 3 }],
      ["Check the facts and details carefully", { medical: 2, commerce: 2 }],
    ], { section: "Personality" }),
    q("Which of these can you do for hours without getting bored? (pick all that apply)", [
      ["Solving maths or logic problems", { engineering: 2, computers: 1 }],
      ["Working on a computer", { computers: 2 }],
      ["Learning how the body works", { medical: 2 }],
      ["Following the stock market or business news", { commerce: 2, management: 1 }],
      ["Reading books or writing", { humanities: 2 }],
      ["Sketching or designing", { design: 2 }],
    ], { section: "Interests", multiple: true }),
    q("What matters most to you in a job?", [
      ["High salary and growth", { computers: 2, commerce: 2, management: 1 }],
      ["Respect and serving people", { medical: 2, humanities: 2 }],
      ["Creative freedom", { design: 3 }],
      ["Being my own boss", { management: 3 }],
      ["Solving real technical problems", { engineering: 3 }],
    ], { section: "Values" }),
    q("How do you handle studying for a long time?", [
      ["I can study 5+ years for a big goal", { medical: 3, humanities: 1 }],
      ["I prefer 3–4 years and then a job", { computers: 1, commerce: 1, management: 1, engineering: 1 }],
      ["I want to start earning or building things early", { management: 2, design: 1, computers: 1 }],
    ], { section: "Personality" }),
    q("Which work place do you see yourself in?", [
      ["A lab, factory or site", { engineering: 3, medical: 1 }],
      ["A tech office or working from home", { computers: 3 }],
      ["A hospital or clinic", { medical: 3 }],
      ["A bank, firm or corporate office", { commerce: 3, management: 1 }],
      ["A court, school, NGO or government office", { humanities: 3 }],
      ["A studio or agency", { design: 3 }],
    ], { section: "Goals" }),
    q("Your friends would say you are…", [
      ["Logical and curious", { engineering: 2, computers: 2 }],
      ["Caring and patient", { medical: 3 }],
      ["Smart with money", { commerce: 3 }],
      ["Confident and a natural leader", { management: 3 }],
      ["A great speaker or writer", { humanities: 3 }],
      ["Creative and full of ideas", { design: 3 }],
    ], { section: "Personality" }),
    q("When you face a problem you…", [
      ["Break it into steps and solve it logically", { engineering: 2, computers: 2 }],
      ["Stay calm and think about the people affected", { medical: 2, humanities: 1 }],
      ["Weigh the cost and benefit", { commerce: 2, management: 1 }],
      ["Talk it through and convince others", { management: 2, humanities: 2 }],
      ["Try a new, out-of-the-box idea", { design: 3 }],
    ], { section: "EQ" }),
  ],
};

export const GRADUATES = {
  title: "Career Analysis for Graduates",
  description: "A graduate looking for career clarity? Click on 'Start Now' and find your perfect path: a job, a master's degree or a switch.",
  audience: "Graduates",
  theme: "orange",
  durationMin: 8,
  order: 2,
  isActive: true,
  resultIntro: "From your answers, this is the next step that suits you best after graduation.",
  results: [
    { key: "mba", name: "MBA / Management", color: "#c2410c", summary: "You want to lead teams and grow fast in business roles. An MBA opens management jobs in any industry.", careers: ["Business Analyst", "Marketing Manager", "HR Manager", "Operations Manager"], courses: ["MBA", "PGDM", "1-year MBA"], courseSlugs: ["online-mba-1", "pgdm", "1-year-online-mba"] },
    { key: "tech", name: "Tech & Computer Applications", color: "#0891b2", summary: "You like technology and want a strong tech job. MCA or an M.Tech builds that path.", careers: ["Software Developer", "Data Analyst", "Cloud Engineer", "QA Engineer"], courses: ["MCA", "M.Tech", "M.Sc (IT)"], courseSlugs: ["online-mca", "mtech-master-of-technology", "msc-masters-of-science"] },
    { key: "finance", name: "Commerce & Finance", color: "#b45309", summary: "Numbers and money are your strength. M.Com and finance roles suit you.", careers: ["Accountant", "Financial Analyst", "Banker", "Tax Consultant"], courses: ["M.Com", "MBA (Finance)"], courseSlugs: ["mcom-master-of-commerce", "online-mba-1"] },
    { key: "academic", name: "Teaching, Research & Public Service", color: "#7c3aed", summary: "You enjoy deep study and sharing knowledge. Teaching, research and government exams fit you.", careers: ["Teacher / Lecturer", "Researcher", "Civil Servant", "Counsellor"], courses: ["MA", "M.Sc", "B.Ed / M.Ed"], courseSlugs: ["online-ma-masters-of-arts", "msc-masters-of-science", "bed-bachelors-of-education"] },
  ],
  questions: [
    q("What do you want most in the next 2 years?", [
      ["A management role with a good package", { mba: 3 }],
      ["A strong tech job", { tech: 3 }],
      ["A stable job in finance or banking", { finance: 3 }],
      ["A teaching, research or government career", { academic: 3 }],
    ]),
    q("Your graduation is in…", [
      ["BBA / BMS or any stream with business interest", { mba: 2, finance: 1 }],
      ["BCA / B.Sc / B.Tech", { tech: 3 }],
      ["B.Com", { finance: 3, mba: 1 }],
      ["BA / B.Sc (pure sciences)", { academic: 3 }],
    ]),
    q("Which task do you enjoy more?", [
      ["Leading a team and making decisions", { mba: 3 }],
      ["Building or fixing software", { tech: 3 }],
      ["Analysing accounts and numbers", { finance: 3 }],
      ["Studying a topic deeply and explaining it", { academic: 3 }],
    ]),
    q("Are you working right now?", [
      ["Yes, and I want to grow into a manager", { mba: 3 }],
      ["Yes, in IT or a technical role", { tech: 2 }],
      ["Yes, in accounts / finance", { finance: 2 }],
      ["No, I want to study further first", { academic: 2, tech: 1 }],
    ]),
    q("Which skills describe you? (pick all that apply)", [
      ["Communication and people skills", { mba: 2, academic: 1 }],
      ["Coding or technical skills", { tech: 2 }],
      ["Good with Excel and numbers", { finance: 2, mba: 1 }],
      ["Patience and love of learning", { academic: 2 }],
    ], { multiple: true }),
    q("Where do you want to work?", [
      ["Corporate offices, any industry", { mba: 2, finance: 1 }],
      ["Tech companies or startups", { tech: 3 }],
      ["Banks and finance firms", { finance: 3 }],
      ["Schools, colleges or government", { academic: 3 }],
    ]),
    q("How do you feel about exams like CAT, NET or bank exams?", [
      ["Happy to prepare for CAT / MBA entrance", { mba: 2 }],
      ["I would rather build skills and projects", { tech: 2 }],
      ["Bank / finance exams suit me", { finance: 2 }],
      ["NET / UPSC / teaching exams suit me", { academic: 3 }],
    ]),
    q("Which reward excites you most?", [
      ["A big title and team", { mba: 3 }],
      ["Building a product people use", { tech: 3 }],
      ["Steady growth and security", { finance: 2, academic: 1 }],
      ["Respect and impact on society", { academic: 3 }],
    ]),
  ],
};

export const TEMPLATES = [
  { key: "after-12th", label: "After 12th: which stream & course", data: AFTER_12TH },
  { key: "graduates", label: "Graduates: what next", data: GRADUATES },
];
