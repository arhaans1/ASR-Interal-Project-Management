# ASR Media Pro - Project Management

A clean, minimal single-page project management application for ASR Media Pro's internal use.

## Features

- **Client Management**: Add, edit, and organize clients
- **Status Tracking**: Track client status (Onboarding, In-Process, On-Hold, Ads Launched, Closed)
- **Task Management**: Create categories and tasks with checkbox completion
- **Important Links**: Store important links that are automatically clickable
- **Notes**: Simple text notes for each client
- **Clone Functionality**: Clone clients with all their tasks and data
- **Active/Inactive Sections**: Automatically organize clients by status

## Logins

One login page, three kinds of account:

| Account | Created in | Lands on | Sees |
| --- | --- | --- | --- |
| Admin | Team Settings › Manage Team | `/` | Everything: every client card, every team member's task board, users and settings |
| Team member | Team Settings › Manage Team | `/` | Client cards, and only their own task board under **My Tasks** |
| Operator (a tick box on either of the above) | Team Settings › Manage Team | `/operator` | Also gets the "My clients" workspace: a left panel of their assigned clients (like the team sidebar), an Overview with totals, and each client's road-to-launch card and pending tasks in the centre |
| Client | The client card (username + password) | `/portal/<id>`, after signing in at `/client-login` | Their onboarding, then their project dashboard |

Every client uses the same address, `/client-login`, and lands on their own portal. **Share Portal** on a client card copies that address.

Only admins can manage users. **My Tasks** opens the Team Members card whose name matches the person's username. Team members cannot open each other's cards: the server leaves them out of everything it sends.

### Sidebar sections

Admins choose which sections show in the sidebar, their order, and can add new ones, in Team Settings › Sidebar. Hiding a section keeps its cards. Active, Launched, Team Members and Archived can be hidden but not removed. Needs `supabase-migration-workspace-settings.sql`.

### Welcome walkthrough

The first time a client signs in, a full-screen animated walkthrough plays (about 100 seconds): what they need to do, what we build, and the timeline. They cannot move on until it has played through; that ticks "Watch the welcome walkthrough" and unlocks the other onboarding steps. It can be replayed from the onboarding page.

The scenes and captions are in `src/lib/walkthrough.ts`. To add a voiceover, record one MP3 per scene and put them in `public/onboarding/voiceover/` as described in `docs/welcome-walkthrough-script.md`.

### Task board

One column in project order. The phase in hand is open at the top, later phases wait closed below it, and finished phases turn green and move to **Completed** at the bottom. The **All / ASR / Client** switch shows either side's tasks with the number still pending. On cards made from a funnel template, phases after the one in hand are locked until it is complete.

### Security

- Passwords are stored hashed (scrypt). Older plain-text passwords are replaced with a hash the first time that person signs in. Stored passwords are never shown again; type a new one to change it.
- The browser never talks to the database directly. The team workspace reads and writes through `/api/db`, which checks the signed-in team session and then uses the service role key on the server. `SUPABASE_SERVICE_ROLE_KEY` must be set.
- After that version is live, run `supabase-migration-lockdown.sql`. It switches on row level security with no public policies, so the anon key inside the website can no longer read or change any table.
- Clients stay signed in on their device: their login lasts about 400 days (the longest browsers allow) and renews itself, at most once a day, whenever they open the portal. They only sign in again if they sign out, clear their browser or use another device. Team logins last 7 days.
- The login cookie is signed with `SESSION_SECRET`, so it cannot be edited or forged. Set `SESSION_SECRET` to a long random string in the server environment. If it is missing, `SUPABASE_SERVICE_ROLE_KEY` is used to sign instead; if both are missing, nobody can sign in.

## Client onboarding and funnel types

- A client card has a **funnel type** (VSL, Webinar or CAM), an **operator** (and, optionally, a **second operator** who works on it with them: it shows on both operators' "My clients" dashboards), and three links shown in the portal: Drive folder, Start Here video and On-Boarding Worksheet.
- Picking a funnel type pre-lists tasks on the card. CAM lists the full set from the On-Boarding Worksheet's "Total Deliverables". VSL and Webinar list the client onboarding steps plus their own deliverables. Templates live in `src/lib/funnelTemplates.ts`.
- Every task is done by the **team** or by the **client**. Use the person-with-tick icon on a task to switch it. Client tasks marked "Onboarding" must all be ticked before the client's dashboard opens.
- The client ticks their tasks in the portal. It is the same task row the team sees, so the tick shows on the team board and in the operator workspace within about 15 seconds.

## Timelines and client approval

Phases can carry a due date that is counted in business days (Saturdays and Sundays skipped) from a point in the project. On the CAM template:

1. **Research & Strategy** is due 3 business days after the client finishes onboarding, and the course outline is submitted for approval in that same window.
2. Once the outline is submitted, the project shows **Pending client approval** until "Review and approve the course outline" is ticked (by the client in their portal, or by the team on their behalf).
3. **Course Creation, Copy & Creatives and Build & Setup** are due 5 business days after that approval. Recording & Launch waits on the client's recordings and has no date.

Dates are worked out from when things were actually ticked, so they move with the client. VSL and Webinar follow the same rules: copy and script due 3 business days after onboarding, a client approval step, then ad creatives and the funnel build due 5 business days after approval.

## Road to launch

The client portal's Delivery tab, and Active client cards on the team page, open with a road-to-launch card: Onboarding → Welcome call → Stage 1, 2, 3… (one per project phase) → the client's approval → Ads go live. The line fills in as milestones are done, "You're here" marks the current one, and each milestone has a date: the actual date once done, the due date when it is set, or an estimate (marked ~) from the phase's due rule. Built in `src/lib/journey.ts` from the same phases as the task board, so it works for every funnel template.

On phones the road becomes a vertical list of steps, and the portal's sections move to a bottom tab bar. Anything that still scrolls sideways (the road on narrow tablets, the campaign table) shows edge fades, arrow buttons and a one-time "Swipe to see more" hint (`src/components/ScrollArea.tsx`).

Every funnel's launch phase includes three client tasks before the ads go live: connect Gmail, WhatsApp and Google Meet / Zoom; complete the software payment; GHL access handover and demo. `supabase-data-launch-handover-tasks.sql` adds them to cards made before (already run in production).

The launch phase also has an ASR task, **Install Microsoft Clarity and connect it to the landing page** (after "Set up the pixel" on CAM, before "Ad launch" on VSL and Webinar). `supabase-data-clarity-task.sql` adds it to cards made before (already run in production).

The team client page also has an **Open Client Portal** link (next to the folders) that opens the portal in a new tab.

## Updates inbox

The client portal has a bell with an unread badge. It opens an Updates panel (a dropdown on desktop, a full-screen sheet on phones) filled automatically from the task board, with nothing for the team to type:

- **Completed:** every task the team ticks ("Completed: Competitor research").
- **Stage complete:** when a phase finishes ("Research & Strategy is complete 🎉, next up: Course Creation").
- **Ready for your review:** when work is waiting for the client's approval, with a Review now button.
- **Your ads are live 🚀:** when the launch is ticked, with a button to Results.
- **Daily nudge at 10am IST:** lists whatever is still pending on the client's side. The badge comes back each day until they tick those items, and stops on its own when they do.

Updates are worked out from task ticks and their dates (`src/lib/updates.ts`). The only thing stored is when the client last opened the inbox (`clients.updates_read_at`, `supabase-migration-updates-inbox.sql`). The team's portal preview never marks a client's updates as read.

## Ad performance (Meta Ads)

Launched clients get an **Ad Performance** tab next to **Tasks** on their card, and clients get a **Results** tab in their portal (Onboarding · Delivery · Results · Help). Both read straight from Meta's Marketing API.

- **Setup, once:** set `META_SYSTEM_USER_TOKEN` in the hosting environment to a system user token with `ads_read` (Business Settings › Users › System users). If the Meta app has "Require app secret" switched on, also set `META_APP_SECRET`. Run `supabase-migration-meta-ads.sql`.
- **Linking a client:** in the client's **Edit** window, under **Meta Ads**, pick the ad account from the list. The list is every ad account assigned to the system user, so a new client's account shows up as soon as it is assigned there (use **Refresh list**). Then choose what counts as a result:
  - **Sales**: only campaigns whose ad sets optimise for the ticked events: the standard Purchase event and/or any custom conversions. ROAS is shown.
  - **Appointments**: the same, for the Schedule event and/or custom conversions. No ROAS.
  - **Match Ads Manager** (default for new links): every campaign, each counting the result it optimises for, added up, like the Results column in Ads Manager. The dashboard shows what the total is made of (e.g. 28 Purchases · 13 Webinar Sale). Meta reports some events (Schedule, Contact, Submit application, Start trial, Subscribe) under `conversions` rather than `actions`; every insights query asks for both and merges them.

  Each ad set only ever counts its own optimisation event, so a sale that fires both Purchase and a custom conversion is counted once. For shared ad accounts, add a campaign-name filter. **Test connection** shows the last 7 days with the breakdown.
- **What each side sees:** both get amount spent, results, cost per result, ROAS (when there is sale value), landing page views, cost per landing page view and unique outbound CTR, a date range picker, comparison with the previous period, a day-by-day chart, a funnel, top ads with their creatives, and a campaign table. Only the team sees CPM and the Ads Manager links.
- **Privacy:** the ad account is read from the client's card on the server, never from the request, so a client only ever sees their own results. The token never reaches the browser.
- Reports are saved in Supabase (`ad_report_cache`). A saved report under 5 minutes old (30 for ranges that have ended) is shown as it is; an older one is shown at once while the latest numbers load in the background. The refresh button always fetches from Meta. While numbers load, a loading card shows in the middle of the screen.

## MCP server (AI assistants)

`/api/mcp` is an MCP server (Streamable HTTP) so Claude, ChatGPT, Grok and other assistants can read project status, tick tasks and create new clients.

- Set `MCP_API_KEY` (16+ characters) in the server environment. Without it the endpoint is off.
- Connect with `https://<your-domain>/api/mcp` and the header `Authorization: Bearer <MCP_API_KEY>`, or, for assistants that only take a URL, `https://<your-domain>/api/mcp/<MCP_API_KEY>`. Anyone with that URL can update tasks, so treat it like a password.
- Tools: `list_projects`, `get_project`, `update_task`, `list_operators`, `create_client`, `update_project_operator`.
- `update_project_operator` changes who runs a project: `operator` sets the main operator, `second_operator` adds, changes or removes (`"none"`) the second one.
- `create_client` works like the New client form: name, business, portal username and password (8+ characters, username must be unused), operator (plus an optional `second_operator`), funnel type (CAM by default) and the Drive folder, assets folder, Start Here video and worksheet links. The funnel's task list is added automatically and the client can sign in at once.
- Example: "the course outline for Quantseekho has been submitted" → the assistant ticks the outline task and the stage becomes Pending client approval. "The client approved it" → it ticks the approval task, the stage returns to In progress and the remaining due dates are set.

### Database migrations

Run these once each, in order, in the Supabase SQL Editor. They only add columns, are safe to re-run, and leave existing clients and tasks as they are.

1. `supabase-migration-client-onboarding.sql`
2. `supabase-migration-timelines.sql`
3. `supabase-migration-workspace-settings.sql`
4. `supabase-migration-meta-ads.sql` — Meta ad account fields for the Ad Performance and Results tabs
5. `supabase-migration-ad-report-cache.sql` — saved ad reports, so dashboards open instantly
6. `supabase-migration-lockdown.sql` — only after the app version that uses `/api/db` is deployed (see Security)

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Vercel-ready

## Setup Instructions

### 1. Clone the repository

```bash
git clone <repository-url>
cd ASR-Interal-Project-Management
npm install
```

### 2. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor in your Supabase dashboard
3. Run the SQL from `supabase-schema.sql` to create the required tables
4. Go to Project Settings > API to get your credentials

### 3. Configure environment variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SESSION_SECRET=a_long_random_string
MCP_API_KEY=another_long_random_string   # optional, turns on the MCP server
META_SYSTEM_USER_TOKEN=system_user_token # optional, turns on ad performance (needs ads_read)
META_APP_SECRET=app_secret               # optional, only if the Meta app requires an app secret proof
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Database Schema

### Tables

- **clients**: Stores client information (name, business_name, status, links, notes)
- **categories**: Task categories belonging to clients
- **tasks**: Individual tasks within categories

### Status Values

- `Onboarding` - New clients being onboarded
- `In-Process` - Active work in progress
- `On-Hold` - Temporarily paused (shows in Inactive)
- `Ads Launched` - Advertising campaigns live
- `Closed` - Completed/closed clients (shows in Inactive)

## Deployment to Vercel

1. Push your code to GitHub
2. Import the project in Vercel
3. Add the environment variables in Vercel's project settings
4. Deploy!

## Project Structure

```
src/
├── app/
│   ├── globals.css      # Global styles
│   ├── layout.tsx       # Root layout
│   └── page.tsx         # Main page component
├── components/
│   ├── ClientDetail.tsx # Client detail view
│   ├── ClientModal.tsx  # Create/edit client modal
│   ├── Sidebar.tsx      # Left sidebar with client list
│   ├── TaskSection.tsx  # Tasks with categories
│   └── TextBox.tsx      # Reusable text box component
├── hooks/
│   ├── useClients.ts    # Client data management
│   └── useCategories.ts # Categories & tasks management
├── lib/
│   └── supabase.ts      # Supabase client
└── types/
    └── database.ts      # TypeScript types
```

## License

Private - ASR Media Pro Internal Use Only
