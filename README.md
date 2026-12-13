# SS Clothing

Android-first clothing storefront built with Expo, React Native, Expo Router, NativeWind, Reanimated, and Zustand.

The web interface uses the supplied editorial regular and medium fonts throughout. Native builds retain the bundled Geist and Lastik font fallback. The website uses a shared white, black, gray, and muted gold palette across shopping and seller screens.

## Run locally

```bash
npm ci
npm run api
# in a second terminal
npm start
```

To view the Android-sized storefront on the laptop, run `npm run web -- --port 8083` in another terminal and open `http://localhost:8083`. Keep the API terminal open for seller products.

For a mobile browser on the same Wi-Fi, open `http://YOUR_COMPUTER_IP:8083`. The site connects to the local API at `http://YOUR_COMPUTER_IP:4000`, so keep both servers running. On Vercel, the web app connects to its own HTTPS `/api` function.

The API creates `server/private/setup-key.txt` on first start. Open **Account → Seller studio**, enter that key, and create the only seller account with a password of at least 12 characters. The seller can upload photos, publish new products, and edit or remove all starter products too. Price, original price, delivery charge, and 3-day return availability are editable per product. The laptop browser keeps the seller session in that tab; Android uses SecureStore.

For Expo Go on a phone, connect the phone and computer to the same network. If Expo cannot determine the local API address, put `EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_IP:4000` in an ignored `.env.local` file and reload Expo Go. For a production native build, set `EXPO_PUBLIC_API_URL=https://YOUR-VERCEL-DOMAIN/api` before building it.

## Deploy on Vercel

The production API is `api/index.mjs`. It stores seller credentials and products in Neon Postgres, and uploads product photos to a **public** Vercel Blob store. The local `npm run api` server keeps file storage for development only.

The variable template is `.env.example`; the local `.env.local` file is ignored by Git. The Production variables belong in Vercel **Settings → Environment Variables**, not in the Git repository:

| Variable | Where to get it | Needed in Vercel Production |
| --- | --- | --- |
| `DATABASE_URL` | Neon connection in Vercel Storage; injected automatically | Yes |
| `BLOB_READ_WRITE_TOKEN` | Select **Add a read-write token env var** when connecting the public Blob store | Yes for local migration; production upload can also use the connected store's OIDC credentials |
| `SS_SETUP_KEY` | Generate a private random key of at least 32 characters | Yes, to claim a new seller account |
| `SS_SIGNING_KEY` | Generate a second, different random key of at least 32 characters | Yes, for seller sessions |
| `EXPO_PUBLIC_API_URL` | Your HTTPS site URL with `/api` appended | Native production build only; hosted web uses its own `/api` |

`SS_LIVE_API_URL`, `SS_SELLER_EMAIL`, and `SS_SELLER_PASSWORD` are **local test inputs only**. Put them in ignored `.env.local` after pulling the Vercel environment; do not add the seller password to Vercel settings. For example, `SS_LIVE_API_URL=https://YOUR-VERCEL-DOMAIN`. Run `npm run test:live` after deployment and migration. It logs in, uploads one temporary photo, then creates, reads, updates, and deletes a temporary product while checking the buyer catalog. It removes the temporary product and attempts to remove the photo.

Run `npm run keys:local` to fill empty `SS_SETUP_KEY` and `SS_SIGNING_KEY` values in `.env.local` without printing them. Copy those two values into Vercel Production settings before pulling the project environment back to `.env.local`. Never paste the keys into chat or commit either `.env` or `.env.local`.

1. In the Vercel project's **Storage** tab, connect a Neon Postgres database to **Production**. The integration must provide `DATABASE_URL`.
2. In the same tab, create a **public** Blob store and connect it to Production. Select **Add a read-write token env var** so the local migration and live check can upload and clean up photos.
3. In **Settings → Environment Variables**, add `SS_SETUP_KEY` (a private, random key of at least 32 characters) and `SS_SIGNING_KEY` (a different random key of at least 32 characters) for Production. Never put either key in source code or an `EXPO_PUBLIC_` variable. Remove any old `EXPO_PUBLIC_API_URL` value that points at `localhost` or a laptop; the hosted web app automatically uses its own `/api` endpoint.
4. Deploy the code. Check `https://YOUR-VERCEL-DOMAIN/api/health`; it must return `{"ok":true}`. Then open Seller studio and claim the account with `SS_SETUP_KEY` if there is no existing seller to migrate.
5. To keep an existing local seller and products, migrate **before creating a new online seller account**. Run `vercel env pull .env.local --environment production`, add a new `SS_NEW_SELLER_PASSWORD` to ignored `.env.local`, then run `npm run migrate:cloud`. This uploads local photos and products and stores a hash of the new seller password in Neon. Set `SS_SELLER_PASSWORD` to that same new password for the live test. The migration refuses a different online seller account and records completion to prevent accidental reruns. `.env.local` stays ignored by Git.

Vercel Functions have a default 4.5 MB request limit. Seller studio compresses selected photos and the API accepts images up to 3 MB so the base64 upload stays below that limit. Buyer and seller phones read the same Neon catalog after deployment.

## Storefront

- First-visit, three-screen onboarding and an editorial mobile storefront with collection photography, clear hierarchy, and understated motion.
- Shop by Girls, Women, Men, Boys, or Kids. Starter products now cover Girls, Women, Men, and Kids. Prices and delivery charges are displayed in Indian rupees.
- Search, category filtering, sorting, saved pieces, product galleries, size and colour selection.
- Bag with quantity controls, swipe removal, delivery choices, promo codes (`SS15`, `FIRSTEDIT`, `FREESHIP`), and a WhatsApp order button.
- The seller sets each product's description and delivery charge. Product pages show the 3-day return window. Buy now opens a prefilled WhatsApp message to +91 79993 31647 with the selected product, size, colour, price, delivery charge, and total. The buyer taps Send in WhatsApp.
- The first listed size uses the seller's base price. The next size adds ₹10, and each following size adds ₹20. Buyers see the exact price for every size before adding it to the bag or opening WhatsApp.
- Product sharing opens Android's share sheet. Catalog cards lead to size and colour selection before an item is added.
- The order review screen shows the selected items and estimated total, then opens a prefilled WhatsApp message. Payment and order confirmation happen directly with the seller. The app does not collect card details or claim an order was paid.
- Local bag and saved pieces persist with AsyncStorage.
- One seller account is enforced by the API. Passwords are hashed on the server, seller actions require a signed session, and the app keeps that session in SecureStore. Production account records and products are stored in Neon and product photos in Vercel Blob. Local development files remain under ignored `server/private/`.
- Seller studio supports photo upload, product creation, editing and removal, featured placement, prices, delivery charges, returns, department sizes, and up to eight colour variants. WhatsApp conversations are handled by the seller; the app does not automatically record or fulfil those orders.

Starter product photography loads from Unsplash and requires a network connection. Starter images, descriptions, prices, and shipping thresholds are illustrative demonstration data; the seller can replace or edit those listings.
