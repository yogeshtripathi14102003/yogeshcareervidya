// Legacy path — uses the common Twilio messaging service.
// FIX: the old version wrapped every message in "Your password reset code is …",
// so OTP texts arrived as "Your password reset code is Your OTP is 123456".
import { messaging } from "../src/common/services/messaging/index.js";

export const sendToSMS = (phoneNumber, text) => messaging.sms(phoneNumber, text);
