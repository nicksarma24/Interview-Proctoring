# Focus & Object Detection Proctoring (React)

Smart, client‑side proctoring for video interviews. Detects focus loss, missing/multiple faces, and suspicious objects (phone/books/devices) in real time. Generates a downloadable report.

## ✨ Features

- Real‑time face detection with BlazeFace (TF.js)
- Focus heuristics: looking away > 5s, no face > 10s, multiple faces
- Object detection with COCO-SSD: phone, books/notes, extra devices
- Event logging with timestamps and cooldowns
- One‑click Start/End Interview workflow (auto detection + recording)
- Report page with counts, integrity score, and JSON download

## 🖥️ Tech Stack

- React + Vite
- TensorFlow.js: `@tensorflow-models/blazeface`, `@tensorflow-models/coco-ssd`
- State: `zustand`
- Utils: `date-fns`

## 🚀 Getting Started

1) Install dependencies

```bash
npm install
```

2) Run the app

```bash
npm run dev
```

Open the printed local URL (e.g., `http://localhost:5173`). Allow camera permissions.

## 🎥 Usage

1) Enter candidate name
2) Click “Start Interview”
   - Camera preview starts
   - Detection and recording start automatically
3) Monitor the Status panel:
   - Faces count
   - Looking away (instant heuristic)
   - Face lost > 10s
   - Multiple faces
   - Suspicious objects (top 3 currently visible)
4) Click “End Interview” to stop
5) Go to Report tab to view summary and click “Download JSON” for the proctoring report

## 📄 Report Details

Report JSON contains:

- candidateName
- interview duration
- events (timestamped):
  - `looking_away_5s`, `no_face_10s`, `multiple_faces`
  - `phone_detected`, `notes_detected`, `device_detected`
- integrity score: `100 - (focusLost * 5) - (suspicious * 10)`

## 🔍 How Detection Works

- Face detection: BlazeFace returns face boxes; we derive the face center.
- Looking away: center near frame edges for > 5s.
- No face: zero faces detected for > 10s.
- Multiple faces: faces > 1 for > 2s.
- Objects: COCO‑SSD classes mapped to phone/notes/devices with a confidence threshold (≥ 0.6) and a 10s cooldown per class to reduce spam.

## ⚠️ Troubleshooting

- Camera not starting
  - Ensure you allowed camera permissions in the browser.
  - Click once on the page to satisfy autoplay policies.
  - Try a different browser (Chrome latest recommended).

- Faces not detected
  - Ensure good lighting and your face is within the frame.
  - Bring the face closer to the camera; reduce backlight.

- Performance issues
  - Close other heavy tabs; prefer hardware acceleration on.
  - Lower camera resolution in `useProctoring.js` if needed.

## 🧩 Project Structure

```
src/
  hooks/
    useProctoring.js      # Camera + TF.js models + detection loop + timers
  components/
    VideoRecorder.jsx     # Controlled MediaRecorder helper
  pages/
    Interview.jsx         # Main interview UI (start/end, status, events)
    Report.jsx            # Report + integrity score + JSON download
  App.jsx                 # Routing and header
  App.css                 # Minimal styling
```

## 🛠️ Customization

- Thresholds in `useProctoring.js`:
  - Looking away: 5s, margins: 20% X / 25% Y
  - No face: 10s
  - Multi‑face: 2s
  - Object confidence: 0.6, cooldown: 10s

- Add/remove classes in the label map in `src/pages/Interview.jsx`.

## 🔒 Privacy

All detection runs in the browser. Videos are recorded in memory and only saved when you explicitly export them. No server is required by default.

## 📦 Build

```bash
npm run build
npm run preview
```

## 🗺️ Roadmap

- Face re‑identification for person consistency
- Gaze estimation for finer focus scoring
- Server API + DB upload (MongoDB) and admin dashboard
- Export PDF report

---

Made with React + TensorFlow.js. PRs and improvements welcome.

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
