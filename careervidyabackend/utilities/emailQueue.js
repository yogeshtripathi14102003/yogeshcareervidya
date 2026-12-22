// Legacy API kept for existing controllers: notificationQueue.add(name, { type, ... })
// Now backed by the common queue (BullMQ with Redis, in-process retries without).
import { messaging } from "../src/common/services/messaging/index.js";

export const notificationQueue = {
  add: async (_name, data) => {
    if (data.type === "email") {
      return messaging.queue.email({
        to: data.to,
        subject: data.subject,
        html: data.html,
        text: data.text,
        attachments: data.attachments || [],
      });
    }
    if (data.type === "sms") return messaging.queue.sms(data.to, data.smsText);
    if (data.type === "whatsapp") return messaging.queue.whatsapp(data.to, data.text || data.smsText);
  },
};
