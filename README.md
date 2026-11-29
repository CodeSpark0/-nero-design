# NERO Design Company

A Russian-language landing page for NERO Design Company, an interior design and architecture studio in Astana, Kazakhstan. Visitors can browse the studio's portfolio, estimate project costs, and submit a contact form.

**Live demo on Vercel** · [nero-design.vercel.app](https://nero-design.vercel.app)

## Features

- Muted, looping hero video with a poster image.
- Six residential and commercial projects with category filters, horizontal scroll-snap galleries, slide counters, and a full-screen photo lightbox. Additional slides load as visitors browse.
- Live cost estimates in Kazakhstani tenge (₸) for areas from 30 to 250 m². The calculator can pass the selected area and package to the contact form.
- Native FAQ accordion built with `<details>` and `<summary>`.
- Contact form with server-side validation, lead storage in Supabase PostgreSQL, and a `NERO-...` request ID returned after a successful insert.
- Static portfolio fallback for direct `file://` previews or when the projects API is unavailable.
- Keyboard-focusable galleries, visible focus indicators, reduced-motion support, and asynchronous image decoding with explicit image dimensions.

## Tech stack

HTML5, CSS3, and vanilla JavaScript on the frontend. The backend uses zero-dependency Node.js serverless API functions on Vercel and PostgreSQL on Supabase for lead storage.

## Project structure

```text
.
├── README.md
├── index.html
├── api/
│   ├── contact.js
│   └── projects.js
├── css/
│   └── style.css
├── js/
│   └── script.js
├── images/           # Portfolio photos and logo
└── VIDEO/
    └── VIDEO_1.mp4
```

## API endpoints

### `GET /api/projects`

Returns the six projects as a JSON array. Each item includes the area in square meters, a `residential` or `commercial` category, and an ordered list of relative image paths. The request takes no parameters.

| Status | Response | Headers |
| --- | --- | --- |
| `200 OK` | Array of six project objects | `Cache-Control: public, max-age=60, s-maxage=300` |
| `405 Method Not Allowed` | JSON object with an `error` message | `Allow: GET`, `Cache-Control: no-store` |

**Example `200` response excerpt**

```json
[
  {
    "id": 1,
    "title": "Квартира",
    "location": "Астана",
    "area": 110,
    "category": "residential",
    "description": "Кухня и гостиная образуют общее пространство. Круглый стол у окна выделяет обеденную зону.",
    "images": [
      "images/Appartement_1.jpg",
      "images/Appartement_2.jpg",
      "images/Appartement_3.jpg",
      "images/Appartement_4.jpg",
      "images/Appartement_5.jpg"
    ]
  }
]
```

### `POST /api/contact`

Send a JSON object with `Content-Type: application/json`. The API validates the request, generates a `NERO-...` request ID, and inserts the lead into `public.leads` through the Supabase Data API. It returns a receipt once the insert succeeds.

```json
{
  "name": "Aida",
  "phone": "+7 700 000 00 00",
  "area": 75,
  "package": "full"
}
```

| Field | Validation |
| --- | --- |
| `name` | Required string with 2–80 characters after trimming. |
| `phone` | Required string with at least 10 digits. Supports a leading `+`, spaces, parentheses, periods, and hyphens. |
| `area` | Optional finite positive number in square meters. Accepts a JSON number or decimal string. Omit it or send `""` to leave it blank. |
| `package` | Optional. Accepted values are `""`, `"layout"`, `"full"`, and `"turnkey"`. |

Every response sets `Cache-Control: no-store`.

| Status | Response |
| --- | --- |
| `200 OK` | Receipt with `success`, `requestId`, `message`, and an ISO 8601 `receivedAt` timestamp. |
| `400 Bad Request` | `success: false` with an `errors` array for malformed JSON, a non-object body, or invalid fields. |
| `405 Method Not Allowed` | `success: false` with an `errors` array and the `Allow: POST` header. |
| `500 Internal Server Error` | `success: false` with an `errors` array if Supabase configuration is missing or the insert fails. |

**Example `200` response**

```json
{
  "success": true,
  "requestId": "NERO-4A2B9C1D0E7F",
  "message": "Заявка принята. Спасибо за обращение!",
  "receivedAt": "2026-11-28T12:00:00.000Z"
}
```

**Example `400` response**

```json
{
  "success": false,
  "errors": ["Введите имя длиной от 2 до 80 символов."]
}
```

## Supabase setup

Run this SQL in the Supabase SQL Editor when setting up a new database. The contact endpoint uses the backend `service_role` to insert leads. [Supabase Data API access controls](https://supabase.com/docs/guides/api/securing-your-api)

```sql
begin;

create table public.leads (
  id bigint generated always as identity primary key,
  request_id text not null unique,
  name text not null,
  phone text not null,
  area numeric,
  package text not null default '',
  created_at timestamptz not null default now()
);

alter table public.leads enable row level security;

revoke all privileges on table public.leads from public, anon, authenticated;
revoke all privileges on sequence public.leads_id_seq from public, anon, authenticated;

grant usage on schema public to service_role;
grant insert, select on table public.leads to service_role;
grant usage, select on sequence public.leads_id_seq to service_role;

commit;
```

## Vercel environment variables

Add both variables in **Project Settings → Environment Variables**. Set them for **Production** and for any **Development** or **Preview** environment that will accept form submissions. Keep the key in server-side environment variables. [Vercel environment variables](https://vercel.com/docs/environment-variables) · [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Base project URL such as `https://<project-ref>.supabase.co`, without `/rest/v1`. The endpoint appends `/rest/v1/leads`. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server-side secret key (`sb_secret_...`) or legacy `service_role` key. |

## Running locally and deploying

**Static preview.** Open `index.html` directly in a browser. The portfolio, galleries, filters, calculator, and FAQ run from local files. The contact form requires the API runtime to submit.

**Local API preview.** From the repository root, link the checkout and start the dev server. `vercel dev` loads the project's Development environment variables. Open the local URL printed by the CLI. [Vercel dev documentation](https://vercel.com/docs/cli/dev)

```bash
vercel link
vercel dev
```

**Deployment.** Import the repository into Vercel with the repository root as the project root and **Other** as the framework preset. Enable the Build Command override and leave it empty. Set the Production environment variables, then push to the connected production branch or run `vercel deploy --prod` from the linked checkout. The live deployment is at [nero-design.vercel.app](https://nero-design.vercel.app). [Vercel build settings](https://vercel.com/docs/builds/configure-a-build#skip-build-step)
