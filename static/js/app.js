// Nexa AI — Spatial Intelligence Studio Core Controller
document.addEventListener("DOMContentLoaded", () => {
    // STATE VARIABLES
    let sessions = [];
    let activeSessionId = null;
    let isRecording = false;
    let recognition = null;
    let isTtsGlobalEnabled = true;
    let isSending = false;
    let envKeyStatus = { openai: false, gemini: false };
    let verifiedProviders = { openai: null, gemini: null }; // null | true | false

    // DOM ELEMENTS
    const sidebar = document.getElementById("sidebar");
    const mobileBackdrop = document.getElementById("mobile-backdrop");
    const toggleSidebarBtn = document.getElementById("toggle-sidebar-btn");
    const closeSidebarBtn = document.getElementById("close-sidebar-btn");
    const configPanel = document.getElementById("config-panel");
    const toggleConfigBtn = document.getElementById("toggle-config-btn");
    const closeConfigBtn = document.getElementById("close-config-btn");
    const fxToggleBtn = document.getElementById("fx-toggle-btn");
    const themeToggleBtn = document.getElementById("theme-toggle-btn");
    const ttsGlobalBtn = document.getElementById("tts-global-btn");

    const newChatBtn = document.getElementById("new-chat-btn");
    const historySearchInput = document.getElementById("history-search-input");
    const historyCount = document.getElementById("history-count");
    const chatHistoryList = document.getElementById("chat-history-list");
    const currentChatTitle = document.getElementById("current-chat-title");
    const navbarModelBadge = document.getElementById("navbar-model-badge");
    const apiStatusPill = document.getElementById("api-status-pill");

    const chatViewport = document.getElementById("chat-viewport");
    const welcomeContainer = document.getElementById("welcome-container");
    const messagesList = document.getElementById("messages-list");
    const welcomeCards = document.querySelectorAll(".welcome-card");

    const messageInput = document.getElementById("message-input");
    const charCounter = document.getElementById("char-counter");
    const sendBtn = document.getElementById("send-btn");
    const voiceInputBtn = document.getElementById("voice-input-btn");
    const toastContainer = document.getElementById("toast-container");

    // Configuration inputs
    const providerTabs = document.querySelectorAll(".provider-tab");
    const providerSelect = document.getElementById("provider-select");
    const apiKeyInput = document.getElementById("api-key-input");
    const clearKeyBtn = document.getElementById("clear-key-btn");
    const verifyKeyBtn = document.getElementById("verify-key-btn");
    const keyStatusBanner = document.getElementById("key-status-banner");
    const keyStatusText = document.getElementById("key-status-text");
    const toggleKeyVisibilityBtn = document.getElementById("toggle-key-visibility-btn");
    const modelSelect = document.getElementById("model-select");
    const temperatureSlider = document.getElementById("temperature-slider");
    const temperatureVal = document.getElementById("temperature-val");
    const maxTokensSlider = document.getElementById("max-tokens-slider");
    const maxTokensVal = document.getElementById("max-tokens-val");
    const personaPresets = document.getElementById("persona-presets");
    const systemPromptTextarea = document.getElementById("system-prompt-textarea");
    const exportChatBtn = document.getElementById("export-chat-btn");
    const clearAllDataBtn = document.getElementById("clear-all-data-btn");

    // MODEL CATALOG
    const modelsByProvider = {
        openai: [
            { id: "gpt-4o-mini", name: "GPT-4o Mini (Fast)" },
            { id: "gpt-4o", name: "GPT-4o (Flagship)" },
            { id: "gpt-4.1-mini", name: "GPT-4.1 Mini" },
            { id: "gpt-4.1", name: "GPT-4.1" },
            { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo (Legacy)" },
        ],
        gemini: [
            { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash Lite (Recommended)" },
            { id: "gemini-3.5-flash", name: "Gemini 3.5 Flash" },
            { id: "gemini-3.5-pro", name: "Gemini 3.5 Pro" },
            { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash" },
            { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro" },
        ],
    };

    // SYSTEM PERSONA PRESETS
    const personaPresetsMap = {
        default: "You are Nexa AI, a helpful, concise, and knowledgeable AI assistant. Provide clear, well-structured answers.",
        coder: "You are an expert Senior Fullstack Engineer. Write clean, modular, production-ready code with clear explanations and edge-case handling.",
        analyst: "You are a senior data analyst and researcher. Structure findings clearly with bullet points, tables, and explicit caveats.",
        creative: "You are a creative writer and product strategist. Provide vivid, imaginative, and original ideas.",
        sassy: "You are a witty, slightly sarcastic AI assistant. Be genuinely helpful while keeping the banter sharp and playful.",
    };

    const AI_AVATAR_SVG = `
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="msgBadgeGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#22d3ee"/>
                    <stop offset="50%" stop-color="#6366f1"/>
                    <stop offset="100%" stop-color="#c084fc"/>
                </linearGradient>
            </defs>
            <polygon points="32,6 54,19 54,45 32,58 10,45 10,19" stroke="url(#msgBadgeGrad)" stroke-width="3" fill="rgba(15,23,42,0.45)"/>
            <path d="M22 41V23L42 41V23" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `;

    // HELPERS
    function sanitizeKeyInput(val) {
        if (!val || typeof val !== "string") return "";
        return val.trim().replace(/^["']|["']$/g, "");
    }

    function getStoredKeys() {
        try {
            return JSON.parse(localStorage.getItem("aurachat-apikeys") || "{}");
        } catch {
            return {};
        }
    }

    function setStoredKey(provider, value) {
        const keys = getStoredKeys();
        const cleaned = sanitizeKeyInput(value);
        if (cleaned) {
            keys[provider] = cleaned;
        } else {
            delete keys[provider];
        }
        localStorage.setItem("aurachat-apikeys", JSON.stringify(keys));
    }

    function showToast(message, type = "info") {
        if (!toastContainer) return;
        const iconMap = {
            success: "check-circle-2",
            error: "alert-circle",
            info: "sparkles",
        };
        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<i data-lucide="${iconMap[type] || "info"}"></i><span></span>`;
        toast.querySelector("span").textContent = message;
        toastContainer.appendChild(toast);
        lucide.createIcons({ nodes: [toast] });

        setTimeout(() => {
            toast.classList.add("toast-exit");
            toast.addEventListener("animationend", () => toast.remove(), { once: true });
        }, 3200);
    }

    // INITIALIZATION
    function init() {
        lucide.createIcons();

        marked.setOptions({
            breaks: true,
            gfm: true,
        });

        // Theme
        const savedTheme = localStorage.getItem("aurachat-theme") || "dark";
        document.documentElement.setAttribute("data-theme", savedTheme);
        window.NexaThreeScene?.setTheme(savedTheme);

        // Collapse config drawer by default on narrower screens
        if (window.innerWidth <= 1080) {
            configPanel.classList.add("collapsed");
        }

        setupSpeechRecognition();
        loadCredentials();
        loadSessionsFromStorage();

        const activeSession = sessions.find((s) => s.id === activeSessionId);
        if (activeSession) {
            restoreSessionControls(activeSession);
        } else {
            syncProviderUI(providerSelect.value);
        }

        bindEvents();
        updateUI();
        fetchServerApiStatus();
    }

    async function fetchServerApiStatus() {
        try {
            const resp = await fetch("/api/status");
            if (!resp.ok) throw new Error("Status unavailable");
            const data = await resp.json();
            envKeyStatus = data.env_keys || { openai: false, gemini: false };
        } catch (err) {
            console.warn("Could not fetch server /api/status:", err);
        }
        updateApiKeyStatusUI();
    }

    function detectKeyMismatch(provider, key) {
        if (!key) return null;
        if (provider === "openai" && key.startsWith("AIza")) {
            return "This looks like a Gemini key ('AIza...'). Switch provider to Google Gemini.";
        }
        if (provider === "gemini" && key.startsWith("sk-")) {
            return "This looks like an OpenAI key ('sk-...'). Switch provider to OpenAI.";
        }
        return null;
    }

    function updateApiKeyStatusUI(customMessage = null, forceState = null) {
        const provider = providerSelect.value;
        const localKey = sanitizeKeyInput(apiKeyInput.value);
        const hasEnv = Boolean(envKeyStatus[provider]);
        const mismatch = detectKeyMismatch(provider, localKey);
        const providerLabel = provider === "openai" ? "OpenAI" : "Google Gemini";

        const pillText = apiStatusPill.querySelector(".pill-text");
        apiStatusPill.classList.remove("status-ok", "status-env", "status-missing", "status-error", "status-checking");
        keyStatusBanner.classList.remove("success", "warning", "error", "info");

        let bannerIcon = "info";
        if (forceState === "error" || mismatch) {
            apiStatusPill.classList.add("status-error");
            pillText.textContent = mismatch ? "Key Mismatch" : "Key Error";
            keyStatusBanner.classList.add("error");
            keyStatusText.textContent = mismatch || customMessage || "API key verification failed.";
            bannerIcon = "alert-triangle";
        } else if (forceState === "verified") {
            apiStatusPill.classList.add("status-ok");
            pillText.textContent = `${providerLabel} Verified`;
            keyStatusBanner.classList.add("success");
            keyStatusText.textContent = customMessage || `${providerLabel} API key is verified and ready.`;
            bannerIcon = "check-circle-2";
        } else if (localKey) {
            if (verifiedProviders[provider] === true) {
                apiStatusPill.classList.add("status-ok");
                pillText.textContent = `${providerLabel} Ready`;
                keyStatusBanner.classList.add("success");
                keyStatusText.textContent = customMessage || `${providerLabel} local key verified and saved in browser.`;
                bannerIcon = "check-circle-2";
            } else {
                apiStatusPill.classList.add("status-ok");
                pillText.textContent = "Local Key Set";
                keyStatusBanner.classList.add("info");
                keyStatusText.textContent = `Local ${providerLabel} key saved. Click "Verify API Key" to test connectivity.`;
                bannerIcon = "key-round";
            }
        } else if (hasEnv) {
            apiStatusPill.classList.add("status-env");
            pillText.textContent = "Server .env Key";
            keyStatusBanner.classList.add("success");
            keyStatusText.textContent = `Using server .env ${providerLabel} key automatically. You can override it above or click Verify.`;
            bannerIcon = "server";
        } else {
            apiStatusPill.classList.add("status-missing");
            pillText.textContent = "Add API Key";
            keyStatusBanner.classList.add("warning");
            keyStatusText.textContent = `No ${providerLabel} API key found. Paste your key above or configure ${provider === "openai" ? "OPENAI_API_KEY" : "GEMINI_API_KEY"} in .env.`;
            bannerIcon = "alert-circle";
        }

        const iconEl = keyStatusBanner.querySelector("i");
        if (iconEl) {
            iconEl.setAttribute("data-lucide", bannerIcon);
            lucide.createIcons({ nodes: [keyStatusBanner] });
        }
    }

    async function verifyCurrentApiKey() {
        const provider = providerSelect.value;
        const localKey = sanitizeKeyInput(apiKeyInput.value);
        const mismatch = detectKeyMismatch(provider, localKey);
        if (mismatch) {
            updateApiKeyStatusUI(mismatch, "error");
            showToast(mismatch, "error");
            return;
        }

        verifyKeyBtn.disabled = true;
        const btnSpan = verifyKeyBtn.querySelector("span");
        const prevText = btnSpan.textContent;
        btnSpan.textContent = "Verifying...";

        try {
            const resp = await fetch("/api/verify-key", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    provider,
                    api_key: localKey || null,
                }),
            });
            const data = await resp.json();

            if (!resp.ok || !data.valid) {
                verifiedProviders[provider] = false;
                const errMsg = data.error || "Key verification failed.";
                updateApiKeyStatusUI(errMsg, "error");
                showToast(errMsg, "error");
                return;
            }

            verifiedProviders[provider] = true;
            if (Array.isArray(data.models) && data.models.length > 0) {
                mergeProviderModels(provider, data.models);
            }
            updateApiKeyStatusUI(data.message, "verified");
            showToast(data.message, "success");
        } catch (err) {
            verifiedProviders[provider] = false;
            const msg = `Could not reach backend server: ${err.message}`;
            updateApiKeyStatusUI(msg, "error");
            showToast(msg, "error");
        } finally {
            verifyKeyBtn.disabled = false;
            btnSpan.textContent = prevText;
        }
    }

    function mergeProviderModels(provider, discoveredIds) {
        if (!Array.isArray(discoveredIds) || discoveredIds.length === 0) return;
        const discoveredSet = new Set(discoveredIds);
        const base = modelsByProvider[provider] || [];
        const supportedBase = base.filter((m) => discoveredSet.has(m.id));
        const baseIds = new Set(supportedBase.map((m) => m.id));
        const additions = discoveredIds
            .filter((id) => !baseIds.has(id))
            .slice(0, 12)
            .map((id) => ({ id, name: `${id} (Verified)` }));

        const merged = [...supportedBase, ...additions];
        if (merged.length > 0) {
            const currentVal = modelSelect.value;
            modelsByProvider[provider] = merged;
            populateModels(provider);
            if ([...modelSelect.options].some((o) => o.value === currentVal)) {
                modelSelect.value = currentVal;
            } else {
                saveActiveSessionSettings();
                navbarModelBadge.textContent = modelSelect.options[modelSelect.selectedIndex]?.text || modelSelect.value;
            }
        }
    }

    function openSettingsDrawer(focusKey = false) {
        configPanel.classList.remove("collapsed");
        if (focusKey) {
            setTimeout(() => {
                apiKeyInput.focus();
                apiKeyInput.select();
            }, 220);
        }
    }

    function syncProviderUI(provider) {
        providerSelect.value = provider;
        providerTabs.forEach((tab) => {
            tab.classList.toggle("active", tab.dataset.provider === provider);
        });
        apiKeyInput.placeholder =
            provider === "openai"
                ? "sk-proj-... (or leave blank for .env)"
                : "AIza... (or leave blank for .env)";

        populateModels(provider);
        const keys = getStoredKeys();
        apiKeyInput.value = keys[provider] || "";
        updateApiKeyStatusUI();
    }

    // EVENT BINDINGS
    function bindEvents() {
        toggleSidebarBtn.addEventListener("click", () => {
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle("active");
                mobileBackdrop.classList.toggle("active", sidebar.classList.contains("active"));
            } else {
                sidebar.classList.toggle("desktop-collapsed");
            }
        });

        closeSidebarBtn.addEventListener("click", () => {
            sidebar.classList.remove("active");
            mobileBackdrop.classList.remove("active");
        });

        mobileBackdrop.addEventListener("click", () => {
            sidebar.classList.remove("active");
            mobileBackdrop.classList.remove("active");
        });

        toggleConfigBtn.addEventListener("click", () => {
            configPanel.classList.toggle("collapsed");
        });

        closeConfigBtn.addEventListener("click", () => {
            configPanel.classList.add("collapsed");
        });

        apiStatusPill.addEventListener("click", () => openSettingsDrawer(true));

        fxToggleBtn.addEventListener("click", () => {
            const enabled = window.NexaThreeScene?.toggleEnabled();
            fxToggleBtn.classList.toggle("active-fx", Boolean(enabled));
            showToast(enabled ? "3D Neural Field enabled" : "3D Neural Field paused", "info");
        });

        themeToggleBtn.addEventListener("click", () => {
            const currentTheme = document.documentElement.getAttribute("data-theme");
            const newTheme = currentTheme === "dark" ? "light" : "dark";
            document.documentElement.setAttribute("data-theme", newTheme);
            localStorage.setItem("aurachat-theme", newTheme);
            window.NexaThreeScene?.setTheme(newTheme);
        });

        ttsGlobalBtn.addEventListener("click", () => {
            isTtsGlobalEnabled = !isTtsGlobalEnabled;
            if (!isTtsGlobalEnabled && window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
            updateTtsIcon();
            showToast(isTtsGlobalEnabled ? "Voice read-aloud enabled" : "Voice read-aloud muted", "info");
        });

        // Provider switching (tabs & hidden select)
        providerTabs.forEach((tab) => {
            tab.addEventListener("click", () => {
                const nextProvider = tab.dataset.provider;
                if (providerSelect.value === nextProvider) return;
                syncProviderUI(nextProvider);
                saveActiveSessionSettings();
            });
        });

        providerSelect.addEventListener("change", (e) => {
            syncProviderUI(e.target.value);
            saveActiveSessionSettings();
        });

        apiKeyInput.addEventListener("input", () => {
            const provider = providerSelect.value;
            const cleaned = sanitizeKeyInput(apiKeyInput.value);
            setStoredKey(provider, cleaned);
            verifiedProviders[provider] = null;
            updateApiKeyStatusUI();
        });

        apiKeyInput.addEventListener("blur", () => {
            const cleaned = sanitizeKeyInput(apiKeyInput.value);
            if (apiKeyInput.value !== cleaned) {
                apiKeyInput.value = cleaned;
            }
        });

        clearKeyBtn.addEventListener("click", () => {
            const provider = providerSelect.value;
            apiKeyInput.value = "";
            setStoredKey(provider, "");
            verifiedProviders[provider] = null;
            updateApiKeyStatusUI();
            showToast(`Cleared local ${provider === "openai" ? "OpenAI" : "Gemini"} key`, "info");
        });

        verifyKeyBtn.addEventListener("click", verifyCurrentApiKey);

        toggleKeyVisibilityBtn.addEventListener("click", () => {
            const type = apiKeyInput.type === "password" ? "text" : "password";
            apiKeyInput.type = type;
            const eyeIcon = toggleKeyVisibilityBtn.querySelector("i");
            eyeIcon.setAttribute("data-lucide", type === "text" ? "eye-off" : "eye");
            lucide.createIcons({ nodes: [toggleKeyVisibilityBtn] });
        });

        modelSelect.addEventListener("change", saveActiveSessionSettings);

        temperatureSlider.addEventListener("input", (e) => {
            temperatureVal.textContent = e.target.value;
            saveActiveSessionSettings();
        });

        maxTokensSlider.addEventListener("input", (e) => {
            maxTokensVal.textContent = e.target.value;
            saveActiveSessionSettings();
        });

        personaPresets.addEventListener("change", (e) => {
            const val = e.target.value;
            if (val !== "custom") {
                systemPromptTextarea.value = personaPresetsMap[val] || "";
            }
            saveActiveSessionSettings();
        });

        systemPromptTextarea.addEventListener("input", () => {
            personaPresets.value = "custom";
            saveActiveSessionSettings();
        });

        historySearchInput.addEventListener("input", renderSessionHistoryList);

        exportChatBtn.addEventListener("click", exportConversation);
        clearAllDataBtn.addEventListener("click", clearAllData);
        newChatBtn.addEventListener("click", createNewSession);

        messageInput.addEventListener("input", handleInputResize);
        messageInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        sendBtn.addEventListener("click", sendMessage);
        voiceInputBtn.addEventListener("click", toggleVoiceRecording);

        welcomeCards.forEach((card) => {
            card.addEventListener("click", () => {
                const prompt = card.getAttribute("data-prompt");
                messageInput.value = prompt;
                handleInputResize();
                sendMessage();
            });
        });
    }

    // SPEECH RECOGNITION (STT)
    function setupSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            voiceInputBtn.style.display = "none";
            return;
        }

        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = "en-US";

        recognition.onstart = () => {
            isRecording = true;
            voiceInputBtn.classList.add("recording");
            window.NexaThreeScene?.setState("recording");
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            messageInput.value = (messageInput.value + " " + transcript).trim();
            handleInputResize();
        };

        recognition.onerror = (e) => {
            console.error("Speech recognition error", e);
            stopRecording();
        };

        recognition.onend = () => {
            stopRecording();
        };
    }

    function toggleVoiceRecording() {
        if (!recognition) return;
        if (isRecording) {
            recognition.stop();
        } else {
            try {
                recognition.start();
            } catch (e) {
                console.error("Error starting speech recognition", e);
            }
        }
    }

    function stopRecording() {
        isRecording = false;
        voiceInputBtn.classList.remove("recording");
        if (!isSending) {
            window.NexaThreeScene?.setState("idle");
        }
    }

    // TEXT TO SPEECH (TTS)
    function speakText(text) {
        if (!isTtsGlobalEnabled || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();

        const cleanText = text
            .replace(/```[\s\S]*?```/g, " Code block omitted. ")
            .replace(/[#>*_`]/g, "")
            .replace(/<\/?[^>]+(>|$)/g, "")
            .trim();
        if (!cleanText) return;

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = 1.05;
        const voices = window.speechSynthesis.getVoices();
        const enVoice = voices.find((v) => v.lang.startsWith("en-") && !v.name.includes("Google"));
        if (enVoice) utterance.voice = enVoice;
        window.speechSynthesis.speak(utterance);
    }

    function updateTtsIcon() {
        ttsGlobalBtn.querySelector(".voice-on-icon").style.display = isTtsGlobalEnabled ? "block" : "none";
        ttsGlobalBtn.querySelector(".voice-off-icon").style.display = isTtsGlobalEnabled ? "none" : "block";
    }

    // CREDENTIALS & MODELS
    function loadCredentials() {
        const keys = getStoredKeys();
        const savedProvider = localStorage.getItem("aurachat-active-provider") || "openai";
        providerSelect.value = savedProvider;
        apiKeyInput.value = keys[savedProvider] || "";
    }

    function populateModels(provider) {
        modelSelect.innerHTML = "";
        const list = modelsByProvider[provider] || [];
        list.forEach((m) => {
            const opt = document.createElement("option");
            opt.value = m.id;
            opt.textContent = m.name;
            modelSelect.appendChild(opt);
        });
    }

    // SESSION MANAGEMENT
    function loadSessionsFromStorage() {
        const stored = localStorage.getItem("aurachat-sessions");
        if (stored) {
            try {
                sessions = JSON.parse(stored) || [];
            } catch {
                sessions = [];
            }
        }

        const legacyGeminiModelMap = {
            "gemini-1.5-flash": "gemini-3.5-flash-lite",
            "gemini-1.5-flash-latest": "gemini-3.5-flash-lite",
            "gemini-1.5-pro": "gemini-3.5-pro",
            "gemini-1.5-pro-latest": "gemini-3.5-pro",
            "gemini-pro": "gemini-3.5-flash-lite",
        };
        let migrated = false;
        sessions.forEach((s) => {
            if (s.model && legacyGeminiModelMap[s.model]) {
                s.model = legacyGeminiModelMap[s.model];
                migrated = true;
            }
        });
        if (migrated) {
            saveSessionsToStorage();
        }

        if (sessions.length === 0) {
            const newSession = createSessionObject("New Conversation");
            sessions.push(newSession);
            saveSessionsToStorage();
        }

        activeSessionId = localStorage.getItem("aurachat-active-id") || sessions[0].id;
        if (!sessions.some((s) => s.id === activeSessionId)) {
            activeSessionId = sessions[0].id;
            localStorage.setItem("aurachat-active-id", activeSessionId);
        }
    }

    function saveSessionsToStorage() {
        localStorage.setItem("aurachat-sessions", JSON.stringify(sessions));
    }

    function createSessionObject(title = "New Conversation") {
        const provider = providerSelect.value || "openai";
        const defaultModel = (modelsByProvider[provider] && modelsByProvider[provider][0]?.id) || "gpt-4o-mini";
        return {
            id: "session_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9),
            title,
            provider,
            model: modelSelect.value || defaultModel,
            temperature: parseFloat(temperatureSlider.value || "0.7"),
            maxTokens: parseInt(maxTokensSlider.value || "1024", 10),
            systemPrompt: systemPromptTextarea.value || personaPresetsMap.default,
            messages: [],
        };
    }

    function restoreSessionControls(session) {
        const provider = session.provider || "openai";
        syncProviderUI(provider);

        if (session.model && [...modelSelect.options].some((o) => o.value === session.model)) {
            modelSelect.value = session.model;
        } else if (modelSelect.options.length > 0) {
            session.model = modelSelect.options[0].value;
        }

        const temp = session.temperature !== undefined ? session.temperature : 0.7;
        temperatureSlider.value = temp;
        temperatureVal.textContent = temp;

        const maxTok = session.maxTokens || 1024;
        maxTokensSlider.value = maxTok;
        maxTokensVal.textContent = maxTok;

        const promptText = session.systemPrompt || personaPresetsMap.default;
        systemPromptTextarea.value = promptText;

        let matchedPreset = "custom";
        for (const [key, val] of Object.entries(personaPresetsMap)) {
            if (val === promptText) {
                matchedPreset = key;
                break;
            }
        }
        personaPresets.value = matchedPreset;
    }

    function createNewSession() {
        const newSession = createSessionObject("New Conversation");
        sessions.unshift(newSession);
        activeSessionId = newSession.id;

        saveSessionsToStorage();
        localStorage.setItem("aurachat-active-id", activeSessionId);

        personaPresets.value = "default";
        systemPromptTextarea.value = personaPresetsMap.default;
        temperatureSlider.value = "0.7";
        temperatureVal.textContent = "0.7";
        maxTokensSlider.value = "1024";
        maxTokensVal.textContent = "1024";

        updateUI();
        messageInput.focus();

        sidebar.classList.remove("active");
        mobileBackdrop.classList.remove("active");
    }

    function selectSession(id) {
        activeSessionId = id;
        localStorage.setItem("aurachat-active-id", activeSessionId);

        const activeSession = sessions.find((s) => s.id === activeSessionId);
        if (activeSession) {
            restoreSessionControls(activeSession);
        }

        updateUI();
        sidebar.classList.remove("active");
        mobileBackdrop.classList.remove("active");
    }

    function deleteSession(id, event) {
        if (event) event.stopPropagation();

        if (sessions.length <= 1) {
            showToast("Keep at least one active conversation.", "info");
            return;
        }

        const index = sessions.findIndex((s) => s.id === id);
        if (index > -1) {
            sessions.splice(index, 1);
            if (activeSessionId === id) {
                activeSessionId = sessions[0].id;
                localStorage.setItem("aurachat-active-id", activeSessionId);
                restoreSessionControls(sessions[0]);
            }
            saveSessionsToStorage();
            updateUI();
        }
    }

    function renameSession(id, newTitle) {
        const session = sessions.find((s) => s.id === id);
        if (session && newTitle.trim()) {
            session.title = newTitle.trim();
            saveSessionsToStorage();
            updateUI();
        }
    }

    function saveActiveSessionSettings() {
        const session = sessions.find((s) => s.id === activeSessionId);
        if (session) {
            session.provider = providerSelect.value;
            session.model = modelSelect.value;
            session.temperature = parseFloat(temperatureSlider.value);
            session.maxTokens = parseInt(maxTokensSlider.value, 10);
            session.systemPrompt = systemPromptTextarea.value;
            saveSessionsToStorage();

            localStorage.setItem("aurachat-active-provider", providerSelect.value);
            navbarModelBadge.textContent = modelSelect.options[modelSelect.selectedIndex]?.text || modelSelect.value;
        }
    }

    // UI RENDERING
    function updateUI() {
        const activeSession = sessions.find((s) => s.id === activeSessionId);
        if (!activeSession) return;

        renderSessionHistoryList();

        currentChatTitle.textContent = activeSession.title;
        navbarModelBadge.textContent = modelSelect.options[modelSelect.selectedIndex]?.text || activeSession.model || "Select Model";

        const hasMessages = activeSession.messages.length > 0;
        window.NexaThreeScene?.setHasMessages(hasMessages);

        if (!hasMessages) {
            welcomeContainer.style.display = "block";
            messagesList.innerHTML = "";
        } else {
            welcomeContainer.style.display = "none";
            renderMessages(activeSession.messages);
        }

        chatViewport.scrollTop = chatViewport.scrollHeight;
        updateTtsIcon();
    }

    function renderSessionHistoryList() {
        const query = (historySearchInput?.value || "").trim().toLowerCase();
        const filtered = query
            ? sessions.filter((s) => s.title.toLowerCase().includes(query))
            : sessions;

        historyCount.textContent = String(sessions.length);
        chatHistoryList.innerHTML = "";

        filtered.forEach((s) => {
            const li = document.createElement("li");
            li.className = `chat-history-item ${s.id === activeSessionId ? "active" : ""}`;
            li.addEventListener("click", () => selectSession(s.id));

            const leftDiv = document.createElement("div");
            leftDiv.className = "history-item-left";

            const chatIcon = document.createElement("i");
            chatIcon.setAttribute("data-lucide", "message-square");
            leftDiv.appendChild(chatIcon);

            const titleSpan = document.createElement("span");
            titleSpan.className = "history-title";
            titleSpan.textContent = s.title;
            titleSpan.title = "Double-click to rename";

            titleSpan.addEventListener("dblclick", (e) => {
                e.stopPropagation();
                const input = document.createElement("input");
                input.type = "text";
                input.className = "history-edit-input";
                input.value = s.title;
                leftDiv.replaceChild(input, titleSpan);
                input.focus();
                input.select();

                let saved = false;
                function saveRename() {
                    if (saved) return;
                    saved = true;
                    renameSession(s.id, input.value);
                }

                input.addEventListener("keydown", (ke) => {
                    if (ke.key === "Enter") saveRename();
                    if (ke.key === "Escape") {
                        saved = true;
                        updateUI();
                    }
                });
                input.addEventListener("blur", saveRename);
            });

            leftDiv.appendChild(titleSpan);
            li.appendChild(leftDiv);

            const actionsDiv = document.createElement("div");
            actionsDiv.className = "history-item-actions";

            const delBtn = document.createElement("button");
            delBtn.className = "item-action-btn delete-btn";
            delBtn.title = "Delete Conversation";
            delBtn.innerHTML = `<i data-lucide="trash-2"></i>`;
            delBtn.addEventListener("click", (e) => deleteSession(s.id, e));

            actionsDiv.appendChild(delBtn);
            li.appendChild(actionsDiv);
            chatHistoryList.appendChild(li);
        });

        lucide.createIcons({ nodes: [chatHistoryList] });
    }

    function renderMessages(messages) {
        messagesList.innerHTML = "";

        messages.forEach((msg) => {
            const wrapper = document.createElement("div");
            wrapper.className = `message-wrapper ${msg.role}`;

            if (msg.role === "assistant") {
                const avatar = document.createElement("div");
                avatar.className = "ai-avatar-badge";
                avatar.innerHTML = AI_AVATAR_SVG;
                wrapper.appendChild(avatar);
            }

            const bubble = document.createElement("div");
            bubble.className = `message-bubble ${msg.isError ? "error-bubble" : ""}`;
            bubble.innerHTML = marked.parse(msg.content || "");

            // Syntax highlighting & copy headers for code blocks
            bubble.querySelectorAll("pre").forEach((block) => {
                const codeNode = block.querySelector("code");
                let lang = "code";
                if (codeNode) {
                    const classes = codeNode.className.split(" ");
                    const langClass = classes.find((c) => c.startsWith("language-"));
                    if (langClass) lang = langClass.replace("language-", "");
                    try {
                        hljs.highlightElement(codeNode);
                    } catch {}
                }

                const header = document.createElement("div");
                header.className = "code-header";
                header.innerHTML = `
                    <span>${lang.toUpperCase()}</span>
                    <button class="copy-code-btn" type="button">
                        <i data-lucide="copy"></i>
                        <span>Copy</span>
                    </button>
                `;
                block.insertBefore(header, block.firstChild);

                const copyBtn = header.querySelector(".copy-code-btn");
                copyBtn.addEventListener("click", () => {
                    const rawCode = codeNode ? codeNode.innerText : block.innerText;
                    navigator.clipboard.writeText(rawCode).then(() => {
                        copyBtn.querySelector("span").textContent = "Copied!";
                        setTimeout(() => {
                            copyBtn.querySelector("span").textContent = "Copy";
                        }, 1800);
                    });
                });
            });

            if (msg.isError) {
                const errRow = document.createElement("div");
                errRow.className = "error-action-row";
                const fixBtn = document.createElement("button");
                fixBtn.type = "button";
                fixBtn.className = "open-settings-inline-btn";
                fixBtn.innerHTML = `<i data-lucide="key-round"></i><span>Open API Settings</span>`;
                fixBtn.addEventListener("click", () => openSettingsDrawer(true));
                errRow.appendChild(fixBtn);
                bubble.appendChild(errRow);
            }

            const actionsBar = document.createElement("div");
            actionsBar.className = "message-actions";

            const copyMsgBtn = document.createElement("button");
            copyMsgBtn.className = "msg-action-btn";
            copyMsgBtn.type = "button";
            copyMsgBtn.innerHTML = `<i data-lucide="copy"></i><span>Copy</span>`;
            copyMsgBtn.addEventListener("click", () => {
                navigator.clipboard.writeText(msg.content).then(() => {
                    showToast("Message copied to clipboard", "success");
                });
            });
            actionsBar.appendChild(copyMsgBtn);

            if (msg.role === "assistant" && !msg.isError) {
                const speakBtn = document.createElement("button");
                speakBtn.className = "msg-action-btn";
                speakBtn.type = "button";
                speakBtn.innerHTML = `<i data-lucide="volume-2"></i><span>Read Aloud</span>`;
                speakBtn.addEventListener("click", () => speakText(msg.content));
                actionsBar.appendChild(speakBtn);
            }

            bubble.appendChild(actionsBar);
            wrapper.appendChild(bubble);
            messagesList.appendChild(wrapper);
        });

        try {
            renderMathInElement(messagesList, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false },
                    { left: "\\(", right: "\\)", display: false },
                    { left: "\\[", right: "\\]", display: true },
                ],
                throwOnError: false,
            });
        } catch (e) {
            console.error("KaTeX formatting error:", e);
        }

        lucide.createIcons({ nodes: [messagesList] });
    }

    function renderTypingIndicator() {
        removeTypingIndicator();
        const wrapper = document.createElement("div");
        wrapper.className = "message-wrapper assistant typing-indicator-wrapper";
        wrapper.id = "typing-indicator";
        wrapper.innerHTML = `
            <div class="ai-avatar-badge">${AI_AVATAR_SVG}</div>
            <div class="typing-bubble">
                <div class="typing-dots">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
                <span class="typing-label">Nexa AI is thinking...</span>
            </div>
        `;
        messagesList.appendChild(wrapper);
        chatViewport.scrollTop = chatViewport.scrollHeight;
    }

    function removeTypingIndicator() {
        const loader = document.getElementById("typing-indicator");
        if (loader) loader.remove();
    }

    // MESSAGING
    function handleInputResize() {
        messageInput.style.height = "auto";
        messageInput.style.height = Math.min(messageInput.scrollHeight, 180) + "px";
        const len = messageInput.value.length;
        sendBtn.disabled = !messageInput.value.trim() || isSending;
        if (charCounter) {
            charCounter.textContent = `${len}/4000`;
            charCounter.classList.toggle("visible", len > 0);
        }
    }

    async function sendMessage() {
        const text = messageInput.value.trim();
        if (!text || isSending) return;

        const activeSession = sessions.find((s) => s.id === activeSessionId);
        if (!activeSession) return;

        // Capture prior conversation history before pushing current turn
        const priorHistory = activeSession.messages
            .filter((m) => !m.isError)
            .slice(-20)
            .map((m) => ({ role: m.role, content: m.content }));

        activeSession.messages.push({ role: "user", content: text });

        if (activeSession.messages.length === 1 && (activeSession.title === "New Conversation" || activeSession.title === "New Chat")) {
            activeSession.title = text.slice(0, 28) + (text.length > 28 ? "..." : "");
        }

        saveSessionsToStorage();
        updateUI();

        messageInput.value = "";
        isSending = true;
        handleInputResize();
        messageInput.focus();

        renderTypingIndicator();
        window.NexaThreeScene?.setState("thinking");

        const keys = getStoredKeys();
        const selectedProvider = providerSelect.value;
        const localKey = sanitizeKeyInput(keys[selectedProvider] || apiKeyInput.value);

        const apiPayload = {
            message: text,
            history: priorHistory,
            provider: selectedProvider,
            model: modelSelect.value,
            temperature: parseFloat(temperatureSlider.value),
            max_tokens: parseInt(maxTokensSlider.value, 10),
            system_prompt: systemPromptTextarea.value,
            api_key: localKey || null,
        };

        try {
            const response = await fetch("/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(apiPayload),
            });
            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(data.error || `Server HTTP error: ${response.status}`);
            }

            removeTypingIndicator();
            if (data.model && data.model !== modelSelect.value) {
                if (![...modelSelect.options].some((o) => o.value === data.model)) {
                    const opt = document.createElement("option");
                    opt.value = data.model;
                    opt.textContent = `${data.model} (Active)`;
                    modelSelect.insertBefore(opt, modelSelect.firstChild);
                }
                modelSelect.value = data.model;
                activeSession.model = data.model;
                showToast(`Switched to available model: ${data.model}`, "info");
            }
            const reply = data.reply || "";
            activeSession.messages.push({ role: "assistant", content: reply });
            verifiedProviders[selectedProvider] = true;
            updateApiKeyStatusUI(
                data.using_env
                    ? `Active via server .env (${selectedProvider.toUpperCase()}).`
                    : `Verified ${selectedProvider.toUpperCase()} key active.`,
                "verified"
            );

            saveSessionsToStorage();
            updateUI();

            if (isTtsGlobalEnabled) {
                speakText(reply);
            }
        } catch (error) {
            removeTypingIndicator();
            console.error("API error details:", error);

            const isQuotaError = /insufficient_quota|credit_balance_exhausted|quota|rate limit/i.test(error.message);
            const errorMsg = isQuotaError
                ? `**Quota / Rate Limit Reached (${selectedProvider.toUpperCase()})**\n\n> ${error.message}\n\nPlease check billing/quota on your provider account or switch to another key/provider.`
                : `**Request Failed (${selectedProvider.toUpperCase()})**\n\n> ${error.message}\n\nCheck your API key and model selection in **Studio Settings**.`;

            activeSession.messages.push({
                role: "assistant",
                content: errorMsg,
                isError: true,
            });

            updateApiKeyStatusUI(error.message, "error");
            saveSessionsToStorage();
            updateUI();
        } finally {
            isSending = false;
            handleInputResize();
            window.NexaThreeScene?.setState("idle");
        }
    }

    function exportConversation() {
        const activeSession = sessions.find((s) => s.id === activeSessionId);
        if (!activeSession || activeSession.messages.length === 0) {
            showToast("No messages to export yet.", "info");
            return;
        }

        let markdownText = `# Conversation: ${activeSession.title}\n`;
        markdownText += `*Provider: ${activeSession.provider} | Model: ${activeSession.model} | Temperature: ${activeSession.temperature}*\n\n---\n\n`;

        activeSession.messages.forEach((msg) => {
            const roleName = msg.role === "user" ? "USER" : "NEXA AI";
            markdownText += `### **${roleName}**\n\n${msg.content}\n\n---\n\n`;
        });

        const blob = new Blob([markdownText], { type: "text/markdown;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `${activeSession.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_transcript.md`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast("Transcript exported as Markdown!", "success");
    }

    function clearAllData() {
        if (confirm("Are you sure you want to delete ALL conversations and locally saved API keys?")) {
            if (window.speechSynthesis) window.speechSynthesis.cancel();
            localStorage.clear();
            sessions = [];
            activeSessionId = null;
            verifiedProviders = { openai: null, gemini: null };
            init();
            showToast("All local workspace data reset.", "info");
        }
    }

    // RUN
    init();
});
