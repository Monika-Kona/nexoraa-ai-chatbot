# Nexora AI Chatbot 🤖

A premium, full-stack AI chatbot powered by OpenAI GPT / Google Gemini. Built with a Python Flask backend and a sleek dark-themed frontend, it supports multi-session chat history, real-time AI responses, markdown rendering, syntax-highlighted code blocks, and a responsive UI.

---

## ✨ Features

- 💬 Real-time AI responses via OpenAI GPT or Google Gemini
- 🗂️ Multi-session chat history (stored locally)
- 🌙 Premium dark-themed UI
- 📝 Markdown & syntax-highlighted code block rendering
- 📱 Fully responsive (mobile-friendly)
- ⚡ Python Flask backend + Vanilla JS frontend

---

## 🚀 Getting Started

### Prerequisites
- Python 3.8+
- An [OpenAI API Key](https://platform.openai.com/api-keys) or a [Google AI Studio API Key](https://aistudio.google.com/apikey)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Monika-Kona/nexora-ai-chatbot.git
   cd nexora-ai-chatbot
   ```

2. **Create and activate a virtual environment**
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r frontend/backend/requirements.txt
   ```

4. **Configure your API Key**
   ```bash
   cp frontend/backend/config.example.py frontend/backend/config.py
   ```
   Then open `frontend/backend/config.py` and replace `YOUR_OPENAI_API_KEY_HERE` with your actual API key.

   - For **Google Gemini**: Set `OPENAI_BASE_URL` to `https://generativelanguage.googleapis.com/v1beta/openai/` and use a Gemini model name (e.g. `gemini-flash-lite-latest`).
   - For **OpenAI**: Leave `OPENAI_BASE_URL` empty and use an OpenAI model name (e.g. `gpt-4o`).

5. **Run the server**
   ```bash
   cd frontend/backend
   python app.py
   ```

6. **Open in browser**
   Navigate to [http://127.0.0.1:5000](http://127.0.0.1:5000)

---

## 📁 Project Structure

```
nexora-ai-chatbot/
├── frontend/
│   ├── index.html            # Main UI
│   ├── style.css             # Styles
│   ├── app.js                # Client-side logic
│   └── backend/
│       ├── app.py            # Flask server & API routes
│       ├── config.example.py # Config template (copy to config.py)
│       └── requirements.txt  # Python dependencies
├── .gitignore
└── README.md
```

---

## ⚠️ Important

> **Never commit your `config.py`** — it contains your API key. It is excluded via `.gitignore`.

---

## 📄 License

MIT License — feel free to use and modify.
