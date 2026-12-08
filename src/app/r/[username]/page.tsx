import { connection } from "next/server";
import { Suspense } from "react";
import { getPublicMenu } from "@/lib/firebase-server";
import { MenuNotFound, MenuSkeleton, MenuView } from "./MenuView";

// The page shell and skeleton are static; the menu itself is read fresh on every scan,
// so price and "sold out" changes show up immediately.
export default function Page(props: PageProps<"/r/[username]">) {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <Menu {...props} />
    </Suspense>
  );
}

async function Menu({ params, searchParams }: PageProps<"/r/[username]">) {
  const { username } = await params;
  const sp = await searchParams;
  const table = typeof sp.t === "string" ? sp.t.trim().slice(0, 40) || undefined : undefined;
  const preview = sp.preview === "1";

  // The Firebase SDK reads the clock internally, so only talk to it at real request time.
  await connection();
  const data = await getPublicMenu(username.toLowerCase());
  if (!data) return <MenuNotFound />;

  return (
    <>
      <title>{data.restaurant.name}</title>
      <MenuView restaurant={data.restaurant} items={data.items} table={table} preview={preview} />
    </>
  );
}
