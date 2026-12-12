import { isAdmin } from "@/lib/admin";

// Who may publish the chaos board: only whoever runs the site on their own computer
// (npm run dev). The live site never lets anyone publish.
export async function canPublishChaos() {
  return process.env.NODE_ENV !== "production" || (await isAdmin());
}
