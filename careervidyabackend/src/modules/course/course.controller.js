import Course from "../../../models/Admin/Course.js";
import University from "../../../models/Admin/University.js";   // ✅ NEW IMPORT
import cloudinary from "../../../config/cloudinary.js";
import slugify from "slugify";
import buildUniversitySnapshots from "../../../utilities/buildUniversitySnapshots.js";
import { afterCourseSaved, onCourseDeleted, safeSync, syncFromCourseUniversities } from "../catalog/catalog.sync.js";

const parseArrayField = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (typeof data === "string") {
    try {
      const p = JSON.parse(data);
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  }
  return [];
};

const parseObjectField = (data) => {
  if (!data) return {};
  if (typeof data === "object" && !Array.isArray(data)) return data;
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return {};
};

const mapImagesToItems = async ({ items = [], uploaded = [], existingItems = [] }) => {
  const result = [];
  let uploadPointer = 0;
  const deletePromises = [];

  for (let i = 0; i < items.length; i++) {
    const baseItem = { ...items[i] };
    const oldItem = existingItems[i] || null;
    const needNewImage = baseItem?.isNew === true;

    // Case 1: Nayi file upload hui hai -> Cloudinary URL object save karo
    if (needNewImage && uploaded[uploadPointer]) {
      if (oldItem?.image?.public_id) {
        deletePromises.push(cloudinary.uploader.destroy(oldItem.image.public_id));
      }
      baseItem.image = {
        public_id: uploaded[uploadPointer].public_id,
        url: uploaded[uploadPointer].secure_url,
      };
      uploadPointer++;
    }
    // Case 2: Purana image hai -> purana object copy karo
    else if (oldItem?.image?.url) {
      baseItem.image = {
        public_id: oldItem.image.public_id || "",
        url: oldItem.image.url,
      };
    }
    // Case 3: Frontend se object aa raha hai { public_id, url } -> as-is rakho
    else if (baseItem.image && typeof baseItem.image === "object") {
      baseItem.image = {
        public_id: baseItem.image.public_id || "",
        url: baseItem.image.url || "",
      };
    }
    // Case 4: Kuch bhi nahi -> empty object
    else {
      baseItem.image = { public_id: "", url: "" };
    }

    // ⚠️ isNew ko database me save nahi karna
    delete baseItem.isNew;
    result.push(baseItem);
  }

  await Promise.allSettled(deletePromises);
  return result;
};
const LIST_FIELDS =
  "name slug category duration tag courseLogo.url createdAt specializations";

// ======================================================
// DB INDEXES
// ======================================================
const ensureIndexes = async () => {
  try {
    await Promise.all([
      Course.collection.createIndex({ slug: 1 }, { unique: true, background: true }),
      Course.collection.createIndex({ category: 1, createdAt: -1 }, { background: true }),
      Course.collection.createIndex({ createdAt: -1 }, { background: true }),
      Course.collection.createIndex({ tag: 1 }, { background: true }),
      Course.collection.createIndex(
        { "universities.universityId": 1 },
        { background: true }
      ),
    ]);
    console.log("✅ Course indexes ensured");
  } catch (err) {
    console.warn("⚠️ Index creation warning:", err.message);
  }
};
ensureIndexes();

// ======================================================
// 🎯 UPDATE COURSE UNIVERSITIES (specific endpoint)
// ======================================================
export const updateCourseUniversities = async (req, res) => {
  try {
    const { universities } = req.body;

    if (!Array.isArray(universities)) {
      return res.status(400).json({
        success: false,
        message: "universities must be an array",
      });
    }

    // ✅ NEW: University DB se data fetch karke snapshot banao
    const snapshots = await buildUniversitySnapshots(universities);

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { $set: { universities: snapshots } },
      { new: true, runValidators: true }
    );

    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    // Offerings become the source of truth; the snapshot above is rebuilt from them.
    await safeSync("course universities", () => syncFromCourseUniversities(course._id, snapshots));
    return res.status(200).json({ success: true, data: await Course.findById(course._id).lean() });
  } catch (error) {
    console.error("updateCourseUniversities error:", error);
    return res
      .status(500)
      .json({ success: false, message: error.message });
  }
};

// ======================================================
// CREATE COURSE
// ======================================================
export const createCourse = async (req, res) => {
  try {
    const {
      name, category, duration, tag, specializations, overview, whyChooseUs,
      goodThings, topUniversities, keyHighlights, syllabus, offeredCourses,
      onlineEligibility, feeStructureSidebar, detailedFees, onlineCourseWorthIt,
      jobOpportunities, universities, topRecruiters,
      Careervidyabenifit, faqs,
      // ✅ NEW fields
      admissionProcess, specializationDetails, emiOptions, scholarships,
      courseTestimonials, placementSupport,
    } = req.body;

    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: "Course name is required" });
    }

    // Slug generate
    let baseSlug = slugify(name, { lower: true, strict: true });
    let slug = baseSlug;
    let counter = 1;
    while (await Course.findOne({ slug }).select("_id").lean()) {
      slug = `${baseSlug}-${counter++}`;
    }

    // Files upload
    const [logoResult, pdfResult] = await Promise.all([
      req.files?.courseLogo?.[0]
        ? cloudinary.uploader.upload(req.files.courseLogo[0].path, {
            folder: "courses/logos",
          })
        : null,
      req.files?.syllabusPdf?.[0]
        ? cloudinary.uploader.upload(req.files.syllabusPdf[0].path, {
            folder: "courses/syllabus",
            resource_type: "raw",
            access_mode: "public",
          })
        : null,
    ]);

    const courseLogo = logoResult
      ? { public_id: logoResult.public_id, url: logoResult.secure_url }
      : null;
    const syllabusPdf = pdfResult
      ? { public_id: pdfResult.public_id, url: pdfResult.secure_url }
      : null;

    // Overview images
    let parsedOverview = parseArrayField(overview);
    if (req.files?.overviewImages?.length > 0) {
      const uploaded = await Promise.all(
        req.files.overviewImages.map((f) =>
          cloudinary.uploader.upload(f.path, { folder: "courses/overview" })
        )
      );
      parsedOverview = await mapImagesToItems({
        items: parsedOverview,
        uploaded,
        existingItems: [],
      });
    }

    // Why Choose Us images
    let parsedWhy = parseArrayField(whyChooseUs);
    if (req.files?.whyChooseUsImages?.length > 0) {
      const uploaded = await Promise.all(
        req.files.whyChooseUsImages.map((f) =>
          cloudinary.uploader.upload(f.path, { folder: "courses/whyChooseUs" })
        )
      );
      parsedWhy = await mapImagesToItems({
        items: parsedWhy,
        uploaded,
        existingItems: [],
      });
    }

    // Worth It image
    let parsedOCW = parseObjectField(onlineCourseWorthIt);
    if (req.files?.onlineCourseWorthItImage?.[0]) {
      const up = await cloudinary.uploader.upload(
        req.files.onlineCourseWorthItImage[0].path,
        { folder: "courses/worthit" }
      );
      parsedOCW.image = { public_id: up.public_id, url: up.secure_url };
    }

    // ✅ NEW: University snapshots fetch karo
    const parsedUniversities = await buildUniversitySnapshots(
      parseArrayField(universities)
    );

    const newCourse = new Course({
      name, slug, category, duration, tag,
      specializations: parseArrayField(specializations),
      specializationDetails: parseArrayField(specializationDetails),   // ✅ NEW
      overview: parsedOverview,
      whyChooseUs: parsedWhy,
      goodThings: parseArrayField(goodThings),
      topUniversities: parseArrayField(topUniversities),
      keyHighlights: parseArrayField(keyHighlights),
      syllabus: parseArrayField(syllabus),
      offeredCourses: parseArrayField(offeredCourses),
      onlineEligibility: parseArrayField(onlineEligibility),
      admissionProcess: parseArrayField(admissionProcess),              // ✅ NEW
      feeStructureSidebar: parseArrayField(feeStructureSidebar),
      detailedFees: parseArrayField(detailedFees),
      emiOptions: parseObjectField(emiOptions),                         // ✅ NEW
      scholarships: parseArrayField(scholarships),                      // ✅ NEW
      onlineCourseWorthIt: parsedOCW,
      jobOpportunities: parseArrayField(jobOpportunities),
      topRecruiters: parseArrayField(topRecruiters),
      placementSupport: parseObjectField(placementSupport),             // ✅ NEW
      courseTestimonials: parseArrayField(courseTestimonials),          // ✅ NEW
      universities: parsedUniversities,                                 // ✅ UPDATED
      Careervidyabenifit: parseArrayField(Careervidyabenifit),
      faqs: parseArrayField(faqs),
      courseLogo,
      syllabusPdf,
    });

    await newCourse.save();
    await safeSync("course create", () =>
      afterCourseSaved(newCourse._id, { universities: universities !== undefined ? parsedUniversities : undefined, specializationNames: newCourse.specializations })
    );
    res.status(201).json({
      success: true,
      message: "Course created successfully",
      course: newCourse,
    });
  } catch (error) {
    console.error("Create Course Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// GET ALL COURSES
// ======================================================
export const getCourses = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 50, 50);
    const filter =
      req.query.category && req.query.category !== "All"
        ? { category: req.query.category }
        : {};

    const [totalCourses, courses] = await Promise.all([
      Course.countDocuments(filter),
      Course.find(filter)
        .select(LIST_FIELDS)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    res.set("Cache-Control", "public, max-age=60");
    res.status(200).json({
      success: true,
      totalCourses,
      totalPages: Math.ceil(totalCourses / limit),
      currentPage: page,
      courses,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// GET COURSE BY SLUG
// ======================================================
export const getCourseBySlug = async (req, res) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug }).lean();
    if (!course)
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });

    res.set("Cache-Control", "public, max-age=300");
    res.status(200).json({ success: true, course });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// GET COURSE BY ID
// ======================================================
export const getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).lean();
    if (!course)
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });

    res.set("Cache-Control", "no-store");
    res.status(200).json({ success: true, data: course });
  } catch (error) {
    if (error.kind === "ObjectId")
      return res
        .status(400)
        .json({ success: false, message: "Invalid Course ID format." });
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// UPDATE COURSE
// ======================================================
export const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await Course.findById(id);
    if (!existing)
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });

    const data = { ...req.body };

    // Array fields parse karo
    const arrayFields = [
      "specializations", "goodThings", "topUniversities", "keyHighlights",
      "syllabus", "offeredCourses", "onlineEligibility", "feeStructureSidebar",
      "detailedFees", "jobOpportunities", "topRecruiters",
      "Careervidyabenifit", "faqs",
      // ✅ NEW
      "admissionProcess", "specializationDetails", "scholarships", "courseTestimonials",
    ];
    arrayFields.forEach((field) => {
      if (data[field] !== undefined)
        data[field] = parseArrayField(data[field]);
    });

    // Object fields parse karo
    const objectFields = ["emiOptions", "placementSupport"];
    objectFields.forEach((field) => {
      if (data[field] !== undefined)
        data[field] = parseObjectField(data[field]);
    });

    // ✅ NEW: University snapshots fetch karo
    if (data.universities !== undefined) {
      data.universities = await buildUniversitySnapshots(
        parseArrayField(data.universities)
      );
    }

    // Logo + Syllabus PDF upload
    const [logoResult, pdfResult] = await Promise.all([
      req.files?.courseLogo?.[0]
        ? (existing.courseLogo?.public_id
            ? cloudinary.uploader.destroy(existing.courseLogo.public_id)
            : Promise.resolve()
          ).then(() =>
            cloudinary.uploader.upload(req.files.courseLogo[0].path, {
              folder: "courses/logos",
            })
          )
        : null,
      req.files?.syllabusPdf?.[0]
        ? (existing.syllabusPdf?.public_id
            ? cloudinary.uploader.destroy(existing.syllabusPdf.public_id, {
                resource_type: "raw",
              })
            : Promise.resolve()
          ).then(() =>
            cloudinary.uploader.upload(req.files.syllabusPdf[0].path, {
              folder: "courses/syllabus",
              resource_type: "raw",
            })
          )
        : null,
    ]);

    if (logoResult)
      data.courseLogo = {
        public_id: logoResult.public_id,
        url: logoResult.secure_url,
      };
    if (pdfResult)
      data.syllabusPdf = {
        public_id: pdfResult.public_id,
        url: pdfResult.secure_url,
      };

    if (req.files?.overviewImages) {
      const uploaded = await Promise.all(
        req.files.overviewImages.map((f) =>
          cloudinary.uploader.upload(f.path, { folder: "courses/overview" })
        )
      );
      data.overview = await mapImagesToItems({
        items: parseArrayField(data.overview),
        uploaded,
        existingItems: existing.overview,
      });
    } else if (data.overview !== undefined) {
      // ⚠️ isNew strip karo aur image ko object me convert karo
      data.overview = parseArrayField(data.overview).map((item) => {
        const { isNew, ...rest } = item;
        return {
          ...rest,
          image: typeof rest.image === "string"
            ? { public_id: "", url: rest.image }
            : (rest.image || { public_id: "", url: "" }),
        };
      });
    }

    // Why Choose Us images
    if (req.files?.whyChooseUsImages) {
      const uploaded = await Promise.all(
        req.files.whyChooseUsImages.map((f) =>
          cloudinary.uploader.upload(f.path, { folder: "courses/whyChooseUs" })
        )
      );
      data.whyChooseUs = await mapImagesToItems({
        items: parseArrayField(data.whyChooseUs),
        uploaded,
        existingItems: existing.whyChooseUs,
      });
    } else if (data.whyChooseUs !== undefined) {
      // ⚠️ isNew strip karo aur image ko object me convert karo
      data.whyChooseUs = parseArrayField(data.whyChooseUs).map((item) => {
        const { isNew, ...rest } = item;
        return {
          ...rest,
          image: typeof rest.image === "string"
            ? { public_id: "", url: rest.image }
            : (rest.image || { public_id: "", url: "" }),
        };
      });
    }

    // Worth It image
    if (data.onlineCourseWorthIt !== undefined) {
      const worthIt = parseObjectField(data.onlineCourseWorthIt);
      if (req.files?.onlineCourseWorthItImage?.[0]) {
        if (existing.onlineCourseWorthIt?.image?.public_id) {
          await cloudinary.uploader.destroy(
            existing.onlineCourseWorthIt.image.public_id
          );
        }
        const up = await cloudinary.uploader.upload(
          req.files.onlineCourseWorthItImage[0].path,
          { folder: "courses/worthit" }
        );
        worthIt.image = { public_id: up.public_id, url: up.secure_url };
      } else {
        worthIt.image = existing.onlineCourseWorthIt?.image || null;
      }
      data.onlineCourseWorthIt = worthIt;
    }

    const updated = await Course.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    );
    await safeSync("course update", () =>
      afterCourseSaved(id, { universities: data.universities, specializationNames: updated?.specializations })
    );
    res.status(200).json({ success: true, course: updated });
  } catch (error) {
    console.error("Update Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// DELETE COURSE
// ======================================================
export const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const course = await Course.findById(id);
    if (!course)
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });

    const deletePromises = [];

    if (course.courseLogo?.public_id)
      deletePromises.push(
        cloudinary.uploader.destroy(course.courseLogo.public_id)
      );
    if (course.syllabusPdf?.public_id)
      deletePromises.push(
        cloudinary.uploader.destroy(course.syllabusPdf.public_id, {
          resource_type: "raw",
        })
      );
    if (course.onlineCourseWorthIt?.image?.public_id)
      deletePromises.push(
        cloudinary.uploader.destroy(course.onlineCourseWorthIt.image.public_id)
      );

    (course.overview || []).forEach((item) => {
      if (item.image?.public_id)
        deletePromises.push(
          cloudinary.uploader.destroy(item.image.public_id)
        );
    });
    (course.whyChooseUs || []).forEach((item) => {
      if (item.image?.public_id)
        deletePromises.push(
          cloudinary.uploader.destroy(item.image.public_id)
        );
    });

    await Promise.allSettled(deletePromises);
    await course.deleteOne();
    await safeSync("course delete", () => onCourseDeleted(id));
    res.status(200).json({
      success: true,
      message: "Course and all associated images deleted",
    });
  } catch (error) {
    console.error("Delete Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// GET COURSES SHORT
// ======================================================
export const getCoursesShort = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);
    const filter =
      req.query.category && req.query.category !== "All"
        ? { category: req.query.category }
        : {};

    const [total, courses] = await Promise.all([
      Course.countDocuments(filter),
      Course.find(filter)
        .select(LIST_FIELDS)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    res.set("Cache-Control", "public, max-age=60");
    res.status(200).json({
      success: true,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      courses,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// SEARCH COURSES
// ======================================================
export const searchCourses = async (req, res) => {
  try {
    const { query = "", limit = 50 } = req.query;

    if (!query.trim()) {
      return res.status(200).json({ success: true, data: [] });
    }

    const safeQuery = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const courses = await Course.find({
      name: { $regex: safeQuery, $options: "i" },
    })
      .select(
        "name slug category duration tag courseLogo.url createdAt specializations universities"
      )
      .limit(Math.min(Number(limit) || 50, 100))
      .lean();

    res.set("Cache-Control", "public, max-age=30");
    res.status(200).json({ success: true, data: courses });
  } catch (error) {
    console.error("searchCourses Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};