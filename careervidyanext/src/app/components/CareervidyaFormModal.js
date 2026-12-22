"use client";

import { useState, useEffect, useRef } from "react";

import {

  X,

  Send,

  PhoneCall,

  ArrowLeft,

  ExternalLink,

  BriefcaseBusiness,

  ChevronRight,

} from "lucide-react";

import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

const BOTTOM_OFFSET = 90;

const AUTO_OPEN_MS = 0; // 0 = only show the welcome bubble. Set e.g. 6000 to open the chat by itself.

const SITE_URL = "https://careervidya.in/";

const ABOUT_URL = "https://careervidya.in/about-us";

const APPLY_URL = "https://careervidya.in/counselling";

const TEAM_URL = "https://careervidya.in/our-team";

const JOB_URL = "https://jobportal.careervidya.in/";

const SUPPORT_PHONE = "9289716667";

const BRAND = "#1E40AF"; // single accent colour (change here to match your site)

const BRAND_SOFT = "#EFF4FF";

const STATES = [

  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",

  "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",

  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",

  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",

  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",

  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",

  "West Bengal", "Delhi", "Jammu & Kashmir", "Ladakh",

  "Chandigarh", "Puducherry",

];

const EXPERIENCE_VALUES = [

  "Fresher",

  "Less than 1 year",

  "1-3 years",

  "3-5 years",

  "5+ years",

];

/* ---------------- MENUS (pill buttons) ---------------- */

// 1. Main menu. Every option opens a compulsory form.

/* ---------------- MENUS (pill buttons) ---------------- */

// 1. Main menu.
const MAIN_MENU = [
  { key: "admission", title: "🎓  Looking For   Admission " },
  { key: "counselling", title: "💡 Looking For Career Guidance" },
  { key: "job", title: "💼 Looking For Job" },
  { key: "existing", title: "🎧 Student Helpdesk" },
];

// 2. Shown only AFTER the admission form is submitted
const ADMISSION_INFO_MENU = [
  { key: "about", title: "ℹ️ About Career Vidya" },
  { key: "process", title: "📋 Admission Process" },
  { key: "back", title: "↩️ Main Menu" },
];

// 3. Inside "Admission Process"
const ADMISSION_MENU = [
  { key: "eligibility", title: "✔️ Eligibility Criteria" },
  { key: "how", title: "📍 How to Apply" },
  { key: "apply", title: "🚀 Apply Now" },
  { key: "back", title: "↩️ Main Menu" },
];

// Existing Student Support types
const SUPPORT_MENU = [
  {
    key: "University Examination Queries",
    title: "Exams & Results",
    number: "01",
    description: "Datesheets, hall tickets, and exam result queries.",
  },
  {
    key: "Document Cell",
    title: "Certificates & Docs",
    number: "02",
    description: "Degree, migration certificates, and marksheets.",
  },
  {
    key: "Scholarship",
    title: "Scholarships",
    number: "03",
    description: "Eligibility check, status, and assistance.",
  },
  {
    key: "Fee & Payment Related",
    title: "Fees & Payment",
    number: "04",
    description: "Receipts, installment details, and payment help.",
  },
  {
    key: "Other Query",
    title: "Other Assistance",
    number: "05",
    description: "General support for registered students.",
  },
];

const SUPPORT_ANSWER_MENU = [
  { key: "supportBack", title: "⬅️ Back" },
  { key: "mainMenu", title: "🏠 Main Menu" },
];

/* ---------------- TEXT ANSWERS ---------------- */

const SUPPORT_ANSWERS = {
  "University Examination Queries": {
    message:
      "Need help with exams or results? Reach out to our exam support desk directly via Call or WhatsApp, and we'll resolve it for you!",
    phone: "+91-9289716667",
    whatsapp: "https://wa.me/919289716667",
  },
  "Document Cell": {
    message:
      "Looking for transcripts, degree certificates, or marksheets? Contact our Document Cell team directly for fast assistance.",
    phone: "+91-9289716667",
    whatsapp: "https://wa.me/919289716667",
  },
  Scholarship: {
    message:
      "Have questions regarding scholarship schemes or status? Our support team is here to guide you step-by-step.",
    phone: "+91-9289716667",
    whatsapp: "https://wa.me/919289716667",
  },
  "Fee & Payment Related": {
    message:
      "For fee structure, payment receipts, or refund queries, please get in touch with our accounts helpline. Keep your enrollment details handy!",
    phone: "+91-9289716667",
    whatsapp: "https://wa.me/919289716667",
  },
  "Other Query": {
    message:
      "Have any other questions? Connect with our support desk, and we will route your inquiry to the right department.",
    phone: "+91-9289716667",
    whatsapp: "https://wa.me/919289716667",
  },
};

const PHONE_LINK = {
  label: `Call Us: +91 ${SUPPORT_PHONE}`,
  url: `tel:+91${SUPPORT_PHONE}`,
  phone: true,
};

/* ---------------- MESSAGES & LABELS ---------------- */

const L = {
  greeting1: "Hey ! Welcome to Career Vidya. 👋",
  greeting2: "How can I help you today?",
  anythingElse: "Need help with anything else?",
  backMenu: "Sure thing! Here is the main menu:",

  admIntro:
    "Before proceeding to the next step, please share your contact details. Our team will reach out to you.",
  thanks: (n) => `Thanks ${n}! Which course are you interested in?`,
  admDone:
    "Thanks! 🎉 Your admission inquiry has been received. Our expert counsellor will reach out to you shortly.",
  admNext: "What would you like to explore next?",

  about:
    "Career Vidya is your trusted educational guide—helping you pick the right courses, top universities, and clear pathways for career growth.",
  admissionAsk: "What would you like to know about our admission process?",
  eligibility:
    "Eligibility depends on the specific course you select. You can explore full criteria details directly on our website's Program section.",
  howToApply:
    "Applying is quick and easy:\n1. Choose your preferred course.\n2. Book a free counselling session.\n3. Our expert guides you through application and enrollment!",
  applyText:
    "Ready to take the next step? You can apply right away by booking a quick guidance call with our team.",

  counIntro:
    "Great! Share your contact details and an expert counsellor will call you at your preferred time.",
  jobIntro:
    "Looking for job opportunities? Please share your contact details to get started, and you'll be able to access our Job Portal to explore opportunities that match your career goals.",
  supportAsk: "How can we assist you today?",
  supportIntro:
    "Please drop your query and contact details below—our student care team will get back to you.",

  counDone: "Got it! ✅ Callback requested. Talk to you soon!",
  jobDone:
    "Details received! 🚀 Our placement team will contact you with relevant opportunities.",
  existDone:
    "Query submitted! ✅ Our support team is looking into it and will reply soon.",
  err: "Oops! Something went wrong on our side. Please try again.",
  errDefault: "Unable to submit your details right now. Please try again.",

  fullName: "Full Name",
  email: "Email Address",
  emailOpt: "Email Address (Optional)",
  mobile: "10-Digit Phone Number",
  mobileTitle: "Please enter a valid 10-digit mobile number",
  course: "Course Category",
  specialization: "Specialization",
  state: "Select State",
  city: "City",
  cityOpt: "City (Optional)",
  interestedCourse: "Course of Interest (Optional)",
  queryOpt: "Type your query here (Optional)",
  query: "Your Query / Issue Details",
  jobRole: "Desired Job Role (e.g. Sales, Marketing, IT)",
  experience: "Work Experience",
  selectCourse: "Select Course",
  selectSpec: "Select Specialization",
  noSpec: "Please select a course first",
  selectState: "Choose State",
  selectExp: "Select Experience Level",

  notSpecified: "Not specified",
  callbackReq: "Callback Requested",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const timeNow = () =>

  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/* ---------- Girl avatar (inline SVG, no image file needed) ---------- */

function Avatar({ size = 34, wave = false }) {

  const skin = "#F8D5B8";

  return (

    <svg

      width={size}

      height={size}

      viewBox="0 0 100 100"

      role="img"

      aria-label="Career Vidya assistant"

      style={{ flexShrink: 0, borderRadius: "50%", display: "block" }}

    >

      <defs>

        <clipPath id="cvClip">

          <circle cx="50" cy="50" r="50" />

        </clipPath>

      </defs>

      <g clipPath="url(#cvClip)">

        <rect width="100" height="100" fill="#F9A94B" />

        <path d="M22 52c0-22 12-34 28-34s28 12 28 34v26H22z" fill="#2B1B17" />

        <path d="M14 100c2-20 16-30 36-30s34 10 36 30z" fill="#1E40AF" />

        <path d="M42 70l8 10 8-10z" fill="#F3C9A8" />

        <rect x="43" y="58" width="14" height="16" rx="6" fill="#F3C9A8" />

        <ellipse cx="50" cy="45" rx="19" ry="21" fill={skin} />

        <path d="M30 44c0-14 9-22 21-22 11 0 19 7 19 20-8-2-15-8-18-14-3 7-12 13-22 16z" fill="#2B1B17" />

        <ellipse cx="42" cy="47" rx="2.2" ry="2.8" fill="#2B1B17" />

        <ellipse cx="58" cy="47" rx="2.2" ry="2.8" fill="#2B1B17" />

        <circle cx="42.7" cy="46" r=".7" fill="#fff" />

        <circle cx="58.7" cy="46" r=".7" fill="#fff" />

        <circle cx="38" cy="54" r="3.2" fill="#F9A8A8" opacity=".5" />

        <circle cx="62" cy="54" r="3.2" fill="#F9A8A8" opacity=".5" />

        <path d="M44 56c3 3.5 9 3.5 12 0" stroke="#C0392B" strokeWidth="2" fill="none" strokeLinecap="round" />

        <circle cx="50" cy="36" r="1.4" fill="#DC2626" />

        {/* headset */}

        <path d="M29 48c-2-20 8-30 21-30s23 10 21 30" stroke="var(--cv-primary)" strokeWidth="3.2" fill="none" strokeLinecap="round" />

        <rect x="25" y="46" width="7" height="13" rx="3.5" fill="var(--cv-primary)" />

        <rect x="68" y="46" width="7" height="13" rx="3.5" fill="var(--cv-primary)" />

        <path d="M71 59c0 8-8 10-15 10" stroke="var(--cv-primary)" strokeWidth="2.4" fill="none" strokeLinecap="round" />

        <circle cx="55" cy="69" r="3" fill="var(--cv-primary)" />

        {/* waving hand (launcher only) */}

        {wave && (

          <g

            style={{

              transformOrigin: "84px 80px",

              animation: "cvWave 1.6s ease-in-out infinite",

            }}

            fill={skin}

            stroke="#E3AE88"

            strokeWidth=".8"

          >

            <rect x="77.5" y="53" width="3.4" height="11" rx="1.7" />

            <rect x="82.3" y="51" width="3.4" height="12" rx="1.7" />

            <rect x="87" y="53" width="3.4" height="11" rx="1.7" />

            <ellipse cx="84" cy="67" rx="6.8" ry="7.5" />

          </g>

        )}

      </g>

    </svg>

  );

}

// Used inside the chat (header, message icons)

function BotIcon({ size = 30 }) {

  return <Avatar size={size} />;

}

/* ---------- Fields (defined OUTSIDE the main component so inputs keep focus) ---------- */

function Field({ label, children }) {

  return (

    <label style={fieldLabel}>

      <span style={fieldCaption}>{label}</span>

      {children}

    </label>

  );

}

function TextInput({ label, name, value, onChange, type = "text", required = true, ...rest }) {

  return (

    <Field label={label}>

      <input

        name={name}

        type={type}

        value={value}

        onChange={onChange}

        required={required}

        style={inputStyle}

        {...rest}

      />

    </Field>

  );

}

const mobileProps = {

  type: "tel",

  inputMode: "numeric",

  autoComplete: "tel",

  pattern: "[6-9][0-9]{9}",

  title: L.mobileTitle,

  minLength: 10,

  maxLength: 10,

};

function Progress({ current, total, label }) {

  return (

    <div>

      <div style={progressText}>

        Step {current} of {total} · {label}

      </div>

      <div style={progressTrack}>

        <div style={{ ...progressFill, width: `${(current / total) * 100}%` }} />

      </div>

    </div>

  );

}

function Chips({ items, onPick }) {
  return (
    <div style={chipRow} role="group" aria-label="Options">
      {items.map((item, index) => (
        <div
          key={item.key}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: item.description ? 4 : 0,
            animation: `cvPop .3s ${index * 0.05}s ease backwards`,
          }}
        >
          <button
            type="button"
            className="cv-chip"
            onClick={() => onPick(item)}
            style={chipStyle}
          >
            {item.number ? `${item.number} ` : ""}
            {item.title}
          </button>
          {item.description && (
            <span
              style={{
                display: "block",
                maxWidth: 360,
                paddingLeft: 10,
                color: "#64748B",
                fontSize: 12,
                lineHeight: 1.4,
              }}
            >
              {item.description}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function TypingDots() {

  return (

    <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 12 }}>

      <BotIcon size={30} />

      <div style={{ ...botBubble, display: "flex", alignItems: "center", gap: 5, padding: "14px 14px" }}>

        {[0, 1, 2].map((dot) => (

          <span

            key={dot}

            style={{

              width: 7,

              height: 7,

              borderRadius: "50%",

              background: "#94A3B8",

              animation: `cvDot 1.2s ${dot * 0.16}s infinite`,

            }}

          />

        ))}

      </div>

    </div>

  );

}

const emptyData = {

  name: "",

  email: "",

  mobile: "",

  course: "",

  branch: "",

  state: "",

  city: "",

  message: "",

  role: "",

  experience: "",

};

export default function CareervidyaChatBot() {

  const [open, setOpen] = useState(false);

  const [messages, setMessages] = useState([]);

  const [courses, setCourses] = useState([]);

  const [specializations, setSpecializations] = useState([]);

  const [step, setStep] = useState("init");

  const [flow, setFlow] = useState("");

  const [supportType, setSupportType] = useState("");

  const [botTyping, setBotTyping] = useState(false);

  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");

  const [data, setData] = useState(emptyData);

  const [showTeaser, setShowTeaser] = useState(false);
  const [hasSubmittedForm, setHasSubmittedForm] = useState(false);

  const bodyRef = useRef(null);

  const started = useRef(false);

  const busyRef = useRef(false);

  const mountedRef = useRef(false);

  useEffect(() => {

    mountedRef.current = true;

    try {
      setHasSubmittedForm(localStorage.getItem("cvChatbotFormSubmitted") === "1");
    } catch (e) {}

    const fetchCourses = async () => {

      try {

        const res = await api.get(ENDPOINTS.course.root);

        const result = Array.isArray(res.data)

          ? res.data

          : res.data?.data || res.data?.courses || [];

        if (mountedRef.current) setCourses(result);

      } catch (err) {

        console.error("Course fetch error:", err);

      }

    };

    fetchCourses();

    return () => {

      mountedRef.current = false;

    };

  }, []);

  useEffect(() => {

    if (bodyRef.current) {

      bodyRef.current.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });

    }

  }, [messages, step, botTyping, open]);

  const addMsg = (from, text, link) => {

    setMessages((previous) => [...previous, { from, text, link, time: timeNow() }]);

  };

  // Each item is a string, or { text, link: { label, url, phone? } }

  const botSay = async (items) => {

    for (const item of items) {

      const { text, link } = typeof item === "string" ? { text: item } : item;

      setBotTyping(true);

      await sleep(Math.min(500 + text.length * 12, 1200));

      if (!mountedRef.current) return;

      setBotTyping(false);

      addMsg("bot", text, link);

      await sleep(200);

    }

  };

  const startChat = async () => {

    if (busyRef.current) return;

    busyRef.current = true;

    setStep("busy");

    try {

      await botSay([L.greeting1, L.greeting2]);

      setStep("menu");

    } finally {

      busyRef.current = false;

    }

  };

  const openChat = () => {

    setOpen(true);

    setShowTeaser(false);

    if (!started.current) {

      started.current = true;

      startChat();

    }

  };

  // Welcome bubble pops up next to the avatar after 0.8s.

  // The chat itself opens by itself only if AUTO_OPEN_MS is set (once per session).

  useEffect(() => {

    const t1 = setTimeout(() => setShowTeaser(true), 800);

    let t2;

    if (AUTO_OPEN_MS > 0) {

      let alreadyOpened = false;

      try {

        alreadyOpened = !!sessionStorage.getItem("cvAutoOpened");

      } catch (e) {}

      if (!alreadyOpened) {

        t2 = setTimeout(() => {

          try {

            sessionStorage.setItem("cvAutoOpened", "1");

          } catch (e) {}

          if (!started.current) openChat();

        }, AUTO_OPEN_MS);

      }

    }

    return () => {

      clearTimeout(t1);

      clearTimeout(t2);

    };

     

  }, []);

  // One helper for every button tap: show the choice, let the bot reply, then show the next step

  const choose = async ({ title, replies, next, before }) => {

    if (busyRef.current || sending) return;

    busyRef.current = true;

    addMsg("user", title);

    before?.();

    setError("");

    setStep("busy");

    try {

      await botSay(replies);

      setStep(next);

    } finally {

      busyRef.current = false;

    }

  };

  /* ----- Main menu ----- */

  const handleMain = (item) => {
    // Once a lead form has been submitted successfully, don't show another form
    // when the visitor returns to the main menu during this browser session.
    if (hasSubmittedForm) {
      if (item.key === "admission") {
        return choose({
          title: item.title,
          replies: [L.admDone, L.admNext],
          next: "admissionInfo",
          before: () => setFlow("admission"),
        });
      }

      if (item.key === "counselling") {
        return choose({
          title: item.title,
          replies: [L.counDone, L.anythingElse],
          next: "menu",
          before: () => setFlow(""),
        });
      }

      if (item.key === "job") {
        return choose({
          title: item.title,
          replies: [
            L.jobDone,
            { text: "You can now browse open jobs on our Job Portal.", link: { label: "Open Job Portal", url: JOB_URL } },
            L.anythingElse,
          ],
          next: "menu",
          before: () => setFlow(""),
        });
      }
    }

    if (item.key === "admission") {
      return choose({ title: item.title, replies: [L.admIntro], next: "admission1", before: () => setFlow("admission") });
    }

    if (item.key === "counselling") {
      return choose({ title: item.title, replies: [L.counIntro], next: "counselling", before: () => setFlow("counselling") });
    }

    if (item.key === "job") {
      return choose({ title: item.title, replies: [L.jobIntro], next: "job", before: () => setFlow("job") });
    }

    return choose({ title: item.title, replies: [L.supportAsk], next: "supportMenu", before: () => setFlow("existing") });
  };

  /* ----- After admission form: About Career Vidya / Admission Process ----- */

  const handleAdmissionInfo = (item) => {

    if (item.key === "about") {

      return choose({

        title: item.title,

        replies: [{ text: L.about, link: { label: "About Career Vidya", url: ABOUT_URL } }],

        next: "admissionInfo",

      });

    }

    if (item.key === "process") {

      return choose({ title: item.title, replies: [L.admissionAsk], next: "admissionMenu" });

    }

    return choose({ title: item.title, replies: [L.backMenu], next: "menu", before: () => setFlow("") });

  };

  /* ----- Admission Process sub-menu ----- */

  const handleAdmissionMenu = (item) => {

    if (item.key === "eligibility") {

      return choose({

        title: item.title,

        replies: [

          { text: L.eligibility, link: { label: "Visit Career Vidya", url: SITE_URL } },

          { text: `📞 You can also speak with our Admission Counselor at: +91 ${SUPPORT_PHONE}`, link: PHONE_LINK },

        ],

        next: "admissionMenu",

      });

    }

    if (item.key === "how") {

      return choose({ title: item.title, replies: [L.howToApply], next: "admissionMenu" });

    }

    if (item.key === "apply") {

      return choose({

        title: item.title,

        replies: [{ text: L.applyText, link: { label: "Apply Now", url: APPLY_URL } }],

        next: "admissionMenu",

      });

    }

    return choose({ title: item.title, replies: [L.backMenu], next: "menu", before: () => setFlow("") });

  };

  // Existing Student Support: show a direct answer, not a form.
  const handleSupportType = (item) => {
    const answer = SUPPORT_ANSWERS[item.key];
    if (!answer) return;

    return choose({
      title: item.title,
      replies: [
        {
          text: `${answer.message} Contact: ${answer.phone}`,
          link: {
            label: `Call / WhatsApp ${answer.phone}`,
            url: answer.whatsapp,
          },
        },
      ],
      next: "supportAnswer",
      before: () => setSupportType(item.key),
    });
  };

  const handleSupportAnswerNavigation = (item) => {
    if (item.key === "supportBack") {
      return choose({
        title: item.title,
        replies: [L.supportAsk],
        next: "supportMenu",
      });
    }

    return choose({
      title: item.title,
      replies: [L.backMenu],
      next: "menu",
      before: () => {
        setFlow("");
        setSupportType("");
      },
    });
  };

  const onChange = (event) => {

    const { name, value } = event.target;

    if (name === "mobile") {

      setData((p) => ({ ...p, mobile: value.replace(/\D/g, "").slice(0, 10) }));

      return;

    }

    if (name === "course" && flow === "admission") {

      const selected = courses.find((c) => c.name === value);

      setSpecializations(

        Array.isArray(selected?.specializations) ? selected.specializations : []

      );

      setData((p) => ({ ...p, course: value, branch: "" }));

      return;

    }

    setData((p) => ({ ...p, [name]: value }));

  };

  const handleNext = async (event) => {

    event.preventDefault();

    if (busyRef.current) return;

    addMsg("user", `${data.name}\n${data.email}\n${data.mobile}`);

    busyRef.current = true;

    setStep("busy");

    try {

      await botSay([L.thanks(data.name.trim().split(" ")[0])]);

      setStep("admission2");

    } finally {

      busyRef.current = false;

    }

  };

  const submitLead = async ({ payload, successMessages, returnStep, nextStep = "menu", followUp = L.anythingElse }) => {

    if (busyRef.current || sending) return;

    busyRef.current = true;

    setSending(true);

    setError("");

    setStep("busy");

    try {

      await api.post(ENDPOINTS.content.getInTouch, payload);

      setData(emptyData);

      setSpecializations([]);

      await botSay([...successMessages, followUp]);

      if (nextStep === "menu") setFlow("");

      setStep(nextStep);

    } catch (err) {

      console.error("Chatbot lead submission failed:", err);

      setError(err?.response?.data?.message || L.errDefault);

      await botSay([L.err]);

      setStep(returnStep);

    } finally {

      busyRef.current = false;

      setSending(false);

    }

  };

  const handleAdmissionSubmit = (event) => {

    event.preventDefault();

    addMsg(

      "user",

      `${data.course}${data.branch ? ` - ${data.branch}` : ""}\n${data.city}, ${data.state}`

    );

    return submitLead({

      payload: {

        name: data.name,

        email: data.email,

        mobile: data.mobile,

        course: data.course,

        branch: data.branch || "NA",

        state: data.state,

        city: data.city,

        message: `Chatbot Admission Enquiry | State: ${data.state}`,

      },

      successMessages: [L.admDone],

      returnStep: "admission2",

      nextStep: "admissionInfo", // the sub-menu appears only after the form is submitted

      followUp: L.admNext,

    });

  };

  const handleCounsellingSubmit = (event) => {

    event.preventDefault();

    addMsg(

      "user",

      `${data.name} | ${data.mobile}\n${data.course || L.notSpecified}\n${data.message || L.callbackReq}`

    );

    return submitLead({

      payload: {

        name: data.name,

        email: data.email || "Not provided",

        mobile: data.mobile,

        course: data.course || "Counselling",

        branch: "NA",

        city: data.city || "NA",

        message: `Chatbot Counselling Enquiry: ${data.message || "Callback requested"}`,

      },

      successMessages: [

        L.counDone,

        { text: "You can also meet our counsellors here.", link: { label: "Meet our counsellors", url: TEAM_URL } },

      ],

      returnStep: "counselling",

    });

  };

  const handleJobSubmit = (event) => {

    event.preventDefault();

    addMsg(

      "user",

      `${data.name} | ${data.mobile}\n${data.role}\n${data.experience}${data.city ? `, ${data.city}` : ""}`

    );

    return submitLead({

      payload: {

        name: data.name,

        email: data.email || "Not provided",

        mobile: data.mobile,

        course: "Job Enquiry",

        branch: data.role || "NA",

        city: data.city || "NA",

        message: `Chatbot Job Enquiry | Role: ${data.role} | Experience: ${data.experience}`,

      },

      successMessages: [

        L.jobDone,

        { text: "You can now browse open jobs on our Job Portal.", link: { label: "Open Job Portal", url: JOB_URL } },

      ],

      returnStep: "job",

    });

  };

  const handleExistingSubmit = (event) => {

    event.preventDefault();

    addMsg("user", `${data.name} | ${data.mobile}\n${data.message}`);

    return submitLead({

      payload: {

        name: data.name,

        email: data.email || "Not provided",

        mobile: data.mobile,

        course: "Existing Student Support",

        branch: supportType || "NA",

        city: data.city || "NA",

        message: `Chatbot Existing Student Support | Type: ${supportType || "NA"} | ${data.message}`,

      },

      successMessages: [L.existDone],

      returnStep: "existing",

    });

  };

  const goBack = () => {

    if (sending) return;

    setError("");

    if (step === "admission2") {

      setStep("admission1");

      return;

    }

    if (step === "existing") {

      setStep("supportMenu");

      return;

    }

    setFlow("");

    setStep("menu");

  };

  const renderForm = ({ progress, fields, submitLabel, icon, onSubmit }) => (

    <form key={step} onSubmit={onSubmit} style={formBox}>

      {progress}

      {fields}

      {error && (

        <div role="alert" style={errorStyle}>

          {error}

        </div>

      )}

      <button

        type="submit"

        disabled={sending}

        className="cv-btn"

        style={{ ...primaryBtn, opacity: sending ? 0.65 : 1 }}

      >

        {sending ? "Submitting..." : submitLabel}

        {!sending && (icon || <Send size={17} />)}

      </button>

      <button type="button" onClick={goBack} disabled={sending} style={backBtn}>

        <ArrowLeft size={15} /> Back

      </button>

    </form>

  );

  const showForms = !botTyping;

  return (

    <>

      <style>{`

        @keyframes cvPop {

          from { opacity: 0; transform: translateY(6px); }

          to { opacity: 1; transform: translateY(0); }

        }

        @keyframes cvExpand {

          from { opacity: 0; transform: scale(.85) translateY(16px); }

          to { opacity: 1; transform: scale(1) translateY(0); }

        }

        @keyframes cvDot {

          0%,60%,100% { transform: translateY(0); opacity: .4; }

          30% { transform: translateY(-4px); opacity: 1; }

        }

        @keyframes cvBob {

          0%,100% { transform: translateY(0); }

          50% { transform: translateY(-4px); }

        }

        @keyframes cvWave {

          0%,100% { transform: rotate(0deg); }

          25% { transform: rotate(-14deg); }

          75% { transform: rotate(14deg); }

        }

        @keyframes cvTeaser {

          from { opacity: 0; transform: translateX(14px) scale(.9); }

          to { opacity: 1; transform: translateX(0) scale(1); }

        }

        .cv-chat-scroll { scrollbar-width: thin; scrollbar-color: #cbd5e1 transparent; }

        .cv-chat-scroll input:focus,

        .cv-chat-scroll select:focus,

        .cv-chat-scroll textarea:focus {

          border-color: ${BRAND} !important;

          box-shadow: 0 0 0 3px rgba(30,64,175,.12);

        }

        .cv-chip { transition: background .15s, color .15s, transform .15s; }

        .cv-chip:hover { background: ${BRAND} !important; color: #fff !important; }

        .cv-chip:active { transform: scale(.97); }

        .cv-btn { transition: filter .15s, transform .15s; }

        .cv-btn:hover:not(:disabled) { filter: brightness(1.1); }

        .cv-btn:active:not(:disabled) { transform: scale(.98); }

        .cv-chat-window button:focus-visible,

        .cv-chat-window a:focus-visible { outline: 2px solid ${BRAND}; outline-offset: 2px; }

        @media (max-width: 480px) {

          .cv-chat-window {

            right: 8px !important;

            bottom: 8px !important;

            width: calc(100vw - 16px) !important;

            height: min(640px, calc(100dvh - 16px)) !important;

            border-radius: 16px !important;

          }

          .cv-chat-fab { right: 14px !important; bottom: 22px !important; }

          .cv-chat-teaser { right: 104px !important; bottom: 30px !important; }

        }

        @media (prefers-reduced-motion: reduce) {

          .cv-chat-fab, .cv-chat-window, .cv-chat-window * { animation: none !important; transition: none !important; }

        }

      `}</style>

      {!open && (

        <>

          {showTeaser && (

            <div className="cv-chat-teaser" style={teaserStyle}>

              <button

                type="button"

                onClick={openChat}

                style={teaserTextBtn}

                aria-label="Open Career Vidya AI assistant"

              >
                Welcome to Career Vidya!!

              </button>

              <span style={teaserTail} />

            </div>

          )}

          <button

            type="button"

            className="cv-chat-fab"

            onClick={openChat}

            style={fabStyle}

            aria-label="Open Career Vidya AI assistant"

          >

            <Avatar size={70} wave />

          </button>

        </>

      )}

      {open && (

        <section

          className="cv-chat-window"

          style={windowStyle}

          aria-label="Career Vidya AI Assistant"

        >

          <header style={headerStyle}>

            <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>

              <div style={{ position: "relative", display: "flex" }}>

                <BotIcon size={44} />

                <span style={headerDot} />

              </div>

              <div style={{ minWidth: 0 }}>

                <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>

                  Career Vidya <span style={aiTag}>AI</span>

                </div>

                <div style={{ fontSize: 12, color: "#64748B", display: "flex", alignItems: "center", gap: 5 }}>

                  <span style={statusDot} />

                  {botTyping ? "Typing..." : "Online"}

                </div>

              </div>

            </div>

            <button

              type="button"

              onClick={() => setOpen(false)}

              style={closeStyle}

              aria-label="Close chat"

            >

              <X size={22} />

            </button>

          </header>

          <div ref={bodyRef} className="cv-chat-scroll" style={bodyStyle} aria-live="polite">

            {messages.map((message, index) => (

              <div

                key={`${index}-${message.time}`}

                style={{

                  display: "flex",

                  justifyContent: message.from === "user" ? "flex-end" : "flex-start",

                  alignItems: "flex-end",

                  gap: 8,

                  marginBottom: 12,

                  animation: "cvPop .25s ease",

                }}

              >

                {message.from === "bot" && <BotIcon size={30} />}

                <div style={{ maxWidth: "80%", minWidth: 0 }}>

                  <div style={message.from === "user" ? userBubble : botBubble}>

                    {message.text}

                  </div>

                  {message.link && (

                    <a

                      href={message.link.url}

                      {...(message.link.phone ? {} : { target: "_blank", rel: "noopener noreferrer" })}

                      className="cv-btn"

                      style={linkBtn}

                    >

                      {message.link.phone ? <PhoneCall size={15} /> : null}

                      {message.link.label}

                      {message.link.phone ? null : <ExternalLink size={15} />}

                    </a>

                  )}

                  <div

                    style={{

                      ...timeStyle,

                      textAlign: message.from === "user" ? "right" : "left",

                    }}

                  >

                    {message.time}

                  </div>

                </div>

              </div>

            ))}

            {botTyping && <TypingDots />}

            {step === "menu" && showForms && <Chips items={MAIN_MENU} onPick={handleMain} />}

            {step === "admissionInfo" && showForms && <Chips items={ADMISSION_INFO_MENU} onPick={handleAdmissionInfo} />}

            {step === "admissionMenu" && showForms && <Chips items={ADMISSION_MENU} onPick={handleAdmissionMenu} />}

            {step === "supportMenu" && showForms && <Chips items={SUPPORT_MENU} onPick={handleSupportType} />}
            {step === "supportAnswer" && showForms && (
              <Chips items={SUPPORT_ANSWER_MENU} onPick={handleSupportAnswerNavigation} />
            )}

            {step === "admission1" &&

              showForms &&

              renderForm({

                progress: <Progress current={1} total={2} label="Your details" />,

                submitLabel: "Continue",

                icon: <ChevronRight size={18} />,

                onSubmit: handleNext,

                fields: (

                  <>

                    <TextInput label={L.fullName} name="name" autoComplete="name" value={data.name} onChange={onChange} />

                    <TextInput label={L.email} name="email" type="email" autoComplete="email" value={data.email} onChange={onChange} />

                    <TextInput label={L.mobile} name="mobile" value={data.mobile} onChange={onChange} {...mobileProps} />

                  </>

                ),

              })}

            {step === "admission2" &&

              showForms &&

              renderForm({

                progress: <Progress current={2} total={2} label="Course and city" />,

                submitLabel: "Submit",

                onSubmit: handleAdmissionSubmit,

                fields: (

                  <>

                    <Field label={L.course}>

                      <select name="course" value={data.course} onChange={onChange} required style={inputStyle}>

                        <option value="">{L.selectCourse}</option>

                        {courses.map((course) => (

                          <option key={course._id || course.name} value={course.name}>

                            {course.name}

                          </option>

                        ))}

                      </select>

                    </Field>

                    <Field label={L.specialization}>

                      <select

                        name="branch"

                        value={data.branch}

                        onChange={onChange}

                        disabled={!specializations.length}

                        required={specializations.length > 0}

                        style={{ ...inputStyle, opacity: specializations.length ? 1 : 0.6 }}

                      >

                        <option value="">

                          {specializations.length ? L.selectSpec : L.noSpec}

                        </option>

                        {specializations.map((s, i) => (

                          <option key={i} value={s}>{s}</option>

                        ))}

                      </select>

                    </Field>

                    <Field label={L.state}>

                      <select name="state" value={data.state} onChange={onChange} required style={inputStyle}>

                        <option value="">{L.selectState}</option>

                        {STATES.map((s) => (

                          <option key={s} value={s}>{s}</option>

                        ))}

                      </select>

                    </Field>

                    <TextInput label={L.city} name="city" value={data.city} onChange={onChange} />

                  </>

                ),

              })}

            {step === "counselling" &&

              showForms &&

              renderForm({

                submitLabel: "Request a callback",

                icon: <PhoneCall size={17} />,

                onSubmit: handleCounsellingSubmit,

                fields: (

                  <>

                    <TextInput label={L.fullName} name="name" autoComplete="name" value={data.name} onChange={onChange} />

                    <TextInput label={L.mobile} name="mobile" value={data.mobile} onChange={onChange} {...mobileProps} />

                    <TextInput label={L.interestedCourse} name="course" value={data.course} onChange={onChange} required={false} />

                    <Field label={L.queryOpt}>

                      <textarea

                        name="message"

                        value={data.message}

                        onChange={onChange}

                        rows={2}

                        style={{ ...inputStyle, height: 66, padding: 10, resize: "none" }}

                      />

                    </Field>

                  </>

                ),

              })}

            {step === "job" &&

              showForms &&

              renderForm({

                submitLabel: "Submit",

                icon: <BriefcaseBusiness size={17} />,

                onSubmit: handleJobSubmit,

                fields: (

                  <>

                    <TextInput label={L.fullName} name="name" autoComplete="name" value={data.name} onChange={onChange} />

                    <TextInput label={L.mobile} name="mobile" value={data.mobile} onChange={onChange} {...mobileProps} />

                    <TextInput label={L.emailOpt} name="email" type="email" autoComplete="email" value={data.email} onChange={onChange} required={false} />

                    <TextInput label={L.jobRole} name="role" value={data.role} onChange={onChange} />

                    <Field label={L.experience}>

                      <select name="experience" value={data.experience} onChange={onChange} required style={inputStyle}>

                        <option value="">{L.selectExp}</option>

                        {EXPERIENCE_VALUES.map((value) => (

                          <option key={value} value={value}>{value}</option>

                        ))}

                      </select>

                    </Field>

                    <TextInput label={L.cityOpt} name="city" value={data.city} onChange={onChange} required={false} />

                  </>

                ),

              })}

            {step === "existing" &&

              showForms &&

              renderForm({

                submitLabel: "Submit query",

                onSubmit: handleExistingSubmit,

                fields: (

                  <>

                    <TextInput label={L.fullName} name="name" autoComplete="name" value={data.name} onChange={onChange} />

                    <TextInput label={L.mobile} name="mobile" value={data.mobile} onChange={onChange} {...mobileProps} />

                    <TextInput label={L.emailOpt} name="email" type="email" autoComplete="email" value={data.email} onChange={onChange} required={false} />

                    <Field label={L.query}>

                      <textarea

                        name="message"

                        value={data.message}

                        onChange={onChange}

                        rows={3}

                        required

                        style={{ ...inputStyle, height: 78, padding: 10, resize: "none" }}

                      />

                    </Field>

                  </>

                ),

              })}

          </div>

          <footer style={footerStyle}>

            <span>AI assistant · Powered by Career Vidya</span>

            <a href={`tel:+91${SUPPORT_PHONE}`} style={{ marginLeft: "auto", color: BRAND, textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>

              <PhoneCall size={13} /> {SUPPORT_PHONE}

            </a>

          </footer>

        </section>

      )}

    </>

  );

}

/* ---------------- STYLES ---------------- */

// /* ---------------- COMPACT FORM ---------------- */

/* ---------------- STYLES ---------------- */

const fabStyle = {
  position: "fixed",
  right: 20,
  bottom: BOTTOM_OFFSET,
  width: 76,
  height: 76,
  padding: 0,
  display: "grid",
  placeItems: "center",
  borderRadius: "50%",
  border: "3px solid #fff",
  background: "#F9A94B",
  cursor: "pointer",
  zIndex: 9998,
  boxShadow: "0 8px 22px rgba(15,23,42,.28)",
  animation: "cvBob 3s ease-in-out infinite",
};

const teaserStyle = {
  position: "fixed",
  right: 112,
  bottom: BOTTOM_OFFSET + 8,
  width: "min(210px, calc(100vw - 150px))",
  background: "#fff",
  borderRadius: 18,
  boxShadow: "0 8px 24px rgba(15,23,42,.18)",
  zIndex: 9998,
  animation: "cvTeaser .45s cubic-bezier(.2,.8,.2,1)",
};

const teaserTextBtn = {
  display: "block",
  width: "100%",
  padding: "14px 18px",
  border: "none",
  background: "transparent",
  color: "#1F2937",
  fontSize: 16,
  fontWeight: 500,
  lineHeight: 1.4,
  textAlign: "left",
  cursor: "pointer",
  fontFamily: "inherit",
  borderRadius: 18,
};

const teaserClose = {
  position: "absolute",
  top: -9,
  left: -9,
  width: 22,
  height: 22,
  padding: 0,
  borderRadius: "50%",
  border: "none",
  background: "#374151",
  color: "#fff",
  display: "grid",
  placeItems: "center",
  cursor: "pointer",
};

const teaserTail = {
  position: "absolute",
  right: -6,
  top: "50%",
  marginTop: -7,
  width: 14,
  height: 14,
  background: "#fff",
  transform: "rotate(45deg)",
  borderRadius: 3,
  pointerEvents: "none",
};

const headerDot = {
  position: "absolute",
  right: 0,
  bottom: 0,
  width: 12,
  height: 12,
  borderRadius: "50%",
  background: "#22C55E",
  border: "2px solid #fff",
  boxSizing: "border-box",
};

const windowStyle = {
  position: "fixed",
  right: 20,
  bottom: BOTTOM_OFFSET,
  width: "min(400px, calc(100vw - 24px))",
  height: `min(640px, calc(100dvh - ${BOTTOM_OFFSET + 15}px))`,
  background: "#fff",
  borderRadius: 18,
  border: "1px solid #E2E8F0",
  boxShadow: "0 20px 60px rgba(15,23,42,.22)",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  zIndex: 10001,
  fontFamily: "inherit",
  boxSizing: "border-box",
  transformOrigin: "bottom right",
  animation: "cvExpand .3s ease",
};

const headerStyle = {
  background: "#fff",
  borderBottom: "1px solid #E2E8F0",
  padding: "12px 12px 12px 14px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
  flexShrink: 0,
};

const aiTag = {
  marginLeft: 4,
  padding: "1px 7px",
  borderRadius: 6,
  background: BRAND_SOFT,
  color: BRAND,
  fontSize: 11,
  fontWeight: 700,
};

const statusDot = {
  width: 8,
  height: 8,
  borderRadius: "50%",
  background: "#22C55E",
};

const closeStyle = {
  background: "#F1F5F9",
  border: "none",
  color: "#334155",
  width: 38,
  height: 38,
  borderRadius: "50%",
  display: "grid",
  placeItems: "center",
  cursor: "pointer",
  flexShrink: 0,
};

const bodyStyle = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  padding: 12,
  background: "#F8FAFC",
};

const botBubble = {
  background: "#fff",
  color: "#0F172A",
  padding: "10px 13px",
  borderRadius: "14px 14px 14px 4px",
  fontSize: 14,
  border: "1px solid #E2E8F0",
  lineHeight: 1.5,
  whiteSpace: "pre-line",
  overflowWrap: "anywhere",
};

const userBubble = {
  background: BRAND,
  color: "#fff",
  padding: "10px 13px",
  borderRadius: "14px 14px 4px 14px",
  fontSize: 14,
  lineHeight: 1.5,
  whiteSpace: "pre-line",
  overflowWrap: "anywhere",
};

const linkBtn = {
  display: "inline-flex",
  alignItems: "center",
  gap: 7,
  marginTop: 6,
  padding: "8px 14px",
  borderRadius: 999,
  background: BRAND,
  color: "#fff",
  fontSize: 13,
  fontWeight: 600,
  textDecoration: "none",
};

const timeStyle = {
  fontSize: 10.5,
  color: "#94A3B8",
  marginTop: 3,
};

const chipRow = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
  marginLeft: 38,
  marginBottom: 8,
};

const chipStyle = {
  padding: "9px 16px",
  background: "#fff",
  color: BRAND,
  border: `1.5px solid ${BRAND}`,
  borderRadius: 999,
  fontSize: 14,
  fontWeight: 500,
  cursor: "pointer",
  fontFamily: "inherit",
  lineHeight: 1.3,
};

/* ---------------- COMPACT FORM STYLES ---------------- */

const formBox = {
  display: "flex",
  flexDirection: "column",
  gap: 8,
  marginLeft: 38,
  marginBottom: 8,
  background: "#DCEFFD",
  border: "1px solid #DCEFFD",
  borderLeft: "3px solid #164E80",
  borderRadius: 14,
  padding: "10px 9px",
  minWidth: 0,
  width: "calc(100% - 50px)",
  maxWidth: 270,
  boxShadow: "none",
  animation: "cvPop .25s ease",
  boxSizing: "border-box",
};

const progressText = {
  fontSize: 10.5,
  fontWeight: 650,
  color: "#334155",
  marginBottom: 5,
  letterSpacing: ".01em",
};

const progressTrack = {
  height: 3,
  borderRadius: 999,
  background: "#C7DDF0",
  overflow: "hidden",
};

const progressFill = {
  height: "100%",
  borderRadius: 999,
  background: "#164E80",
  transition: "width .4s ease",
};

const fieldLabel = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
  width: "100%",
  minWidth: 0,
};

const fieldCaption = {
  fontSize: 11.5,
  fontWeight: 500,
  color: "#334155",
  letterSpacing: ".005em",
};

const inputStyle = {
  width: "100%",
  minWidth: 0,
  height: 33,
  padding: "0 9px",
  borderRadius: 8,
  border: "1px solid #E1E8F0",
  background: "#FFFFFF",
  color: "#0F172A",
  fontSize: 11.5,
  outline: "none",
  boxSizing: "border-box",
  fontFamily: "inherit",
  boxShadow: "none",
  transition: "border-color .18s ease, box-shadow .18s ease",
};

const primaryBtn = {
  width: "100%",
  minHeight: 34,
  padding: "7px 10px",
  background: "#739DB8",
  color: "#FFFFFF",
  border: "none",
  borderRadius: 999,
  fontWeight: 600,
  fontSize: 12,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  textDecoration: "none",
  boxSizing: "border-box",
  fontFamily: "inherit",
  boxShadow: "none",
};

const backBtn = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  gap: 6,
  padding: "5px 8px",
  border: "none",
  background: "transparent",
  color: "#475569",
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "inherit",
  borderRadius: 8,
};

const errorStyle = {
  background: "#FEF2F2",
  color: "#B91C1C",
  padding: 8,
  borderRadius: 8,
  fontSize: 12,
  lineHeight: 1.4,
};

const footerStyle = {
  minHeight: 32,
  padding: "5px 12px",
  borderTop: "1px solid #E2E8F0",
  background: "#fff",
  color: "#94A3B8",
  fontSize: 10.5,
  display: "flex",
  alignItems: "center",
  gap: 4,
  flexShrink: 0,
};
