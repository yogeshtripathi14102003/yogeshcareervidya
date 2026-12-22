import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./ticket.controller.js";
import * as v from "./ticket.validation.js";

const router = Router();
const byId = validate({ params: v.idParam });
const byTicketId = validate({ params: v.ticketIdParam });

// static paths before /:id
router.get("/notify-all", ...guards.admin, ctrl.listBroadcasts);
router.post("/notify-all", ...guards.admin, validate({ body: v.messageSchema }), ctrl.broadcast);
router.delete("/notify-all/:id", ...guards.admin, byId, ctrl.removeBroadcast);

router.post("/", ...guards.staff, validate({ body: v.createSchema }), ctrl.create);
router.get("/", ...guards.staff, validate({ query: v.listQuery }), ctrl.list);
router.get("/:id", ...guards.staff, byId, ctrl.getById);
router.put("/:id", ...guards.staff, byId, validate({ body: v.updateSchema }), ctrl.update);
router.delete("/:id", ...guards.admin, byId, ctrl.remove);
router.patch("/:ticketId/notify", ...guards.admin, byTicketId, validate({ body: v.messageSchema }), ctrl.message);
router.put("/:ticketId/resolve", ...guards.staff, byTicketId, validate({ body: v.resolveSchema }), ctrl.resolve);

export default router;
