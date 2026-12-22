"use client";
// Counsellor support tickets: raise one, see history + admin replies + broadcasts.
import { RefreshCw } from "lucide-react";
import { EmptyState, PageHeader, Panel } from "@/components/dashboard";
import { useT } from "@/context/PreferencesContext.jsx";
import { BroadcastBanner, ReplyBanner, TicketCard, TicketForm, useMyTickets } from "@/features/counsellor-dashboard";

export default function CounsellorTicketsPage() {
  const t = useT();
  const T = useMyTickets();

  return (
    <div className="space-y-4">
      <PageHeader title="Support tickets" subtitle="Ask the admin team for help and track replies." />
      <BroadcastBanner messages={T.broadcasts} msgKey={T.msgKey} onDismiss={T.dismiss} />
      <ReplyBanner replies={T.replies} onDismiss={T.dismiss} />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <TicketForm onSubmit={(values) => T.create.mutateAsync(values)} />

        <Panel
          className="lg:col-span-2"
          title={`${t("History")} (${T.tickets.length})`}
          query={T.query}
          actions={
            <button onClick={() => T.query.refetch()} className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              <RefreshCw size={12} /> {t("Refresh")}
            </button>
          }
        >
          {T.tickets.length === 0 ? (
            <EmptyState message="No tickets yet" />
          ) : (
            <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
              {T.tickets.map((ticket) => (
                <TicketCard key={ticket._id} ticket={ticket} />
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
