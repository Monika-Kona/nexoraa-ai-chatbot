# Nexora AI Chatbot 🤖

A premium, full-stack AI chatbot powered by OpenAI GPT. Built with a Python Flask backend and a sleek dark-themed frontend, it supports multi-session chat history, real-time AI responses, markdown rendering, syntax-highlighted code blocks, and a responsive UI.

---

## ✨ Features

- 💬 Real-time AI responses via OpenAI GPT
- 🗂️ Multi-session chat history (stored locally)
- 🌙 Premium dark-themed UI
- 📝 Markdown & syntax-highlighted code block rendering
- 📱 Fully responsive (mobile-friendly)
- ⚡ Python Flask backend + Vanilla JS frontend

---

## 🚀 Getting Started

### Prerequisites
- Python 3.8+
- An [OpenAI API Key](https://platform.openai.com/api-keys)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/nexora-ai-chatbot.git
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
   pip install -r backend/requirements.txt
   ```

4. **Configure your API Key**
   ```bash
   cp backend/config.example.py backend/config.py
   ```
   Then open `backend/config.py` and replace `YOUR_OPENAI_API_KEY_HERE` with your actual OpenAI API key.

5. **Run the server**
   ```bash
   cd backend
   python app.py
   ```

6. **Open in browser**
   Navigate to [http://127.0.0.1:5000](http://127.0.0.1:5000)

---

## 📁 Project Structure

```
chatbot/
├── backend/
│   ├── app.py              # Flask server & API routes
│   ├── config.example.py   # Config template (copy to config.py)
│   ├── requirements.txt    # Python dependencies
│   └── conversation.json   # Local chat storage (auto-generated)
├── frontend/
│   ├── index.html          # Main UI
│   ├── style.css           # Styles
│   └── app.js              # Client-side logic
├── .gitignore
└── README.md
```

---

## ⚠️ Important

> **Never commit your `config.py`** — it contains your API key. It is excluded via `.gitignore`.

---

## 📄 License

MIT License — feel free to use and modify.
