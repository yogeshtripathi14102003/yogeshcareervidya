// All outgoing SMS / WhatsApp copy in one place. Keep SMS under 160 chars.
// For India (DLT), the SMS text must match your registered template exactly.
const BRAND = "CareerVidya";

export const templates = {
  otp: ({ code, minutes = 5 }) => ({
    sms: `${code} is your ${BRAND} verification code. Valid for ${minutes} mins. Do not share it with anyone.`,
    whatsapp: `*${code}* is your ${BRAND} verification code. It is valid for ${minutes} minutes. Do not share it with anyone.`,
    email: {
      subject: `${code} is your ${BRAND} verification code`,
      text: `Your ${BRAND} verification code is ${code}. It is valid for ${minutes} minutes.`,
    },
  }),

  passwordReset: ({ code, minutes = 10 }) => ({
    sms: `${code} is your ${BRAND} password reset code. Valid for ${minutes} mins. If you didn't request this, ignore it.`,
    whatsapp: `Your ${BRAND} password reset code is *${code}* (valid ${minutes} min). If you didn't request this, please ignore.`,
  }),

  callbackReceived: ({ name }) => ({
    sms: `Hi ${name}, thanks for contacting ${BRAND}. Our counsellor will call you shortly.`,
    whatsapp: `Hi ${name} 👋 Thanks for contacting *${BRAND}*. Our counsellor will call you shortly.`,
  }),

  slotBooked: ({ name, date, time }) => ({
    sms: `Hi ${name}, your ${BRAND} counselling session is booked for ${date} at ${time}.`,
    whatsapp: `Hi ${name}, your *${BRAND}* counselling session is confirmed for *${date}* at *${time}*. ✅`,
  }),
};

export default templates;
