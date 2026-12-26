// Career Finder tests: public list, taking a test (logged-in), scoring, the student's
// own reports, and admin management (tests, questions, scoring, attempts).
import Assessment from "../../../models/Assessment/Assessment.js";
import AssessmentAttempt from "../../../models/Assessment/AssessmentAttempt.js";
import { ApiError } from "../../common/utils/ApiError.js";

export const slugify = (s = "") =>
  String(s).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 100);

const CARD_FIELDS = "title slug description audience theme durationMin order loginRequired questions results attemptCount";

// What a visitor sees on the cards: no questions, no scoring.
const toCard = (a) => ({
  _id: a._id,
  title: a.title,
  slug: a.slug,
  description: a.description,
  audience: a.audience,
  theme: a.theme,
  durationMin: a.durationMin,
  loginRequired: a.loginRequired,
  questionCount: a.questions?.length || 0,
  attemptCount: a.attemptCount || 0,
});

// The test as the student takes it: questions and option texts, never the points.
const toTakeable = (a) => ({
  ...toCard(a),
  questions: (a.questions || []).map((q) => ({
    _id: q._id,
    text: q.text,
    hint: q.hint,
    section: q.section,
    multiple: q.multiple,
    options: (q.options || []).map((o) => ({ _id: o._id, text: o.text })),
  })),
});

const scoreOf = (option, key) => {
  const s = option?.scores;
  const v = s instanceof Map ? s.get(key) : s?.[key];
  return Number(v) || 0;
};

/** Pure scoring: answers [{ question, options: [ids] }] → ranked scores. Exported for tests. */
export const scoreAttempt = (assessment, answers) => {
  const byQ = new Map((answers || []).map((a) => [String(a.question), (a.options || []).map(String)]));
  const totals = {};
  const max = {};
  for (const r of assessment.results || []) {
    totals[r.key] = 0;
    max[r.key] = 0;
  }
  for (const q of assessment.questions || []) {
    const picked = byQ.get(String(q._id)) || [];
    for (const r of assessment.results || []) {
      const pts = (q.options || []).map((o) => scoreOf(o, r.key));
      // best possible from this question: the best option (single) or every positive option (multiple)
      max[r.key] += q.multiple ? pts.filter((p) => p > 0).reduce((s, p) => s + p, 0) : Math.max(0, ...pts);
      for (const o of q.options || []) if (picked.includes(String(o._id))) totals[r.key] += scoreOf(o, r.key);
    }
  }
  return (assessment.results || [])
    .map((r) => ({
      key: r.key,
      name: r.name,
      points: totals[r.key],
      max: max[r.key],
      percent: max[r.key] > 0 ? Math.max(0, Math.round((totals[r.key] / max[r.key]) * 100)) : 0,
    }))
    .sort((a, b) => b.percent - a.percent || b.points - a.points);
};

const publicReport = (attempt) => ({
  _id: attempt._id,
  assessment: { _id: attempt.assessment, title: attempt.assessmentTitle, slug: attempt.assessmentSlug },
  scores: attempt.scores,
  top: attempt.top,
  resultIntro: attempt.resultIntro,
  createdAt: attempt.createdAt,
});

export const assessmentService = {
  /* ───── public ───── */
  async listPublic() {
    const list = await Assessment.find({ isActive: true }).select(CARD_FIELDS).sort({ order: 1, createdAt: 1 }).lean();
    return list.filter((a) => a.questions?.length && a.results?.length).map(toCard);
  },

  async getForTaking(slug, user) {
    const a = await Assessment.findOne({ slug, isActive: true }).lean();
    if (!a || !a.questions?.length || !a.results?.length) throw ApiError.notFound("This test is not available");
    if (a.loginRequired && !user) throw ApiError.unauthorized("Please log in to take this test");
    return toTakeable(a);
  },

  async submit(slug, answers, user) {
    const a = await Assessment.findOne({ slug, isActive: true }).lean();
    if (!a || !a.questions?.length || !a.results?.length) throw ApiError.notFound("This test is not available");
    if (!user) throw ApiError.unauthorized("Please log in to see your result");

    // every question answered, with options that really belong to it
    const given = new Map((answers || []).map((x) => [String(x.question), [...new Set((x.options || []).map(String))]]));
    const clean = [];
    for (const q of a.questions) {
      const valid = new Set((q.options || []).map((o) => String(o._id)));
      const picked = (given.get(String(q._id)) || []).filter((id) => valid.has(id));
      if (!picked.length) throw ApiError.badRequest("Please answer every question", { details: { question: String(q._id) } });
      const ids = q.multiple ? picked : picked.slice(0, 1);
      clean.push({
        question: q._id,
        questionText: q.text,
        options: ids,
        optionTexts: (q.options || []).filter((o) => ids.includes(String(o._id))).map((o) => o.text),
      });
    }

    const scores = scoreAttempt(a, clean);
    const best = a.results.find((r) => r.key === scores[0]?.key) || a.results[0];
    const attempt = await AssessmentAttempt.create({
      assessment: a._id,
      assessmentTitle: a.title,
      assessmentSlug: a.slug,
      user: user._id,
      userName: user.name || "",
      userEmail: user.email || "",
      userMobile: user.mobileNumber || user.mobile || "",
      answers: clean,
      scores,
      top: {
        key: best.key,
        name: best.name,
        summary: best.summary,
        careers: best.careers,
        courses: best.courses,
        courseSlugs: best.courseSlugs,
        color: best.color,
      },
      resultIntro: a.resultIntro,
    });
    await Assessment.updateOne({ _id: a._id }, { $inc: { attemptCount: 1 } });
    return publicReport(attempt);
  },

  async myAttempts(user) {
    const list = await AssessmentAttempt.find({ user: user._id }).sort({ createdAt: -1 }).limit(50).lean();
    return list.map(publicReport);
  },

  async myAttempt(id, user) {
    const at = await AssessmentAttempt.findById(id).lean();
    const staff = ["admin", "subadmin", "counselor"].includes(user?.role);
    if (!at || (!staff && String(at.user) !== String(user._id))) throw ApiError.notFound("Report not found");
    return publicReport(at);
  },

  /* ───── admin ───── */
  async adminList() {
    const list = await Assessment.find().sort({ order: 1, createdAt: 1 }).lean();
    return list.map((a) => ({ ...toCard(a), isActive: a.isActive, order: a.order, resultCount: a.results?.length || 0, updatedAt: a.updatedAt }));
  },

  async adminGet(id) {
    const a = await Assessment.findById(id).lean();
    if (!a) throw ApiError.notFound("Test not found");
    return a;
  },

  async save(id, body) {
    const data = normalise(body);
    const slug = slugify(data.slug || data.title);
    if (!slug) throw ApiError.badRequest("Please give the test a title");
    const clash = await Assessment.findOne({ slug, ...(id && { _id: { $ne: id } }) }).select("_id").lean();
    if (clash) throw ApiError.conflict("Another test already uses this URL. Change the title or URL.");
    data.slug = slug;
    if (!id) return Assessment.create(data);
    const a = await Assessment.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
    if (!a) throw ApiError.notFound("Test not found");
    return a;
  },

  async remove(id) {
    const a = await Assessment.findByIdAndDelete(id);
    if (!a) throw ApiError.notFound("Test not found");
    return { _id: id };
  },

  async attempts({ assessment, page = 1, limit = 20, search } = {}) {
    const filter = {};
    if (assessment) filter.assessment = assessment;
    if (search?.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ userName: rx }, { userEmail: rx }, { userMobile: rx }];
    }
    const [rows, total] = await Promise.all([
      AssessmentAttempt.find(filter).select("-answers").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AssessmentAttempt.countDocuments(filter),
    ]);
    return { rows, total };
  },

  async attemptDetail(id) {
    const at = await AssessmentAttempt.findById(id).lean();
    if (!at) throw ApiError.notFound("Attempt not found");
    return at;
  },
};

function pairCourses(names = [], slugs = []) {
  const courses = [];
  const courseSlugs = [];
  names.forEach((n, i) => {
    const name = String(n || "").trim();
    if (!name) return;
    courses.push(name);
    courseSlugs.push(slugify(slugs[i] || ""));
  });
  return { courses, courseSlugs };
}

// Tidy what the admin editor sends: result keys unique, option points only for known keys.
function normalise(b) {
  const results = [];
  const seen = new Set();
  const keyMap = new Map(); // key the editor sent → key we store
  for (const r of b.results || []) {
    let key = slugify(r.key || r.name) || `path-${results.length + 1}`;
    while (seen.has(key)) key = `${key}-2`;
    seen.add(key);
    if (r.key) keyMap.set(String(r.key), key);
    results.push({
      key,
      name: r.name,
      summary: r.summary || "",
      careers: (r.careers || []).map((x) => String(x).trim()).filter(Boolean),
      // courses[i] is a name; courseSlugs[i] (same position, may be "") links it to /course/<slug>
      ...pairCourses(r.courses, r.courseSlugs),
      color: r.color || "#0b3d91",
    });
  }
  const keys = new Set(results.map((r) => r.key));
  const questions = (b.questions || []).map((q) => ({
    ...(q._id && /^[a-f\d]{24}$/i.test(q._id) && { _id: q._id }),
    text: q.text,
    hint: q.hint || "",
    section: q.section || "",
    multiple: !!q.multiple,
    options: (q.options || []).map((o) => ({
      ...(o._id && /^[a-f\d]{24}$/i.test(o._id) && { _id: o._id }),
      text: o.text,
      scores: Object.fromEntries(
        Object.entries(o.scores || {})
          .map(([k, v]) => [keyMap.get(k) || k, Number(v)])
          .filter(([k, v]) => keys.has(k) && v)
      ),
    })),
  }));
  return {
    title: b.title,
    slug: b.slug,
    description: b.description || "",
    audience: b.audience || "",
    theme: b.theme || "blue",
    durationMin: Number(b.durationMin) || 15,
    order: Number(b.order) || 0,
    isActive: b.isActive !== false,
    loginRequired: b.loginRequired !== false,
    resultIntro: b.resultIntro || "",
    results,
    questions,
  };
}
