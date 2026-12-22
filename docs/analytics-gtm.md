# GA4 through Google Tag Manager

The website loads GTM container `GTM-TJ24PFTG` (env `NEXT_PUBLIC_GTM_ID`, set at
build time). On 22 Dec 2026 the published container was **version 1 with no tags**,
so GTM loaded but sent nothing to GA4. The site now pushes the events below into
`window.dataLayer`; GTM has to forward them to GA4.

## Events the site sends

| Event (Custom Event name) | When | Parameters |
|---|---|---|
| `page_view` | every page, including in-app navigation (first page too) | `page_path`, `page_location`, `page_title` |
| `user_state` | on load and after login/logout | `user_type` (`guest` / `user` / `counselor` / `admin`), `user_id` (internal id) |
| `sign_up` | registration completed (OTP verified) | `method` = `otp`, `via` = `email` / `phone`, `page_path` |
| `login` | login completed | `method`, `via`, `page_path` |
| `generate_lead` | enquiry / callback / counselling form sent | `form_name`, `page_path` |
| `click_whatsapp`, `click_call` | floating buttons | `button_name` |

No name, email or phone number is ever put in these events.

## GTM setup (one time, about 5 minutes)

The file [gtm-container-ga4.json](gtm-container-ga4.json) contains everything below, ready to import.

1. **Get your GA4 Measurement ID**: analytics.google.com → Admin → Data streams → your web
   stream → copy the ID that starts with `G-`. (No GA4 property yet? Admin → Create → Property,
   then add a Web data stream for https://careervidya.in.)
2. **Import**: tagmanager.google.com → container `GTM-TJ24PFTG` → Admin → **Import Container** →
   choose `gtm-container-ga4.json` → workspace: Existing (Default Workspace) → **Merge** →
   **Rename conflicting** → Confirm.
3. **Set the ID**: Variables → **GA4 Measurement ID** → replace `G-XXXXXXXXXX` with your ID → Save.
4. **Test**: click **Preview**, open https://careervidya.in in the Tag Assistant window and check:
   - "GA4 - Google tag" fires on *Initialization*;
   - "GA4 - page_view" fires on every page, including after clicking links;
   - log in / send an enquiry → "GA4 - key events" fires with `login` / `generate_lead`.
   In GA4 → Reports → **Realtime** you should see yourself within a minute.
5. **Publish**: Submit → version name "GA4 tags" → Publish.
6. **GA4 settings** (Admin):
   - Events → mark `sign_up` and `generate_lead` as **key events** (conversions).
   - Data streams → web stream → Enhanced measurement → ⚙ → turn **off**
     "Page changes based on browser history events" (the site already sends these; leaving it on counts pages twice).
   - Custom definitions → Create custom dimensions (Event scope) for `via`, `form_name`, `user_type` if you want them in reports.

What the import creates:

| Item | Type | Fires on |
|---|---|---|
| GA4 - Google tag | Google tag, `send_page_view=false`, `user_id` | Initialization – All Pages |
| GA4 - page_view | GA4 event `page_view` | Custom Event `page_view` |
| GA4 - key events | GA4 event `{{Event}}` | Custom Event `sign_up|login|generate_lead|click_whatsapp|click_call` |
| GA4 Measurement ID | Constant | — |
| DLV - page_path … DLV - button_name | Data Layer Variables | — |

## Do not double count

Load GA4 **either** through GTM (above) **or** directly with `NEXT_PUBLIC_GA_ID`,
never both. Leave `NEXT_PUBLIC_GA_ID` empty when the GA4 tag lives in GTM.

## Where the code is

- `careervidyanext/src/lib/gtm.js` — `gtmEvent()`, `gtm.signUp()`, `gtm.login()`, `gtm.lead()` …
- `careervidyanext/src/components/analytics/GtmRouteTracker.jsx` — page views + user state
- `careervidyanext/src/app/layout.js` — loads GTM (and GA4 only if `NEXT_PUBLIC_GA_ID` is set)
