// AuraChat Core JS Application
document.addEventListener("DOMContentLoaded", () => {
    // STATE VARIABLES
    let sessions = [];
    let activeSessionId = null;
    let isRecording = false;
    let recognition = null;
    let isTtsGlobalEnabled = true;
    let currentUtterance = null;

    // DOM ELEMENTS
    const sidebar = document.getElementById("sidebar");
    const toggleSidebarBtn = document.getElementById("toggle-sidebar-btn");
    const closeSidebarBtn = document.getElementById("close-sidebar-btn");
    const configPanel = document.getElementById("config-panel");
    const toggleConfigBtn = document.getElementById("toggle-config-btn");
    const closeConfigBtn = document.getElementById("close-config-btn");
    const themeToggleBtn = document.getElementById("theme-toggle-btn");
    const ttsGlobalBtn = document.getElementById("tts-global-btn");
    
    const newChatBtn = document.getElementById("new-chat-btn");
    const chatHistoryList = document.getElementById("chat-history-list");
    const currentChatTitle = document.getElementById("current-chat-title");
    const navbarModelBadge = document.getElementById("navbar-model-badge");
    
    const chatViewport = document.getElementById("chat-viewport");
    const welcomeContainer = document.getElementById("welcome-container");
    const messagesList = document.getElementById("messages-list");
    const welcomeCards = document.querySelectorAll(".welcome-card");
    
    const messageInput = document.getElementById("message-input");
    const sendBtn = document.getElementById("send-btn");
    const voiceInputBtn = document.getElementById("voice-input-btn");
    
    // Configurations inputs
    const providerSelect = document.getElementById("provider-select");
    const apiKeyInput = document.getElementById("api-key-input");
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

    // MODEL MAPPER DEFINITION
    const modelsByProvider = {
        openai: [
            { id: "gpt-4o-mini", name: "GPT-4o Mini (Default)" },
            { id: "gpt-4o", name: "GPT-4o (Premium)" },
            { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo (Legacy)" }
        ],
        gemini: [
            { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash (Recommended)" },
            { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro (Powerful)" }
        ]
    };

    // SYSTEM PERSONA PRESETS
    const personaPresetsMap = {
        default: "You are a helpful, friendly, and knowledgeable AI coding assistant. Provide detailed, well-structured answers.",
        coder: "You are an expert Senior Software Engineer. Write clean, modular, and optimized code following best practices. Explain design patterns and explain details step-by-step.",
        analyst: "You are a senior data analyst and researcher. Output information with logical structure, formatted tables, precise explanations, and outline potential caveats.",
        creative: "You are a creative writer and ideator. Provide imaginative, highly engaging, and stylized answers. Use metaphors and think outside the box.",
        sassy: "You are a sassy, witty, and slightly sarcastic chatbot. Answer helpfully, but with humorous banter and playful attitude."
    };

    // INITIALIZATION FUNCTION
    function init() {
        // Initialize Icons
        lucide.createIcons();
        
        // Setup Markdown parsing configs
        marked.setOptions({
            highlight: function(code, lang) {
                if (lang && hljs.getLanguage(lang)) {
                    try {
                        return hljs.highlight(code, { language: lang }).value;
                    } catch (e) {}
                }
                return hljs.highlightAuto(code).value;
            },
            breaks: true
        });

        // Initialize Theme
        const savedTheme = localStorage.getItem("aurachat-theme") || "dark";
        document.documentElement.setAttribute("data-theme", savedTheme);
        
        // Initialize Speech Recognition
        setupSpeechRecognition();

        // Load credentials and config parameters
        loadCredentials();
        
        // Load sessions from localStorage
        loadSessionsFromStorage();

        // Populate model selector initially
        populateModels(providerSelect.value);

        // Bind DOM events
        bindEvents();
        
        // Trigger initial view updates
        updateUI();
    }

    // EVENT BINDINGS
    function bindEvents() {
        // Sidebar controls
        toggleSidebarBtn.addEventListener("click", () => sidebar.classList.add("active"));
        closeSidebarBtn.addEventListener("click", () => sidebar.classList.remove("active"));
        
        // Settings panel controls
        toggleConfigBtn.addEventListener("click", () => {
            configPanel.classList.toggle("collapsed");
        });
        closeConfigBtn.addEventListener("click", () => {
            configPanel.classList.add("collapsed");
        });

        // Theme controls
        themeToggleBtn.addEventListener("click", () => {
            const currentTheme = document.documentElement.getAttribute("data-theme");
            const newTheme = currentTheme === "dark" ? "light" : "dark";
            document.documentElement.setAttribute("data-theme", newTheme);
            localStorage.setItem("aurachat-theme", newTheme);
        });

        // Global TTS Controls
        ttsGlobalBtn.addEventListener("click", () => {
            isTtsGlobalEnabled = !isTtsGlobalEnabled;
            if (!isTtsGlobalEnabled && window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
            updateTtsIcon();
        });

        // Settings Parameter Interactions
        providerSelect.addEventListener("change", (e) => {
            const val = e.target.value;
            populateModels(val);
            saveActiveSessionSettings();
            
            // Reload provider key
            const keys = JSON.parse(localStorage.getItem("aurachat-apikeys") || "{}");
            apiKeyInput.value = keys[val] || "";
        });

        apiKeyInput.addEventListener("input", () => {
            const provider = providerSelect.value;
            const keys = JSON.parse(localStorage.getItem("aurachat-apikeys") || "{}");
            keys[provider] = apiKeyInput.value.trim();
            localStorage.setItem("aurachat-apikeys", JSON.stringify(keys));
        });

        toggleKeyVisibilityBtn.addEventListener("click", () => {
            const type = apiKeyInput.type === "password" ? "text" : "password";
            apiKeyInput.type = type;
            const eyeIcon = toggleKeyVisibilityBtn.querySelector("i");
            if (type === "text") {
                eyeIcon.setAttribute("data-lucide", "eye-off");
            } else {
                eyeIcon.setAttribute("data-lucide", "eye");
            }
            lucide.createIcons();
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

        // Actions
        exportChatBtn.addEventListener("click", exportConversation);
        clearAllDataBtn.addEventListener("click", clearAllData);
        newChatBtn.addEventListener("click", createNewSession);

        // Input & Textarea Events
        messageInput.addEventListener("input", handleInputResize);
        messageInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        sendBtn.addEventListener("click", sendMessage);
        voiceInputBtn.addEventListener("click", toggleVoiceRecording);

        // Preset welcome cards
        welcomeCards.forEach(card => {
            card.addEventListener("click", () => {
                const prompt = card.getAttribute("data-prompt");
                messageInput.value = prompt;
                handleInputResize();
                sendMessage();
            });
        });
    }

    // SPEECH RECOGNITION SETUP (STT)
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
    }

    // TEXT TO SPEECH (TTS) MODULE
    function speakText(text) {
        if (!isTtsGlobalEnabled || !window.speechSynthesis) return;

        // Stop any current voice first
        window.speechSynthesis.cancel();

        // Strip HTML tags for clean reading
        const cleanText = text.replace(/<\/?[^>]+(>|$)/g, "").trim();
        
        currentUtterance = new SpeechSynthesisUtterance(cleanText);
        currentUtterance.rate = 1.05;
        
        // Find standard English voice
        const voices = window.speechSynthesis.getVoices();
        const enVoice = voices.find(voice => voice.lang.startsWith("en-") && !voice.name.includes("Google"));
        if (enVoice) {
            currentUtterance.voice = enVoice;
        }

        window.speechSynthesis.speak(currentUtterance);
    }

    function updateTtsIcon() {
        if (isTtsGlobalEnabled) {
            ttsGlobalBtn.querySelector(".voice-on-icon").style.display = "block";
            ttsGlobalBtn.querySelector(".voice-off-icon").style.display = "none";
        } else {
            ttsGlobalBtn.querySelector(".voice-on-icon").style.display = "none";
            ttsGlobalBtn.querySelector(".voice-off-icon").style.display = "block";
        }
    }

    // LOCAL STORAGE & CREDENTIALS
    function loadCredentials() {
        const keys = JSON.parse(localStorage.getItem("aurachat-apikeys") || "{}");
        // default to openai if not populated
        const savedProvider = localStorage.getItem("aurachat-active-provider") || "openai";
        providerSelect.value = savedProvider;
        apiKeyInput.value = keys[savedProvider] || "";
    }

    function populateModels(provider) {
        modelSelect.innerHTML = "";
        const list = modelsByProvider[provider] || [];
        list.forEach(m => {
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
                sessions = JSON.parse(stored);
            } catch (e) {
                sessions = [];
            }
        }
        
        if (sessions.length === 0) {
            // Create a default starter session
            const newSession = createSessionObject("Introduction Chat");
            sessions.push(newSession);
            saveSessionsToStorage();
        }
        
        // Load active session ID
        activeSessionId = localStorage.getItem("aurachat-active-id") || sessions[0].id;
        
        // Verify active session exists in loaded array
        if (!sessions.some(s => s.id === activeSessionId)) {
            activeSessionId = sessions[0].id;
            localStorage.setItem("aurachat-active-id", activeSessionId);
        }
    }

    function saveSessionsToStorage() {
        localStorage.setItem("aurachat-sessions", JSON.stringify(sessions));
    }

    function createSessionObject(title = "New Chat") {
        return {
            id: "session_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
            title: title,
            provider: providerSelect.value,
            model: modelSelect.value || modelsByProvider[providerSelect.value][0].id,
            temperature: parseFloat(temperatureSlider.value),
            maxTokens: parseInt(maxTokensSlider.value),
            systemPrompt: systemPromptTextarea.value,
            messages: []
        };
    }

    function createNewSession() {
        const newSession = createSessionObject("New Chat");
        sessions.unshift(newSession); // Add to the top
        activeSessionId = newSession.id;
        
        saveSessionsToStorage();
        localStorage.setItem("aurachat-active-id", activeSessionId);
        
        // Reset inputs on settings
        personaPresets.value = "default";
        systemPromptTextarea.value = personaPresetsMap["default"];
        temperatureSlider.value = "0.7";
        temperatureVal.textContent = "0.7";
        maxTokensSlider.value = "1024";
        maxTokensVal.textContent = "1024";
        
        updateUI();
        messageInput.focus();
        
        // Close sidebar on mobile
        sidebar.classList.remove("active");
    }

    function selectSession(id) {
        activeSessionId = id;
        localStorage.setItem("aurachat-active-id", activeSessionId);
        
        const activeSession = sessions.find(s => s.id === activeSessionId);
        if (activeSession) {
            // Restore configuration panels
            providerSelect.value = activeSession.provider || "openai";
            populateModels(providerSelect.value);
            modelSelect.value = activeSession.model;
            temperatureSlider.value = activeSession.temperature !== undefined ? activeSession.temperature : 0.7;
            temperatureVal.textContent = temperatureSlider.value;
            maxTokensSlider.value = activeSession.maxTokens || 1024;
            maxTokensVal.textContent = maxTokensSlider.value;
            systemPromptTextarea.value = activeSession.systemPrompt || "";
            
            // Match preset
            let foundPreset = "custom";
            for (const [key, prompt] of Object.entries(personaPresetsMap)) {
                if (prompt === activeSession.systemPrompt) {
                    foundPreset = key;
                    break;
                }
            }
            personaPresets.value = foundPreset;
            
            // Reload provider key
            const keys = JSON.parse(localStorage.getItem("aurachat-apikeys") || "{}");
            apiKeyInput.value = keys[activeSession.provider] || "";
        }
        
        updateUI();
        
        // Close sidebar on mobile
        sidebar.classList.remove("active");
    }

    function deleteSession(id, event) {
        if (event) event.stopPropagation(); // Avoid selecting the chat bubble
        
        if (sessions.length <= 1) {
            alert("You must keep at least one active conversation session.");
            return;
        }

        const index = sessions.findIndex(s => s.id === id);
        if (index > -1) {
            sessions.splice(index, 1);
            
            if (activeSessionId === id) {
                // Select first session in new list
                activeSessionId = sessions[0].id;
                localStorage.setItem("aurachat-active-id", activeSessionId);
            }
            
            saveSessionsToStorage();
            updateUI();
        }
    }

    function renameSession(id, newTitle) {
        const session = sessions.find(s => s.id === id);
        if (session && newTitle.trim()) {
            session.title = newTitle.trim();
            saveSessionsToStorage();
            updateUI();
        }
    }

    function saveActiveSessionSettings() {
        const session = sessions.find(s => s.id === activeSessionId);
        if (session) {
            session.provider = providerSelect.value;
            session.model = modelSelect.value;
            session.temperature = parseFloat(temperatureSlider.value);
            session.maxTokens = parseInt(maxTokensSlider.value);
            session.systemPrompt = systemPromptTextarea.value;
            
            saveSessionsToStorage();
            
            // Save provider as last active
            localStorage.setItem("aurachat-active-provider", providerSelect.value);
            
            // Update UI components
            navbarModelBadge.textContent = modelSelect.options[modelSelect.selectedIndex]?.text || modelSelect.value;
        }
    }

    // UI RENDER HELPERS
    function updateUI() {
        const activeSession = sessions.find(s => s.id === activeSessionId);
        if (!activeSession) return;
        
        // 1. Render Sidebar session list
        renderSessionHistoryList();
        
        // 2. Navbar updates
        currentChatTitle.textContent = activeSession.title;
        const selectedModelText = modelSelect.options[modelSelect.selectedIndex]?.text || activeSession.model || "Select Model";
        navbarModelBadge.textContent = selectedModelText;
        
        // 3. Main chat viewport rendering
        if (activeSession.messages.length === 0) {
            welcomeContainer.style.display = "block";
            messagesList.innerHTML = "";
        } else {
            welcomeContainer.style.display = "none";
            renderMessages(activeSession.messages);
        }
        
        // Auto scroll to bottom
        chatViewport.scrollTop = chatViewport.scrollHeight;
        
        // Update TTS icon
        updateTtsIcon();
    }

    function renderSessionHistoryList() {
        chatHistoryList.innerHTML = "";
        
        sessions.forEach(s => {
            const li = document.createElement("li");
            li.className = `chat-history-item ${s.id === activeSessionId ? 'active' : ''}`;
            li.addEventListener("click", () => selectSession(s.id));
            
            const leftDiv = document.createElement("div");
            leftDiv.className = "history-item-left";
            
            const chatIcon = document.createElement("i");
            chatIcon.setAttribute("data-lucide", "message-square");
            leftDiv.appendChild(chatIcon);
            
            const titleSpan = document.createElement("span");
            titleSpan.className = "history-title";
            titleSpan.textContent = s.title;
            
            // Double click to rename
            titleSpan.addEventListener("dblclick", (e) => {
                e.stopPropagation();
                
                const input = document.createElement("input");
                input.type = "text";
                input.className = "history-edit-input";
                input.value = s.title;
                
                leftDiv.replaceChild(input, titleSpan);
                input.focus();
                
                function saveRename() {
                    renameSession(s.id, input.value);
                }
                
                input.addEventListener("keydown", (keyEvent) => {
                    if (keyEvent.key === "Enter") {
                        saveRename();
                    }
                });
                
                input.addEventListener("blur", saveRename);
            });
            
            leftDiv.appendChild(titleSpan);
            li.appendChild(leftDiv);
            
            // Actions (Edit, Delete)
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
        
        lucide.createIcons();
    }

    function renderMessages(messages) {
        messagesList.innerHTML = "";
        
        messages.forEach((msg, idx) => {
            const wrapper = document.createElement("div");
            wrapper.className = `message-wrapper ${msg.role}`;
            
            const bubble = document.createElement("div");
            bubble.className = "message-bubble";
            
            // Parse markdown code inside bubble
            let parsedHtml = marked.parse(msg.content);
            bubble.innerHTML = parsedHtml;
            
            // Enhance code blocks with languages and copy buttons
            const codeBlocks = bubble.querySelectorAll("pre");
            codeBlocks.forEach(block => {
                const codeNode = block.querySelector("code");
                let lang = "code";
                if (codeNode) {
                    const classes = codeNode.className.split(" ");
                    const langClass = classes.find(c => c.startsWith("language-"));
                    if (langClass) {
                        lang = langClass.replace("language-", "");
                    }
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
                        }, 2000);
                    });
                });
            });

            // Action links (TTS speak, Copy whole message)
            const actionsBar = document.createElement("div");
            actionsBar.className = "message-actions";
            
            const copyMsgBtn = document.createElement("button");
            copyMsgBtn.className = "msg-action-btn";
            copyMsgBtn.innerHTML = `<i data-lucide="copy"></i> Copy Message`;
            copyMsgBtn.addEventListener("click", () => {
                navigator.clipboard.writeText(msg.content);
            });
            actionsBar.appendChild(copyMsgBtn);
            
            if (msg.role === "assistant") {
                const speakBtn = document.createElement("button");
                speakBtn.className = "msg-action-btn";
                speakBtn.innerHTML = `<i data-lucide="volume-2"></i> Read Aloud`;
                speakBtn.addEventListener("click", () => speakText(msg.content));
                actionsBar.appendChild(speakBtn);
            }
            
            bubble.appendChild(actionsBar);
            wrapper.appendChild(bubble);
            messagesList.appendChild(wrapper);
        });
        
        // Trigger KaTeX math rendering after loading bubbles
        try {
            renderMathInElement(messagesList, {
                delimiters: [
                    { left: "$$", right: "$$", display: true },
                    { left: "$", right: "$", display: false },
                    { left: "\\(", right: "\\)", display: false },
                    { left: "\\[", right: "\\]", display: true }
                ],
                throwOnError: false
            });
        } catch (e) {
            console.error("KaTeX formatting error:", e);
        }
        
        lucide.createIcons();
    }

    function renderTypingIndicator() {
        const wrapper = document.createElement("div");
        wrapper.className = "message-wrapper assistant typing-indicator-wrapper";
        wrapper.id = "typing-indicator";
        
        wrapper.innerHTML = `
            <div class="typing-bubble">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;
        
        messagesList.appendChild(wrapper);
        chatViewport.scrollTop = chatViewport.scrollHeight;
    }

    function removeTypingIndicator() {
        const loader = document.getElementById("typing-indicator");
        if (loader) {
            loader.remove();
        }
    }

    // ACTIONS AND EVENTS IMPLEMENTATION
    function handleInputResize() {
        messageInput.style.height = "auto";
        messageInput.style.height = messageInput.scrollHeight + "px";
        sendBtn.disabled = !messageInput.value.trim();
    }

    function sendMessage() {
        const text = messageInput.value.trim();
        if (!text) return;
        
        const activeSession = sessions.find(s => s.id === activeSessionId);
        if (!activeSession) return;
        
        // 1. Add message to active session
        activeSession.messages.push({
            role: "user",
            content: text
        });
        
        // Auto update title if first message
        if (activeSession.messages.length === 1 && activeSession.title === "New Chat") {
            const summary = text.slice(0, 22) + (text.length > 22 ? "..." : "");
            activeSession.title = summary;
        }

        saveSessionsToStorage();
        updateUI();
        
        // Reset input textarea
        messageInput.value = "";
        handleInputResize();
        messageInput.focus();
        
        // Render bot typing skeleton indicator
        renderTypingIndicator();
        
        // API Payload details
        const keys = JSON.parse(localStorage.getItem("aurachat-apikeys") || "{}");
        const selectedProvider = providerSelect.value;
        const apiPayload = {
            message: text,
            provider: selectedProvider,
            model: modelSelect.value,
            temperature: parseFloat(temperatureSlider.value),
            max_tokens: parseInt(maxTokensSlider.value),
            system_prompt: systemPromptTextarea.value,
            api_key: keys[selectedProvider] || null
        };
        
        // Call backend server
        fetch("/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(apiPayload)
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(errData => {
                    throw new Error(errData.error || `Server HTTP error: ${response.status}`);
                });
            }
            return response.json();
        })
        .then(data => {
            removeTypingIndicator();
            
            const reply = data.reply || "";
            activeSession.messages.push({
                role: "assistant",
                content: reply
            });
            
            saveSessionsToStorage();
            updateUI();
            
            // Auto voice read response if TTS global enabled
            if (isTtsGlobalEnabled) {
                speakText(reply);
            }
        })
        .catch(error => {
            removeTypingIndicator();
            console.error("API error details:", error);
            
            const errorMsg = `⚠️ **Error Code:**\n\n> ${error.message}\n\n*Please ensure that your ${selectedProvider.toUpperCase()} API Key is correct and configured in the parameter settings panel.*`;
            
            activeSession.messages.push({
                role: "assistant",
                content: errorMsg
            });
            
            saveSessionsToStorage();
            updateUI();
        });
    }

    function exportConversation() {
        const activeSession = sessions.find(s => s.id === activeSessionId);
        if (!activeSession || activeSession.messages.length === 0) {
            alert("No message history to export.");
            return;
        }

        // Build Markdown content
        let markdownText = `# Conversation: ${activeSession.title}\n`;
        markdownText += `*Model: ${activeSession.model} | Temperature: ${activeSession.temperature}*\n\n---\n\n`;
        
        activeSession.messages.forEach(msg => {
            const roleName = msg.role === "user" ? "USER" : "AI ASSISTANT";
            markdownText += `### **${roleName}**\n\n${msg.content}\n\n---\n\n`;
        });
        
        // Trigger file download
        const blob = new Blob([markdownText], { type: "text/markdown;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `${activeSession.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_transcript.md`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function clearAllData() {
        if (confirm("Are you absolutely sure you want to delete ALL conversations and stored keys? This cannot be undone.")) {
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
            localStorage.clear();
            
            // Reset to clean slate
            sessions = [];
            activeSessionId = null;
            
            // Re-initialize state
            init();
        }
    }

    // RUN THE APPLICATION INITIALIZATION
    init();
});
