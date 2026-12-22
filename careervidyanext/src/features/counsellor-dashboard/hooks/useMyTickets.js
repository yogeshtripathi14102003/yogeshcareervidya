"use client";
// Support tickets raised by the signed-in counsellor, admin replies and
// admin broadcasts (broadcasts are stored on tickets as `globalMessages`).
import { useMemo, useState } from "react";
import { useApiMutation, useApiQuery } from "@/hooks";
import { useAuth } from "@/context/AuthContext.jsx";
import { ticketService } from "@/services";

const msgKey = (m) => m._id || m.sentAt || m.timestamp;
const sentAt = (m) => new Date(m.sentAt || m.timestamp || 0);

export function useMyTickets() {
  const { user } = useAuth();
  const query = useApiQuery(["tickets", "mine"], () => ticketService.list(), { enabled: !!user?._id });
  const [dismissed, setDismissed] = useState([]);

  const { tickets, broadcasts } = useMemo(() => {
    const all = query.data || [];
    const mine = all.filter((t) => String(t.counselorId?._id || t.counselorId) === String(user?._id));
    const seen = new Set();
    const global = all
      .flatMap((t) => t.globalMessages || [])
      .filter((m) => !seen.has(msgKey(m)) && seen.add(msgKey(m)))
      .sort((a, b) => sentAt(b) - sentAt(a));
    return { tickets: mine, broadcasts: global };
  }, [query.data, user?._id]);

  const replies = tickets
    .filter((t) => t.adminMessages?.length && !dismissed.includes(t._id))
    .map((t) => ({ id: t._id, subject: t.subject, last: t.adminMessages.at(-1) }));

  const create = useApiMutation(
    ({ subject, issue, goals, urgency }) => ticketService.create({ subject, description: { issue, goals: goals || "", urgency } }),
    { success: "Ticket raised successfully!", invalidate: [["tickets"]] }
  );

  return {
    query,
    tickets,
    broadcasts: broadcasts.filter((m) => !dismissed.includes(msgKey(m))),
    replies,
    dismiss: (ids) => setDismissed((d) => [...d, ...[].concat(ids)]),
    msgKey,
    create,
  };
}
