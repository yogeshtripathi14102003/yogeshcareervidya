"use client";
// Team-lead view: members, each member's numbers, and (on demand) their leads.
import { useApiQuery } from "@/hooks";
import { useAuth } from "@/context/AuthContext.jsx";
import { counsellorService, leadService } from "@/services";

export const fetchMemberLeads = (id, filters = {}) =>
  leadService.counsellorList({ id, limit: "all", ...filters }).then((r) => r?.data || []);

export function useMyTeam() {
  const { user, isLoading: authLoading } = useAuth();
  const isLead = !!user?.isTeamLead;
  const team = useApiQuery(["team", "mine"], counsellorService.myTeam, { enabled: isLead });
  const members = Array.isArray(team.data) ? team.data : [];

  const stats = useApiQuery(
    ["team", "stats", members.map((m) => m._id)],
    async () => {
      const pairs = await Promise.all(
        members.map(async (m) => {
          try {
            const [a, hours] = await Promise.all([counsellorService.analyticsFor(m._id), counsellorService.hoursFor(m._id)]);
            return [m._id, { ...a, hours }];
          } catch {
            return [m._id, null];
          }
        })
      );
      return Object.fromEntries(pairs);
    },
    { enabled: members.length > 0, staleTime: 2 * 60 * 1000 }
  );

  return { authLoading, isLead, team, members, statsById: stats.data || {}, statsQuery: stats };
}

/** Leads of one member, fetched only while their card is open. */
export function useMemberLeads(memberId, enabled) {
  return useApiQuery(["team", "leads", memberId], () => fetchMemberLeads(memberId), { enabled: !!memberId && enabled, staleTime: 60 * 1000 });
}
