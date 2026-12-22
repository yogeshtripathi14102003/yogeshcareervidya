import router from "./ticket.routes.js";

export { ticketService } from "./ticket.service.js";
// "tickat" (sic) is the URL the frontend already uses.
export default { name: "ticket", basePath: "/api/v1/tickat", router };
