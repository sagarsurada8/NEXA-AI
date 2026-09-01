<<<<<<< HEAD
# AuraChat - Premium AI Chatbot Interface & Dynamic Backend Proxy

A state-of-the-art, high-performance, and beautifully designed AI Chatbot interface and dynamic proxy. Built with a Flask backend and a modern glassmorphic vanilla JavaScript frontend, AuraChat provides a seamless and configurable chat environment for interacting with top-tier AI models from **OpenAI** and **Google Gemini**.

Designed to impress recruiters, this portfolio project demonstrates clean code structure, modular design, full parameter control, voice interactions (speech-to-text & text-to-speech), Markdown/LaTeX rendering, session management stored in browser localStorage, and robust server error boundary handling.

---

## 🌟 Key Features

### 🖥️ Stunning Glassmorphic Interface
- **Premium Aesthetics**: A responsive visual design using vibrant radial background meshes, backdrop filters, clean border systems, and smooth transitions.
- **Dynamic Light/Dark Themes**: One-click switching that instantly adapts color tokens and syntax highlighting styles, saved to local device preferences.
- **Collapsible Sidebar Layouts**: Dual-sidebar design that collapses dynamically on tablet and mobile viewports.

### ⚙️ Full Parameter Control Panel
- **Multi-Provider Support**: Dropdown selector to switch between **OpenAI** and **Google Gemini** API integration dynamically.
- **Dynamic Key Management**: Safe and local storage of API keys inside the recruiter's browser (`localStorage`). Bypasses hardcoded server keys, ensuring security and ease of testing.
- **Configurable Sliders**: Custom range controls for **Temperature** (0.0 to 1.5 - precise vs. creative) and **Max Output Tokens**.
- **System Instructions / Persona Presets**: Instantly update the model's behavior using pre-configured presets (e.g., *Senior Software Engineer*, *Data Analyst*, *Sassy Assistant*) or enter custom system prompts.

### 📝 Rich Content & Media Rendering
- **Advanced Markdown Parsing**: Renders headings, lists, tables, bold text, and hyperlinks seamlessly.
- **Code Block Syntax Highlighting**: Leverages `highlight.js` to automatically detect and highlight languages (Python, JS, HTML, Bash, etc.) inside styled code cards.
- **Interactive Code Actions**: Each code card includes a floating language badge and a "Copy Code" button.
- **Math/LaTeX Rendering**: Utilizes `KaTeX` to dynamically format mathematical symbols and block equations (e.g., \(E=mc^2\) or multi-line mathematical proofs).

### 🎙️ Interactive Voice Modules
- **Speech-to-Text (STT)**: Built-in microphone toggle using browser Web Speech API for voice dictation.
- **Text-to-Speech (TTS)**: Voice synthesis toggle allowing AuraChat to read assistant responses aloud in real-time, with play/stop control on individual bubbles.

### 💾 Session History Manager
- **Local Conversational Logs**: Saves all active chat threads, custom prompt configs, and message histories locally.
- **Thread CRUD**: Easily start new chats, double-click conversation items in the sidebar to rename them, and delete active sessions.
- **Export Transcripts**: Export the current chat history as a clean, professionally formatted Markdown document (`.md`) with a single click.

---

## 🛠️ Tech Stack

- **Backend**: Python 3.12, Flask, Flask-CORS, Python-Dotenv, OpenAI SDK (v1.x+), Google GenerativeAI SDK
- **Frontend**: Semantic HTML5, Vanilla CSS3 (Custom Variables, Flexbox, Grid, Animations), Vanilla JavaScript ES6
- **Integrations**: Marked.js (Markdown), Highlight.js (Code highlighting), KaTeX (LaTeX math), Lucide (SVG Icons)

---

## 📂 Project Structure

```text
├── .env                  # Server-side API key configuration fallback
├── requirements.txt      # Python dependencies
├── app.py                # Flask entry point & route definitions
├── chatbot.py            # API request controller (OpenAI/Gemini router)
└── static/               # Frontend Static Assets
    ├── index.html        # Main single page application HTML template
    ├── css/
    │   └── style.css     # UI design system, glassmorphic layout, and themes
    └── js/
        └── app.js        # Session controller, voice API, and Marked/KaTeX parser
```

---

## 🚀 Getting Started

### Prerequisites
- Python 3.10 or higher installed.
- A modern web browser (Google Chrome or Microsoft Edge recommended for voice Speech-to-Text features).

### Installation & Run

1. **Clone or navigate** to the project directory:
   ```bash
   cd "ai chat bot"
   ```

2. **Activate the Virtual Environment**:
   * **Windows** (PowerShell):
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   * **Linux/macOS**:
     ```bash
     source venv/bin/activate
     ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the Flask Development Server**:
   ```bash
   python app.py
   ```

5. **Open in Browser**:
   Open your browser and navigate to `http://127.0.0.1:5000`.

---

## 🔑 Recruiter Configuration Guide

To test the application, you can:
1. Open the **Parameter Settings panel** (gear/sliders icon in the top navbar).
2. Choose your preferred **API Provider** (OpenAI or Gemini).
3. Paste your **API Key** into the input field (it will be saved locally inside your browser and will not be leaked or exposed).
4. Select a model version and send a message!
=======
# ai_chatbot
>>>>>>> d57c2bd8700144d7fffabf778afc5f72afe5a1bf
