import type { Metadata } from "next";
import { getCurrentActor } from "@/lib/rbac";
import {
  getRecommendedProblems,
  listProblemsForCatalog,
} from "@/lib/problems-service";
import { ProblemCatalogClient } from "@/components/problems/ProblemCatalogClient";

export const metadata: Metadata = {
  title: "Problems",
};

export const dynamic = "force-dynamic";

export default async function ProblemsPage() {
  const actor = await getCurrentActor();
  const [catalog, recommendations] = await Promise.all([
    listProblemsForCatalog({ userId: actor?.id, page: 1, pageSize: 20 }),
    getRecommendedProblems(actor?.id),
  ]);

  return (
    <ProblemCatalogClient
      initialItems={catalog.items}
      initialTotal={catalog.total}
      initialTotalPages={catalog.totalPages}
      initialRecommendations={recommendations}
      isAuthenticated={Boolean(actor)}
    />
  );
}
