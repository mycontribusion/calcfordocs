# CalcForDocs

**CalcForDocs** is an offline-first, web-based clinical decision support platform designed to provide fast, reliable medical calculators for frontline healthcare workers, especially in low-resource and low-connectivity settings.

The platform removes common access barriers by working on **any device with a web browser**, requiring **no app store installation**, **no user accounts**, and **no continuous internet connection**.

CalcForDocs is built and maintained by a practicing medical doctor, ensuring clinical relevance and real-world usability.

---

## The Problem

Healthcare workers in many settings face significant barriers when accessing clinical decision tools:

* Most medical apps are **device-specific**, excluding clinicians without certain smartphones or operating systems
* Many medical websites are **internet-dependent**, making them unreliable in areas with poor connectivity
* Existing tools often require **navigating through multiple pages**, slowing down urgent bedside decisions

These limitations contribute to delays, calculation errors, and reduced adherence to evidence-based care—particularly in underserved healthcare systems.

---

## The Solution

CalcForDocs addresses these challenges by providing:

* A **single-page, fast-loading interface** optimized for bedside use
* **Offline functionality** using Progressive Web App (PWA) technology
* **Device-agnostic access** via any modern web browser
* **No logins, subscriptions, or payments**

The platform is intentionally lightweight and resilient, designed to function in environments where infrastructure is limited.

---

## Key Features

* **50+ evidence-based medical calculators** (e.g. CURB-65, qSOFA, SOFA, pediatric and emergency tools)
* Clear scoring systems with clinical interpretation
* Installable as a Progressive Web App (PWA)
* Offline access via service workers
* Responsive design for mobile, tablet, and desktop devices
* Clinician-centered UX optimized for speed and clarity
* Global search across all calculators
* Favorites for quick access to frequently used tools
* Dark mode support
* In-app feedback and install guidance

---

## Target Users

* Medical doctors, house officers, and residents
* Emergency and internal medicine clinicians
* Public hospitals and training institutions
* Health-focused NGOs and humanitarian organizations

Primary focus: **resource-limited and underserved healthcare settings**.

---

## Expected Impact

CalcForDocs aims to:

* Improve adherence to evidence-based clinical care
* Reduce errors from manual calculations
* Enable faster, safer bedside decision-making
* Support improved patient outcomes in emergency and inpatient settings

---

## Current Status

* Live and functional platform
* Actively used by clinicians on mobile and desktop devices
* Offline installation supported
* Ongoing development informed by frontline clinical feedback

Website: [https://calcfordocs.vercel.app/](https://calcfordocs.vercel.app/)

---

## Tech Stack

* **React 19** with Vite for the frontend build tool
* **PWA** via `vite-plugin-pwa` and Workbox (service workers for offline access)
* **Capacitor** for Android native wrapper
* **Vercel** (primary hosting) and **Netlify** (redirects/fallback)
* Static prerendering for SEO-friendly calculator pages

---

## Development

### Prerequisites

* Node.js (v18+ recommended)
* npm

### Install dependencies

```bash
npm install
```

### Run the development server

```bash
npm start
```

### Build for production

```bash
npm run build
```

The build output goes to the `build/` directory and includes prerendered static pages via `scripts/prerender.mjs`.

### Preview the production build

```bash
npm run preview
```

---

## Deployment

CalcForDocs is deployed on **Vercel** (primary) with **Netlify** handling redirects and fallback routing:

* `vercel.json` — Vercel rewrites and function configuration
* `netlify.toml` — Netlify build command, publish directory, and redirect rules
* `capacitor.config.ts` — Capacitor configuration for the Android wrapper

---

## Sustainability & Scale

* Core tools remain freely accessible to clinicians
* Designed for scalability across hospitals and regions
* Potential integration into training programs and institutional workflows
* Long-term sustainability through grants, partnerships, and institutional support

---

## Ethical Use & Disclaimer

CalcForDocs is intended to **support**, not replace, clinical judgment.

All tools are based on established clinical guidelines and scoring systems, but final medical decisions remain the responsibility of the healthcare professional.

---

## Open Source & Transparency

CalcForDocs is developed with transparency in mind. Public access to the codebase supports trust, collaboration, and sustainability—values aligned with global health and humanitarian principles.

---

## Project Lead

**Ahmad Musa Muhammad**
Medical Doctor | mHealth Developer

Clinician-led, impact-focused digital health innovation.

---

## Contact

For partnerships, funding, or collaboration inquiries:

LinkedIn: [https://www.linkedin.com/in/ahmad-m-musa-b93587156/](https://www.linkedin.com/in/ahmad-m-musa-b93587156/)

Website: [https://calcfordocs.vercel.app/](https://calcfordocs.vercel.app/)

CalcForDocs is committed to equitable access to clinical decision support tools worldwide.
