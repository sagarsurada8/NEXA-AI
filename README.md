# Nexa AI — Spatial Intelligence Studio

A modern, animated AI Chatbot workspace and multi-provider Flask backend featuring an interactive **Three.js 3D neural background**, bespoke geometric SVG logo, spatial glassmorphic UI, real-time API key verification, multi-turn conversation memory, voice I/O, and Markdown/LaTeX rendering.

---

## Key Features

### Spatial Glassmorphism & Three.js 3D Engine
- **Interactive Three.js Neural Field**: Real-time 3D particle constellation, dynamic synapse connections, and a rotating holographic icosahedron core that responds to mouse parallax, light/dark themes, and AI thinking/voice states.
- **Custom Animated Brand Logo**: Geometric Nexa AI prism SVG emblem with orbital animation and matching SVG favicon.
- **Dark & Light Themes**: Seamless theme switching across UI tokens and the Three.js 3D scene.
- **Responsive Dual-Drawer Workspace**: Collapsible sidebar with conversation search, double-click rename, and studio settings drawer.

### Reliable API Key Management & Multi-Provider Routing
- **OpenAI & Google Gemini Support**: Instant provider tab switching (`gpt-4o-mini`, `gpt-4o`, `gpt-4.1-mini`, `gpt-4.1`, `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`).
- **Live Key Verification (`/api/verify-key`)**: Test your API key (or `.env` fallback) directly from Studio Settings and dynamically discover supported models.
- **Smart Validation & `.env` Fallback (`/api/status`)**: Automatically sanitizes whitespace/quotes, detects cross-provider key mixups (`sk-` vs `AIza`), and surfaces clear status indicators without exposing server secrets.
- **Multi-Turn Context**: Sends prior session turns to both OpenAI and Gemini for coherent follow-up answers.

### Rich Rendering & Voice Tools
- **Markdown, Code & LaTeX**: Powered by `marked.js`, `highlight.js`, and `KaTeX`, with per-block language headers and one-click copy.
- **Voice Input & Read Aloud**: Web Speech API dictation (`STT`) and speech synthesis (`TTS`).
- **Export & Local Persistence**: Conversations and browser keys stay in `localStorage`, with one-click Markdown transcript export.

---

## Project Structure

```text
├── .env                  # Optional server-side API key fallback (OPENAI_API_KEY / GEMINI_API_KEY)
├── requirements.txt      # Python dependencies
├── app.py                # Flask server (/chat, /api/status, /api/verify-key)
├── chatbot.py            # OpenAI & Google Gemini router, validation, and history formatting
└── static/
    ├── index.html        # Single-page studio layout & SVG logo
    ├── css/
    │   └── style.css     # Spatial glassmorphism theme, animations, responsive rules
    └── js/
        ├── three-bg.js   # Three.js 3D neural particles & holographic core controller
        └── app.js        # Chat session manager, key verification, Markdown/KaTeX/Voice
```

---

## Running Locally

1. **Activate the virtual environment** (Windows PowerShell):
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```
2. **Install dependencies** (if needed):
   ```powershell
   pip install -r requirements.txt
   ```
3. **Start the Flask server**:
   ```powershell
   python app.py
   ```
4. **Open in browser**:
   Navigate to `http://127.0.0.1:5000`.
