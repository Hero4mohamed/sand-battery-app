# 🪨 Sand Battery Explorer

An interactive web application for exploring **Sand-Based Thermal Energy Storage Systems (TESS)** — based on the Polar Night Energy sand battery technology and the research report *"Sustainable Renewable Energy Storage Using Sand-Based Thermal Energy Storage Systems"* (Bahçeşehir University, 2025).

**[🌐 Live Demo → View on GitHub Pages](https://YOUR-USERNAME.github.io/sand-battery-app)**

---

## What's Inside

The app has four fully interactive tools, all running in the browser with no backend required:

| Tool | What it does |
|---|---|
| **Thermal Retention Calculator** | Adjust silo dimensions and storage medium to project energy capacity and how long heat is retained |
| **Emissions Impact Dashboard** | Configure a deployment scenario and see CO₂e reductions vs. fossil fuels |
| **P2H2P Efficiency Explorer** | Explore how operating temperature and CHP mode affect electrical and combined efficiency |
| **Food Processing ROI Calculator** | Input facility heat demand to calculate gas displacement, annual savings, and payback period |

---

## 🚀 Deploy to GitHub Pages in 3 Steps

### Step 1 — Upload the files
1. Go to [github.com](https://github.com) and sign in (or create a free account)
2. Click **"New repository"**
3. Name it `sand-battery-app`
4. Leave it **Public**, click **"Create repository"**
5. Upload all three files: `index.html`, `style.css`, `app.js`, `README.md`

### Step 2 — Enable GitHub Pages
1. In your repository, go to **Settings → Pages**
2. Under "Source", select **"Deploy from a branch"**
3. Choose **`main`** branch, **`/ (root)`** folder
4. Click **Save**

### Step 3 — Get your link
- GitHub will show you a URL like: `https://YOUR-USERNAME.github.io/sand-battery-app`
- It may take 1–2 minutes to go live
- Share that link with anyone — no installation, no login required

---

## Run Locally (Optional)

Just open `index.html` in any modern browser. No build step, no npm, no server needed.

```bash
# Or serve with Python for full path support:
python -m http.server 8080
# Then open: http://localhost:8080
```

---

## 📱 Install as a Mobile App (PWA)

This is a **Progressive Web App** — it can be installed on a phone, tablet, or computer and runs full-screen with offline support, just like a native app. No app store needed.

**On Android (Chrome):**
1. Open your GitHub Pages URL in Chrome
2. An "Install this app" banner appears at the bottom — tap **Install**
3. (Or tap the ⋮ menu → "Add to Home screen" / "Install app")
4. The app icon appears on your home screen

**On iPhone / iPad (Safari):**
1. Open your GitHub Pages URL in Safari
2. Tap the **Share** button (the square with an up-arrow)
3. Scroll down and tap **"Add to Home Screen"**
4. Tap **Add** — the icon appears on your home screen

Once installed, the app works **offline** — all calculators and charts run without an internet connection after the first load.

> ⚠️ PWA install requires HTTPS. GitHub Pages serves over HTTPS automatically, so this works out of the box on your live URL. It will **not** offer to install when opened as a local `file://` — use the live URL or a local server.

---

## Files

```
sand-battery-app/
├── index.html            — Full single-page app
├── style.css             — All styling (dark theme, responsive, install banner)
├── app.js                — Calculators, charts, animations
├── manifest.json         — PWA manifest (app name, icons, theme)
├── service-worker.js     — Offline caching
├── icon-192.png          — App icon (small)
├── icon-512.png          — App icon (large)
├── icon-maskable-512.png — Adaptive icon for Android
├── apple-touch-icon.png  — iOS home-screen icon
└── README.md             — This file
```

External dependency: **Chart.js 4.4.1** (cached for offline use after first load).

---

## Scientific Basis

All models and parameters are based on published literature and Polar Night Energy design documentation:

- **Thermal decay model**: Logarithmic heat loss using surface-to-volume ratio, material thermal conductivity, and insulation factor
- **Emissions factors**: IEA 2023 emission intensities (gas: 0.202 tCO₂/MWh, coal: 0.341, oil: 0.265)
- **P2H2P efficiency**: Carnot-based scaling with real-world penalty factor; CHP plateau from pilot data
- **Food processing ROI**: Capex estimate ~€1,200/kW installed, 91% annual utilisation

> ⚠️ All calculations are illustrative estimates for educational purposes. Not for engineering specification or financial planning.

---

## Credits

- **Research**: Mohammed Younis — Bahçeşehir University (2025)
- **Technology**: [Polar Night Energy](https://polarnightenergy.fi)
- **Charts**: [Chart.js](https://www.chartjs.org)
