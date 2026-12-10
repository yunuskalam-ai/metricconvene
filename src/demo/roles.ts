// Demo roles mirror the product's: owner sees everything; analysts act on findings;
// viewers read only. Settings is hidden and blocked for analysts and viewers.

export type Role = "owner" | "analyst" | "viewer";

export const ROLES: Record<
  Role,
  { label: string; name: string; email: string; initials: string; summary: string }
> = {
  owner: {
    label: "Owner",
    name: "Olivia Owner",
    email: "owner@example.com",
    initials: "OO",
    summary: "Everything, including Settings: connections, targets and people.",
  },
  analyst: {
    label: "Analyst",
    name: "Adam Analyst",
    email: "analyst@example.com",
    initials: "AA",
    summary: "Every page and figure; acts on recommendations and audit findings.",
  },
  viewer: {
    label: "Viewer",
    name: "Vera Viewer",
    email: "viewer@example.com",
    initials: "VV",
    summary: "Reads every report; changes nothing.",
  },
};

export const PAGES = [
  { key: "overview", label: "Overview", group: "Home" },
  { key: "recommendations", label: "Recommendations", group: "Insights" },
  { key: "experiments", label: "Experiments", group: "Insights" },
  { key: "creatives", label: "Creatives", group: "Performance" },
  { key: "audiences", label: "Audiences", group: "Performance" },
  { key: "website", label: "Website", group: "Performance" },
  { key: "settings", label: "Settings", group: "Admin" },
] as const;

const OWNER_ONLY = new Set<string>(["settings"]);

export function canSee(role: Role, page: string): boolean {
  return role === "owner" || !OWNER_ONLY.has(page);
}
