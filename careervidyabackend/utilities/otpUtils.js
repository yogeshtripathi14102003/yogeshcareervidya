// Legacy helpers — now crypto-secure (Math.random() is predictable).
import { randomNumericCode, sha256 } from "../src/common/utils/crypto.js";

export const generateOTP = () => randomNumericCode(6);
export const hashOTP = (otp) => sha256(otp);
