# FastAPI backend for the Paytm demo app

This is a demo backend designed to sit beside the existing Expo app. It includes:
- Health check and interactive API docs
- Rule-based AI assistant endpoint (no LLM key required)
- Document upload + OCR endpoint for image/PDF files
- SQLite persistence for demo loan applications, insurance applications and simulated transactions
- Simulated payment endpoint (never moves real money)

## 1. Create your environment

From the project root:

### Windows PowerShell
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

If PowerShell blocks activation:
```powershell
.\.venv\Scripts\activate.bat
```

### macOS / Linux
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

## 2. Install Tesseract OCR (required for OCR endpoint)

The Python package `pytesseract` is only a wrapper. Install the Tesseract executable separately.
- Windows: install the Tesseract OCR application and set `TESSERACT_CMD` in `backend/.env` if it is not on PATH.
- macOS: `brew install tesseract`
- Ubuntu/Debian: `sudo apt install tesseract-ocr`

For Hindi OCR, install the Hindi language data and use the appropriate `lang` setting in `app/services/ocr.py` when you extend the endpoint. The starter currently uses English (`eng`).

## 3. Run the API

From the `backend/` directory:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open:
- API docs: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/health

The SQLite database is created automatically at `backend/data/demo.sqlite3`.

## 4. Connect the Expo app

In the **frontend project root** (same level as `app/`, `src/` and `package.json`), create `.env`:

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
```

For a physical phone, replace `127.0.0.1` with your computer's LAN IPv4 address, e.g. `http://192.168.1.20:8000`. Phone and computer should be on the same Wi-Fi, and your firewall must allow inbound connections on port 8000.

Android Emulator usually reaches the host machine at `http://10.0.2.2:8000`.
iOS Simulator can normally use `http://127.0.0.1:8000`.

Restart Expo after changing `.env`:
```bash
npx expo start --clear
```

## 5. Frontend files

Copy `frontend-changes/src/services/api.ts` and `aiApi.ts` into the corresponding `src/services/` folder.

Replace the existing `src/components/ai/AiModeView.tsx` with the supplied updated file and copy the two service files. See `frontend-changes/README.md`.

## API endpoints

- `GET /health`
- `POST /api/ai/chat` JSON: `{ "message": "I want a personal loan" }`
- `POST /api/documents/extract` multipart fields: `file`, `document_type`
- `POST /api/loans/applications`
- `GET /api/loans/applications`
- `POST /api/insurance/applications`
- `GET /api/insurance/applications`
- `POST /api/payments/simulate`
- `GET /api/transactions`

## Security / production notes

This is a local hackathon/demo scaffold, not a production financial backend.
- No authentication or user isolation is included yet.
- Do not upload real Aadhaar/PAN/bank documents for a public demo.
- OCR is fallible; show extracted fields for user review. It does not verify identity or document authenticity.
- Document uploads are processed in memory and are not intentionally persisted.
- Payment endpoint is explicitly simulated and never connects to a bank, UPI rail, BBPS or insurer.
- Before production: add authentication, authorisation, rate limiting, audit logs, encrypted storage, retention/deletion policies, secret management, HTTPS, database migrations, and authorised regulated-provider integrations.
