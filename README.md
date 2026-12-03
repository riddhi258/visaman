# VISMAN — Visa Management CRM

> Professional Student Visa Consultancy Management Platform  
> Built by **Anagha Softwares** for Indian visa consultancies.

---

## 🗂️ Project Structure

```
visman/
├── backend/          # FastAPI (Python) — REST API
│   ├── core/         # Config, DB client, Auth
│   ├── models/       # Pydantic schemas
│   ├── routers/      # API route handlers
│   └── main.py       # App entry point
│
├── frontend/         # Next.js 15 — Web app
│   ├── app/          # Pages (App Router)
│   ├── components/   # Reusable UI components
│   └── lib/          # API client, store, types, utils
│
├── mobile/           # React Native (Expo) — Mobile app
│   ├── app/          # Expo Router screens
│   └── lib/          # API client
│
└── database/
    └── schema.sql    # Full Supabase PostgreSQL schema
```

---

## ⚡ Tech Stack

| Layer      | Technology                                          |
|------------|-----------------------------------------------------|
| Backend    | FastAPI (Python 3.12)                               |
| Database   | Supabase (PostgreSQL + Row Level Security)          |
| Frontend   | Next.js 15, Tailwind CSS, TanStack Query, Zustand  |
| Mobile     | React Native (Expo SDK 52)                          |
| Storage    | Supabase Storage (documents & photos)               |
| Payments   | Razorpay (UPI, cards, bank transfer)                |
| AI         | Anthropic Claude (SOP generator + visa risk check) |
| Email      | Resend                                              |
| WhatsApp   | Twilio                                              |
| Deployment | Backend → Railway/Render · Frontend → Vercel       |

---

## 🚀 Setup Guide

### 1. Supabase

1. Create a new Supabase project at https://supabase.com
2. Go to **SQL Editor** and run `database/schema.sql`
3. Go to **Storage** → create a bucket called `visman-docs` (public)
4. Copy your **Project URL**, **Anon Key**, and **Service Role Key**

### 2. Backend

```bash
cd visman/backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Fill in all values in .env
uvicorn main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 3. Frontend (Web)

```bash
cd visman/frontend
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_API_URL and Supabase keys
npm run dev
```

App available at: http://localhost:3000

### 4. First-time onboarding ⭐

Before logging in, visit **http://localhost:3000/onboarding** to:
- Enter your consultancy name, email, phone, address
- Create the owner account (email + password)
- This automatically seeds 9 default countries

After onboarding completes, go to **/login** and sign in as owner.
The owner can then create staff accounts from **Create user** in the sidebar.

```bash
cd visman/mobile

# Install dependencies
npm install

# Configure environment — create .env file
echo "EXPO_PUBLIC_API_URL=http://your-api-url/api/v1" > .env

# Start Expo
npx expo start

# Run on device
npx expo start --android
npx expo start --ios
```

---

## 👥 Roles & Permissions

| Role               | What they can do |
|--------------------|------------------|
| **Owner**          | Full access — all applicants, pipeline, team, finance, analytics, close applicants |
| **Counsellor**     | Manage leads (stages 1–2), pick up queue, send call/meeting requests |
| **Doc Officer**    | Documentation stage (3), upload & verify documents |
| **Visa Officer**   | Stages 4–7, filing, biometric, close-related tasks |
| **Accounts**       | Fee collection, payment tracking, receipts |
| **Student**        | View own application, upload documents, see requests |

---

## 🔄 Visa Pipeline (7 Stages)

```
Lead Generation → Counselling → Documentation → Application
      → Offer Letter → Visa Filing → Post-Visa [CLOSE]
```

- Each stage is owned by a specific role
- Applicants land **unassigned** when they enter a new stage
- Role-persons **pick up** from their queue to take ownership
- **Forward** moves to next stage (unassigned again)
- **Send back** requires a mandatory note
- **Close** is Owner-only, only from Post-Visa stage

---

## 🤖 AI Features

### SOP Generator
- `POST /api/v1/ai/sop`
- Auto-generates a 600–800 word Statement of Purpose
- Based on student background, goals, course, country
- Saved as a note on the applicant's record
- Both auto mode (student fills form) and counsellor-assisted mode

### Visa Rejection Risk Assessment
- `POST /api/v1/ai/visa-check`
- Risk level: Low / Medium / High (0–100 score)
- Key concerns, strengths, and actionable recommendations
- Uses Claude claude-sonnet-4-20250514

---

## 💰 Commission Models

Owner can configure commission per applicant as:
- `per_student` — fixed amount per closed case
- `percentage` — % of fees collected
- `per_fees_collected` — based on payment milestones
- `target_based` — bonus on hitting targets
- `referral` — referral agent commission

---

## 📱 Mobile App Screens

- **Login** — all roles
- **Dashboard** — role-aware stats, queue, my work, tasks
- **Queue** — pick up unassigned applicants
- **My Applicants** — workspace with notes, documents, actions
- **Settings** — profile update

---

## 🌍 Supported Countries (Default)

Canada 🇨🇦 · UK 🇬🇧 · Australia 🇦🇺 · USA 🇺🇸 · Germany 🇩🇪  
Ireland 🇮🇪 · New Zealand 🇳🇿 · Netherlands 🇳🇱 · Dubai 🇦🇪

Owner can add any country via **Countries → Add country**.

---

## 🏗️ Deployment

### Backend (Railway)

```bash
# Procfile
web: uvicorn main:app --host 0.0.0.0 --port $PORT
```

Set all `.env` variables in Railway dashboard.

### Frontend (Vercel)

```bash
# vercel.json — nothing special needed for Next.js 15
# Set environment variables in Vercel dashboard
```

### Mobile (Expo EAS)

```bash
npm install -g eas-cli
eas login
eas build --platform android
eas build --platform ios
eas submit
```

---

## 📊 Monetization Plans

| Plan        | Applicants/mo | Employees | Price        |
|-------------|---------------|-----------|--------------|
| **Starter** | Up to 30      | Up to 5   | ₹2,999/mo   |
| **Growth**  | Up to 100     | Up to 15  | ₹6,999/mo   |
| **Pro**     | Unlimited     | Unlimited | ₹12,999/mo  |

- Per consultancy subscription
- 14-day free trial
- Annual billing = 2 months free

---

## 📞 Support

Built by **Anagha Softwares** — anaghasoftwares.co.in  
For technical support, feature requests, or deployment help, contact your Anagha Softwares representative.

---

cd E:\Anagha\Projects\VISMAN\visman1\visman\backend
venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8000

*VISMAN v1.0.0 — Built with ❤️ for Indian visa consultancies*
