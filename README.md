# MenuQR

Restaurant menus with QR codes, in Amharic and English. Built with Next.js and Firebase.

- Restaurants register (name, description, location, optional phone, username, password).
- You approve them in the admin dashboard.
- Approved restaurants add dishes with photos and prices, and create QR codes (saved in their account).
- Guests scan a QR code and see the menu at `/r/<username>`.
- Admins upload public food photos. Restaurants search the library and reuse a photo.

## 1. Firebase setup (about 10 minutes)

1. Create a project at https://console.firebase.google.com.
2. **Authentication** → Sign-in method → turn on **Email/Password**.
   (Usernames are turned into emails like `name@users.menuqr.app` behind the scenes.)
3. **Firestore Database** → Create database (production mode).
4. **Firestore → Rules** → paste the contents of `firestore.rules` → Publish.
5. **Project settings → General → Your apps** → add a **Web app** and copy the config.
6. Copy `.env.local.example` to `.env.local` and fill in the four values.

No Firebase Storage is needed. Photos are resized in the browser and stored inside Firestore, so the free plan is enough.

## 2. Make yourself the admin

1. Run the app and register an account at `/register` (use a username like `owner`).
2. Firebase console → Authentication → Users → copy that user's **User UID**.
3. Firestore → Start collection `admins` → Document ID = the UID → add any field, e.g. `role: "admin"`.
4. Log in again. You go to `/admin` instead of `/dashboard`.

The leftover restaurant record for that account is harmless; delete it in the console if you like.

## 3. Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Set `NEXT_PUBLIC_SITE_URL` to your real domain before printing QR codes, so they never point at localhost.

## How it works

| Who | Where | What |
| --- | --- | --- |
| Anyone | `/` | Landing page |
| Anyone | `/r/<username>` | Public menu: search, categories, photos, call and map buttons |
| Restaurant | `/dashboard` | Dishes, categories, sold-out switch, library photo picker |
| Restaurant | `/dashboard/qr` | Create QR codes per table, download a printable card |
| Restaurant | `/dashboard/settings` | Edit restaurant details |
| Admin | `/admin` | Approve, suspend and search restaurants |
| Admin | `/admin/library` | Upload and manage the public food photos |

The language button (English / አማርኛ) is on every page. Dish names, descriptions and categories can be entered in both languages; if one is missing, the other is shown.

## Deploy

Deploy to Vercel or Firebase App Hosting. Add the same environment variables there. The Firestore rules in `firestore.rules` are what keep data safe, so publish them.

## Forgotten passwords (free)

Restaurants have no real email, so an admin resets passwords: in `/admin`, tap **Reset password** on the
restaurant, copy the generated password and tell it to them. This uses a small server route and Firebase's
Admin SDK, which are free (no Blaze plan, no Cloud Functions). To turn it on:

1. Firebase console → Project settings → **Service accounts** → **Generate new private key** (downloads a JSON file).
2. Put the whole JSON, on one line, in `FIREBASE_SERVICE_ACCOUNT` in `.env.local` (and in your host's
   environment settings, for example Vercel → Settings → Environment Variables).
3. Keep that file private. It has full access to your project. Never commit it or share it.

## Find food (public search)

`/explore` lists approved restaurants. When a guest types a dish, it shows matching dishes from every
restaurant, lowest price first, with the cheapest one marked. Guests can also sort by nearest, filter
fasting / vegetarian / spicy, hide sold-out dishes, and tap **Directions** or **Call** on any result.

- Prices are only compared within one currency.
- Results are built from one query for all approved restaurants and one for all dishes (without the big
  photos), cached for a few minutes. This is fine for hundreds of restaurants. If you grow to thousands,
  move the search to Algolia, Typesense or a Cloud Function that keeps a small search index.
- Dishes need a small preview photo to show in results. New uploads get one automatically.

## Location auto-fill

At registration and in **Restaurant → settings**, **Use my current location** fills the address and saves
the exact spot. Maps buttons then open that exact point. The address text comes from OpenStreetMap's free
service; it is always editable. Only restaurants (not guests) have their coordinates stored. A guest's
position for "Nearest" stays in the page address and is never saved.

## Scan counts

**QR codes** page shows total scans and a count per table label. A scan counts once per guest visit, and
opening the menu from the dashboard doesn't count.

## After updating the code, publish `firestore.rules` again

New rules cover scan counters, the public dish search, and saved coordinates.

## Next steps (not built yet)

- Orders, reviews, opening hours.
