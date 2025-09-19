# 💬 RAG Chat Frontend

Next.js-based UI for **RAG Chat** — connects to the backend (Express + Qdrant + Redis) and provides a streaming chat interface.

---

## 📂 Project Structure

```
rag-chat-frontend/
├── public/               # Static assets
├── src/
│   ├── app/
│   │   ├── chat/         # Chat page
│   │   │   ├── Chat.module.scss  # Scoped chat styles
│   │   │   └── page.js           # Chat page UI
│   │   ├── layout.js    # Root layout wrapper
│   │   └── globals.css  # Global styles
│   ├── components/
│   │   └── ChatBubble.jsx  # Chat bubble component
│   └── lib/
│       └── api.js       # API helper (calls backend endpoints)
├── .env.local           # Frontend env (safe to commit without secrets)
├── package.json
└── next.config.mjs
```

---

## ⚙️ Requirements

* **Node.js ≥ 18**
* Backend (`rag-chat-backend`) running on `http://localhost:3000`
  (or whatever you configured in `.env.local`).

---

## 🔑 Environment Variables

Create `.env.local` (or update existing):

```ini
# Point to your backend server
NEXT_PUBLIC_API_ORIGIN=http://localhost:3000
```

This will be used in `src/lib/api.js` to make API calls.

---

## 📦 Install Dependencies

```bash
npm install
```

---

## 🚀 Run Frontend

### Development Mode

```bash
npm run dev
```

This starts the Next.js dev server at:
**[http://localhost:3001](http://localhost:3001)*

### Production Mode

Build + start production server:

```bash
npm run build
npm start
```

---

## 🧩 Features

* **Streaming Chat UI** — Messages are rendered as they stream from the backend. (something is wrong, so one shot response is currenly enabled)
* **Componentized Design** — Chat bubbles (`ChatBubble.jsx`) for clean separation.
* **Scoped Styles** — Uses `Chat.module.scss` for chat page styling.
* **API Layer** — Centralized fetch logic in `src/lib/api.js` for maintainability.

---

## 🔗 Backend Integration

Ensure the backend is running first:

```bash
cd ../rag-chat-backend
node src/server.js
```

Then start the frontend:

```bash
cd ../rag-chat-frontend
npm run dev
```

If you deployed the backend on a different server/port, update `.env.local`:

```ini
NEXT_PUBLIC_API_ORIGIN=https://your-deployed-backend.com
```

---

## 🛠️ Development Notes

* This setup **does not use Tailwind** — styling is SCSS-based.
* Works best when Qdrant + Redis + Backend are all running locally, since it is tested locally on windows OS.
