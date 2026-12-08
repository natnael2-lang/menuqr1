import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { loadIndex, searchIndex, type ExploreResult, type Index } from "@/lib/explore";
import { TAGS, type Tag } from "@/lib/types";
import { ExploreSkeleton, ExploreView, type ViewParams } from "./ExploreView";

export const metadata: Metadata = {
  title: "Find food",
  description: "Search dishes and restaurants, and see who sells it for less. / ምግብ ይፈልጉ፤ ማን በርካሽ እንደሚሸጥ ይመልከቱ።",
};

// The page shell is static; results are computed per request from a cached index.
export default function Page(props: PageProps<"/explore">) {
  return (
    <Suspense fallback={<ExploreSkeleton />}>
      <Results {...props} />
    </Suspense>
  );
}

/** Reading every restaurant and dish is the expensive part, so share it for a few minutes. */
async function getIndex(): Promise<Index> {
  "use cache";
  cacheLife("minutes");
  return loadIndex();
}

const num = (v: string | string[] | undefined, min: number, max: number) => {
  const n = typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
};

async function Results({ searchParams }: PageProps<"/explore">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const tags = (typeof sp.tags === "string" ? sp.tags.split(",") : []).filter((t): t is Tag =>
    (TAGS as readonly string[]).includes(t),
  );
  const lat = num(sp.lat, -90, 90);
  const lng = num(sp.lng, -180, 180);
  const located = lat !== undefined && lng !== undefined;

  const params: ViewParams = {
    q,
    tags,
    hideSold: sp.hide === "1",
    minPrice: num(sp.min, 0, 10_000_000),
    maxPrice: num(sp.max, 0, 10_000_000),
    sort: sp.sort === "near" && located ? "near" : "price",
    lat: located ? lat : undefined,
    lng: located ? lng : undefined,
  };

  let result: ExploreResult | null = null;
  try {
    result = searchIndex(await getIndex(), params);
  } catch {
    result = null;
  }

  return <ExploreView params={params} result={result} />;
}
