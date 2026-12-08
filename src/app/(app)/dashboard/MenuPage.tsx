
"use client";

import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";

import { Pencil, Plus, Trash2 } from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import { CategoryManager } from "@/components/dashboard/CategoryManager";
import { DishForm } from "@/components/dashboard/DishForm";
import { Plate } from "@/components/Plate";

import {
  Button,
  IconButton,
  Modal,
  Switch,
  TagChip,
} from "@/components/ui";

import { useAuth } from "@/lib/auth-context";
import { db } from "@/lib/firebase";
import { formatPrice } from "@/lib/format";
import { useT } from "@/lib/i18n";

import type { MenuItem } from "@/lib/types";

export default function MenuPage() {
  const router = useRouter();

  const {
    user,
    restaurant,
    isAdmin,
    loading,
    authError,
  } = useAuth();

  const { t, lang, pick } = useT();

  const uid = restaurant?.uid;

  const [items, setItems] = useState<MenuItem[] | null>(null);

  const [editing, setEditing] = useState<MenuItem | "new" | null>(
    null
  );

  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Authentication and role-based navigation
  useEffect(() => {
    if (loading) return;

    if (authError) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (isAdmin) {
      router.replace("/admin");
      return;
    }

    if (!restaurant) {
      return;
    }

    if (restaurant.status === "pending") {
      router.replace("/pending");
      return;
    }

    if (restaurant.status === "suspended") {
      router.replace("/suspended");
      return;
    }

    if (restaurant.status !== "approved") {
      console.error(
        "Unexpected restaurant status:",
        restaurant.status
      );
    }
  }, [
    loading,
    authError,
    user,
    isAdmin,
    restaurant,
    router,
  ]);

  // Listen for menu changes in Firestore
  useEffect(() => {
    if (
      loading ||
      authError ||
      !user ||
      isAdmin ||
      !restaurant ||
      restaurant.status !== "approved" ||
      !uid
    ) {
      setItems(null);
      return;
    }

    setItems(null);
    setError(null);

    const menuRef = collection(
      db(),
      "restaurants",
      uid,
      "menu"
    );

    const unsubscribe = onSnapshot(
      menuRef,
      (snap) => {
        const menuItems = snap.docs.map((d) => ({
          ...(d.data() as Omit<MenuItem, "id">),
          id: d.id,
        })) as MenuItem[];

        setItems(menuItems);
        setError(null);
      },
      (err) => {
        console.error("Menu loading error:", err);

        setItems([]);
        setError(
          "Unable to load menu. Please check your connection or permissions."
        );
      }
    );

    return () => unsubscribe();
  }, [
    loading,
    authError,
    user,
    isAdmin,
    restaurant,
    uid,
  ]);

  // Organize dishes by category
  const groups = useMemo(() => {
    if (!restaurant || !items) return [];

    const byCat = (id: string) =>
      items
        .filter((item) => item.categoryId === id)
        .sort(
          (a, b) =>
            (a.createdAt ?? 0) - (b.createdAt ?? 0)
        );

    const known = new Set(
      restaurant.categories.map((category) => category.id)
    );

    const result = restaurant.categories.map((category) => ({
      id: category.id,
      title: pick(category.name, category.nameAm),
      items: byCat(category.id),
    }));

    const orphans = items.filter(
      (item) => !known.has(item.categoryId)
    );

    if (orphans.length > 0) {
      result.push({
        id: "other",
        title: t("otherCategory"),
        items: orphans,
      });
    }

    return result.filter(
      (group) => group.items.length > 0
    );
  }, [restaurant, items, lang, pick, t]);

  // Authentication loading
  if (loading) {
    return (
      <div className="py-16 text-center text-muted">
        Checking your account...
      </div>
    );
  }

  // Authentication verification error
  if (authError) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <h2 className="font-semibold text-red-700">
          Authentication error
        </h2>

        <p className="mt-2 text-sm text-red-600">
          {authError}
        </p>

        <Button
          variant="outline"
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Retry
        </Button>
      </div>
    );
  }

  // Unauthenticated, admin, or non-approved restaurant
  if (
    !user ||
    isAdmin ||
    !restaurant ||
    restaurant.status !== "approved"
  ) {
    return (
      <div className="py-16 text-center text-muted">
        Redirecting...
      </div>
    );
  }

  const usedIds = new Set(
    (items ?? []).map((item) => item.categoryId)
  );

  const itemRef = (id: string) =>
    doc(db(), "restaurants", uid!, "menu", id);

  // Display menu loading errors
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-semibold text-red-700">
          {error}
        </p>

        <Button
          variant="outline"
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div>
      {/* Menu heading */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">
            {t("menuTitle")}
          </h1>

          {items !== null && (
            <p className="mt-1 text-muted">
              {t("dishCount", { n: items.length })}
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setCategoriesOpen(true)}
          >
            {t("manageCategories")}
          </Button>

          <Button
            variant="turmeric"
            onClick={() => setEditing("new")}
          >
            <Plus size={18} aria-hidden="true" />
            {t("addDish")}
          </Button>
        </div>
      </div>

      {/* Loading */}
      {items === null ? (
        <p className="mt-16 text-center text-muted">
          {t("loading")}
        </p>
      ) : items.length === 0 ? (
        /* Empty menu */
        <div className="mt-12 rounded-3xl border-2 border-dashed border-mist px-6 py-16 text-center">
          <p className="mx-auto max-w-sm text-muted">
            {t("emptyMenu")}
          </p>

          <Button
            variant="turmeric"
            className="mt-6"
            onClick={() => setEditing("new")}
          >
            <Plus size={18} aria-hidden="true" />
            {t("addDish")}
          </Button>
        </div>
      ) : (
        /* Menu categories and dishes */
        <div className="mt-8 space-y-10">
          {groups.map((group) => (
            <section key={group.id}>
              <h2 className="mb-3 font-display text-xl">
                {group.title}
              </h2>

              <ul className="space-y-3">
                {group.items.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-center gap-3 rounded-2xl border border-mist bg-white p-3 pr-2 sm:gap-4 ${
                      item.available ? "" : "opacity-70"
                    }`}
                  >
                    <Plate
                      src={item.image || undefined}
                      className="size-16"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {pick(item.name, item.nameAm)}
                      </p>

                      <p className="text-sm font-semibold text-leaf">
                        {formatPrice(
                          item.price,
                          restaurant.currency,
                          lang
                        )}
                      </p>

                      {item.tags?.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {item.tags.map((tag) => (
                            <TagChip
                              key={tag}
                              tag={tag}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Switch
                        checked={item.available}
                        label={
                          item.available
                            ? t("available")
                            : t("soldOut")
                        }
                        onChange={async (next) => {
                          try {
                            await updateDoc(
                              itemRef(item.id),
                              { available: next }
                            );
                          } catch (err) {
                            console.error(
                              "Availability update failed:",
                              err
                            );

                            alert(
                              "Could not update dish availability."
                            );
                          }
                        }}
                      />

                      <IconButton
                        label={t("edit")}
                        onClick={() => setEditing(item)}
                      >
                        <Pencil size={18} />
                      </IconButton>

                      <IconButton
                        label={t("delete")}
                        onClick={async () => {
                          if (
                            !confirm(t("confirmDeleteDish"))
                          ) {
                            return;
                          }

                          try {
                            await deleteDoc(
                              itemRef(item.id)
                            );
                          } catch (err) {
                            console.error(
                              "Dish deletion failed:",
                              err
                            );

                            alert(
                              "Could not delete this dish."
                            );
                          }
                        }}
                      >
                        <Trash2 size={18} />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Add and edit dish modal */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={
          editing && editing !== "new"
            ? t("editDish")
            : t("addDish")
        }
      >
        {editing !== null && (
          <DishForm
            restaurant={restaurant}
            item={
              editing === "new"
                ? undefined
                : editing
            }
            onClose={() => setEditing(null)}
          />
        )}
      </Modal>

      {/* Category manager */}
      <Modal
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        title={t("categories")}
      >
        <CategoryManager
          restaurant={restaurant}
          usedIds={usedIds}
          onClose={() => setCategoriesOpen(false)}
        />
      </Modal>
    </div>
  );
}
