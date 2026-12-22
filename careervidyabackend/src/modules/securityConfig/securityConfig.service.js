import SecurityConfig from "../../../models/SecurityConfig.js";
import { getSecurityConfig, invalidateSecurityConfigCache } from "../../../utilities/securityConfig.js";

export const securityConfigService = {
  get: () => getSecurityConfig({ fresh: true }),

  async update({ inactivityLimitMinutes }) {
    // single settings document
    const config = await SecurityConfig.findOneAndUpdate({}, { $set: { inactivityLimitMinutes } }, { new: true, upsert: true, runValidators: true }).lean();
    invalidateSecurityConfigCache();
    return config;
  },
};
