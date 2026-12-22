import Job from "../../../models/Admin/job.js";
import { ApiError } from "../../common/utils/ApiError.js";
import { cache } from "../../common/services/cache.service.js";

const KEY = "jobs:";
const fresh = () => cache.invalidatePrefix(KEY);
const mustExist = (j) => {
  if (!j) throw ApiError.notFound("Not found");
  return j;
};

export const jobService = {
  list: ({ page = 1, limit = 20 } = {}) =>
    cache.wrap(`${KEY}list:${page}:${limit}`, 300, () => Job.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean()),

  getByJobId: async (jobId) => mustExist(await cache.wrap(`${KEY}one:${jobId}`, 300, () => Job.findOne({ jobId }).lean())),

  async create(input) {
    // jobId (JOB-00001...) is generated in the model's pre-save hook from the latest job;
    // two admins saving at once can collide on the unique index — retry.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const job = await new Job(input).save();
        await fresh();
        return job;
      } catch (err) {
        if (!(err.code === 11000 && err.keyPattern?.jobId)) throw err;
      }
    }
    throw ApiError.conflict("Could not allocate a job id, please retry");
  },

  async update(jobId, changes) {
    const job = mustExist(await Job.findOneAndUpdate({ jobId }, { $set: changes }, { new: true, runValidators: true }).lean());
    await fresh();
    return job;
  },

  async remove(jobId) {
    mustExist(await Job.findOneAndDelete({ jobId }).lean());
    await fresh();
  },
};
