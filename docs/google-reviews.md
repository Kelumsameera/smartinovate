# Google reviews

The site shows Google reviews **only through Google's official Places API (New)**. It never scrapes Google Maps,
never copies reviews into the database, and never mixes Google ratings with website reviews.

## Setup

1. In Google Cloud (the same project as OAuth is fine): **APIs & Services → Library → Places API (New) → Enable**.
   Billing must be enabled on the project; Place Details requests are billed per Google's current pricing.
2. **Credentials → Create credentials → API key**. Restrict it:
   - *API restrictions*: Places API (New) only.
   - *Application restrictions*: none or IP addresses (the key is used only by the server, never sent to browsers).
3. Find the business **Place ID** with Google's Place ID Finder
   (<https://developers.google.com/maps/documentation/places/web-service/place-id>).
4. Set `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID` on the server and redeploy.
5. Check **Admin → Integrations** (shows *Configured*) and **Admin → Reviews** (shows the Google rating and reviews).
   The integration can be switched off there without removing the variables.

## What is shown

- Google's rating, total review count and up to **five** reviews chosen by Google (an API limit), each with the
  author name, photo and link as Google requires, plus “Reviews from Google” attribution and links to see all reviews
  and to write a Google review.
- Data is requested live (`cache: no-store`) because Google Maps Platform terms restrict storing review content.
- If the API fails or is not configured, the Google block is simply hidden; the rest of the page works.

## Google Business Profile API

Replying to Google reviews and reading *all* reviews requires the Google Business Profile API, which needs Google's
approval for the account. It is **not** integrated. Reply to Google reviews in Google Business Profile itself.
