// Legacy path — uses the common SMTP messaging service (TLS verification ON).
import { messaging } from "../src/common/services/messaging/index.js";

export const sendToEmail = ({ to, subject, html, text, attachments }) =>
  messaging.email({ to, subject, html, text, attachments });
