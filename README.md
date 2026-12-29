# ID Craft Studio — ID Card Generator

An interactive **ID Card Generator & Design Studio** built with **React (JSX) + Single CSS** (`frontend/`) and an optional **PHP 8 REST API** (`backend/`).

When hosted statically on **GitHub Pages**, the app runs completely in the browser using **Local Mode (`localStorage`)** — supporting live card design, drag-and-drop customization, QR & 1D Code-128B barcodes, batch CSV import, and instant PNG/JPG/WebP/SVG/BMP/ICO/PDF/Print export without needing a server.

---

## Key Features

- **Interactive Freeform Drag Canvas:** Move, resize (`W`/`E`/`SE` handles), rotate, and align any module on the Front or Back side using your cursor, with smart magnetic snap guides, grid overlay, double-click inline text editing, arrow-key nudging, and `Ctrl+Z` / `Ctrl+Y` Undo/Redo.
- **Custom Modules & Layer Studio:** Add custom text (`{{fullName}}`, `{{idNumber}}`, etc.), pill badges, 1D Code-128B barcodes, divider/accent bars, custom stamps/images, and extra QR codes with Z-index layer ordering, lock/unlock, opacity, shadow, and typography controls.
- **Individual & Batch Generation:** Create Student, Staff/Employee, or Visitor ID cards, import bulk profiles via CSV, and sync organization branding/logos across all cards.
- **Print & Multi-Format Export:** Export single or batch cards to **PNG, JPG, WebP, SVG, BMP, ICO**, multi-card **PDF sheets** (A4 / Letter) or exact card-sized PDF pages, and print with optional crop marks.
- **Dual Persistence:** Works offline/statically via browser `localStorage` on GitHub Pages, or connects automatically to the included **PHP 8 API** (`backend/`) for server-side JSON/MySQL storage and file uploads.

---

## Repository Structure

```text
.
├── .github/
│   └── workflows/
│       └── deploy.yml        # GitHub Actions workflow for GitHub Pages
├── .gitignore
├── README.md
├── backend/                  # Optional PHP 8 REST API
│   ├── .htaccess
│   ├── config.php
│   ├── index.php
│   ├── router.php
│   ├── data/
│   ├── lib/
│   │   ├── Response.php
│   │   ├── Storage.php
│   │   └── Validator.php
│   └── uploads/
└── frontend/                 # React + Vite + Single CSS App
    ├── public/
    │   └── .nojekyll
    ├── src/
    │   ├── components/
    │   ├── config/
    │   ├── services/
    │   ├── utils/
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── styles.css
    ├── index.html
    ├── package.json
    ├── package-lock.json
    └── vite.config.js
```

---

## Deploy to GitHub Pages

1. Create a new repository on GitHub (for example, `id-card-generator`).
2. Upload the contents of this project root (`.github`, `.gitignore`, `README.md`, `frontend`, `backend`) to the repository's `main` branch.
   - **Important:** Do **not** upload `frontend/node_modules/` (GitHub Actions installs dependencies cleanly from `frontend/package-lock.json`).
3. On GitHub, go to **Settings → Pages**.
4. Under **Build and deployment → Source**, select **GitHub Actions**.
5. The included workflow (`.github/workflows/deploy.yml`) will automatically build `frontend/` and publish your live site at:
   `https://<your-username>.github.io/<your-repo-name>/`

### Optional: Connect an External PHP Backend
GitHub Pages only serves static frontend files, so the site automatically runs in **Local Mode**. If you host `backend/` on a PHP server (cPanel, InfinityFree, Railway, etc.), add a GitHub repository variable:
- **Settings → Secrets and variables → Actions → Variables → New repository variable**
- Name: `VITE_API_BASE`
- Value: `https://your-php-domain.com/api`

---

## Local Development

### 1. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

### 2. Backend (Optional PHP 8 API)
```bash
cd backend
php -S 127.0.0.1:8000 router.php
```
