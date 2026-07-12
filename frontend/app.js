// -------------------------------------------------------------
// NEXORA AI CHATBOT CLIENT LOGIC
// Handles API calls, animations, markdown rendering, and local sessions
// -------------------------------------------------------------

// Dynamically detect if served by Flask backend, otherwise fallback to localhost:5000
const BACKEND_URL = window.location.protocol.startsWith('http') ? window.location.origin : 'http://127.0.0.1:5000';
let currentSessionId = null;
let sessions = [];

// DOM Elements
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
const messagesList = document.getElementById('messages-list');
const welcomeContainer = document.getElementById('welcome-container');
const sessionsList = document.getElementById('sessions-list');
const connectionStatus = document.getElementById('connection-status');
const newChatBtn = document.getElementById('new-chat-btn');
const deleteSessionBtn = document.getElementById('delete-session-btn');
const activeChatTitle = document.getElementById('active-chat-title');
const activeChatStatus = document.getElementById('active-chat-status');
const mobileToggle = document.getElementById('mobile-toggle');
const sidebar = document.getElementById('sidebar');

// Auto-expand input text area height based on contents
chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = (chatInput.scrollHeight) + 'px';
    sendBtn.disabled = chatInput.value.trim() === '';
});

// Send message on key Enter (without Shift)
chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (chatInput.value.trim() !== '') {
            sendMessage();
        }
    }
});

sendBtn.addEventListener('click', sendMessage);
newChatBtn.addEventListener('click', startNewChat);
deleteSessionBtn.addEventListener('click', handleDeleteSession);

// Mobile Sidebar Toggle
mobileToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebar.classList.toggle('open');
});

// Close sidebar on click outside on mobile
document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && !sidebar.contains(e.target) && e.target !== mobileToggle) {
        sidebar.classList.remove('open');
    }
});

// Suggestion card fill-in
window.fillInput = function (text) {
    chatInput.value = text;
    chatInput.dispatchEvent(new Event('input'));
    chatInput.focus();
};

// Clipboard copying utility
window.copyToClipboard = function (button) {
    const codeContainer = button.closest('.code-block-container');
    const codeElement = codeContainer.querySelector('pre code');
    const textToCopy = codeElement.textContent;

    navigator.clipboard.writeText(textToCopy).then(() => {
        button.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        button.style.color = '#10b981';
        setTimeout(() => {
            button.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
            button.style.color = '';
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy: ', err);
    });
};

// Simple Markdown Parser (Regex-based)
function parseMarkdown(text) {
    if (!text) return '';

    let html = text;

    // 1. Escaped Code Blocks: ```lang\ncode\n```
    const codeBlockRegex = /```(\w*)\n([\s\S]*?)\n```/g;
    html = html.replace(codeBlockRegex, (match, lang, code) => {
        const escapedCode = code
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        const language = lang || 'text';

        return `<div class="code-block-container">
            <div class="code-block-header">
                <span>${language.toUpperCase()}</span>
                <button class="copy-code-btn" onclick="copyToClipboard(this)">
                    <i class="fa-regular fa-copy"></i> Copy
                </button>
            </div>
            <pre><code class="language-${language}">${escapedCode}</code></pre>
        </div>`;
    });

    // 2. Inline code: `code`
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // 3. Bold: **text**
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // 4. Bullet lists and Paragraph boundaries
    const lines = html.split('\n');
    let inList = false;
    let listType = null; // 'ul' or 'ol'
    let processedLines = [];

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];

        // Skip tags which are already fully processed (like container wrappers)
        if (line.includes('<div') || line.includes('</div') || line.includes('<pre') || line.includes('</pre>') || line.includes('<code') || line.includes('</code>')) {
            processedLines.push(line);
            continue;
        }

        const ulMatch = line.match(/^(\s*)[*-]\s+(.+)$/);
        const olMatch = line.match(/^(\s*)\d+\.\s+(.+)$/);

        if (ulMatch) {
            if (!inList || listType !== 'ul') {
                if (inList) processedLines.push(`</${listType}>`);
                processedLines.push('<ul>');
                inList = true;
                listType = 'ul';
            }
            processedLines.push(`<li>${ulMatch[2]}</li>`);
        } else if (olMatch) {
            if (!inList || listType !== 'ol') {
                if (inList) processedLines.push(`</${listType}>`);
                processedLines.push('<ol>');
                inList = true;
                listType = 'ol';
            }
            processedLines.push(`<li>${olMatch[2]}</li>`);
        } else {
            if (inList) {
                processedLines.push(`</${listType}>`);
                inList = false;
                listType = null;
            }

            if (line.trim() !== '') {
                processedLines.push(`<p>${line}</p>`);
            } else {
                processedLines.push(line);
            }
        }
    }

    if (inList) {
        processedLines.push(`</${listType}>`);
    }

    return processedLines.join('\n');
}

// Format date into human readable string
function formatTime(isoString) {
    try {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
        return '';
    }
}

// Append a message bubble to the panel
function appendMessage(sender, text, timestamp = null) {
    welcomeContainer.style.display = 'none';
    messagesList.style.display = 'flex';

    const bubble = document.createElement('div');
    bubble.className = `message-bubble ${sender}`;

    const formattedText = sender === 'bot' ? parseMarkdown(text) : `<p>${text.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`;
    const timeStr = timestamp ? formatTime(timestamp) : formatTime(new Date().toISOString());

    bubble.innerHTML = `
        ${formattedText}
        <div class="message-time">${timeStr}</div>
    `;

    messagesList.appendChild(bubble);
    scrollToBottom();
    return bubble;
}

// Scroll chat panel to bottom
function scrollToBottom() {
    const chatContainer = document.querySelector('.chat-container');
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Render dynamic Typing Indicator bubble
let typingIndicatorElem = null;
function showTypingIndicator() {
    welcomeContainer.style.display = 'none';
    messagesList.style.display = 'flex';

    typingIndicatorElem = document.createElement('div');
    typingIndicatorElem.className = 'message-bubble bot';
    typingIndicatorElem.innerHTML = `
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;

    messagesList.appendChild(typingIndicatorElem);
    scrollToBottom();
}

function removeTypingIndicator() {
    if (typingIndicatorElem) {
        typingIndicatorElem.remove();
        typingIndicatorElem = null;
    }
}

// API: Send Message logic
function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    // Add user bubble
    appendMessage('user', text);

    // Reset inputs
    chatInput.value = '';
    chatInput.style.height = 'auto';
    sendBtn.disabled = true;

    // Add typing loader
    showTypingIndicator();

    // Network Call to Python Backend
    fetch(`${BACKEND_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            message: text,
            session_id: currentSessionId
        })
    })
        .then(res => {
            if (!res.ok) {
                return res.json().then(errData => { throw new Error(errData.error || 'Server error'); });
            }
            return res.json();
        })
        .then(data => {
            removeTypingIndicator();

            const isNewSession = (currentSessionId === null);
            currentSessionId = data.session_id;
            deleteSessionBtn.disabled = false;

            appendMessage('bot', data.bot_response, data.timestamp);

            if (isNewSession) {
                loadSessions();
            }
        })
        .catch(err => {
            removeTypingIndicator();
            appendMessage('bot', `**Error communicating with Python backend:** \n\n_${err.message}_ \n\nPlease verify that the backend Flask server is running at ${BACKEND_URL}.`);
            console.error(err);
        });
}

// API: Load past chat sessions list
function loadSessions() {
    fetch(`${BACKEND_URL}/api/sessions`)
        .then(res => res.json())
        .then(data => {
            sessions = data;
            renderSessions();
        })
        .catch(err => {
            console.error('Error loading sessions:', err);
        });
}

// Render sessions array in sidebar
function renderSessions() {
    sessionsList.innerHTML = '';

    if (sessions.length === 0) {
        sessionsList.innerHTML = '<div style="padding: 1rem; font-size: 0.85rem; color: var(--text-dim); text-align: center;">No active chats</div>';
        return;
    }

    sessions.forEach(session => {
        const item = document.createElement('div');
        item.className = `session-item ${session.session_id === currentSessionId ? 'active' : ''}`;
        item.onclick = () => selectSession(session.session_id);

        item.innerHTML = `
            <div class="session-content">
                <i class="fa-regular fa-message session-icon"></i>
                <span class="session-title" title="${session.title}">${session.title}</span>
            </div>
            <button class="session-delete-btn" onclick="event.stopPropagation(); deleteSession('${session.session_id}')" title="Delete conversation">
                <i class="fa-regular fa-trash-can"></i>
            </button>
        `;

        sessionsList.appendChild(item);
    });
}

// Select session and render details
function selectSession(sessionId) {
    if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
    }

    currentSessionId = sessionId;
    deleteSessionBtn.disabled = false;

    // Find title
    const selectedSession = sessions.find(s => s.session_id === sessionId);
    if (selectedSession) {
        activeChatTitle.textContent = selectedSession.title;
        activeChatStatus.textContent = `Active Session`;
    }

    renderSessions();

    // Fetch History details
    messagesList.innerHTML = '';
    showTypingIndicator();

    fetch(`${BACKEND_URL}/api/sessions/${sessionId}`)
        .then(res => res.json())
        .then(history => {
            removeTypingIndicator();
            welcomeContainer.style.display = 'none';
            messagesList.style.display = 'flex';

            history.forEach(entry => {
                appendMessage('user', entry.user_message, entry.timestamp);
                appendMessage('bot', entry.bot_response, entry.timestamp);
            });
            scrollToBottom();
        })
        .catch(err => {
            removeTypingIndicator();
            appendMessage('bot', `**Failed to load chat history details.** \n\n_${err.message}_`);
            console.error(err);
        });
}

// Reset UI state to start fresh conversation
function startNewChat() {
    currentSessionId = null;
    deleteSessionBtn.disabled = true;
    activeChatTitle.textContent = 'New Conversation';
    activeChatStatus.textContent = 'Ready to assist';

    messagesList.innerHTML = '';
    messagesList.style.display = 'none';
    welcomeContainer.style.display = 'flex';

    chatInput.value = '';
    chatInput.style.height = 'auto';
    sendBtn.disabled = true;

    renderSessions();
}

// Delete session confirmation wrapper
function handleDeleteSession() {
    if (currentSessionId) {
        if (confirm("Are you sure you want to delete this active conversation?")) {
            deleteSession(currentSessionId);
        }
    }
}

// API: Delete a session
window.deleteSession = function (sessionId) {
    fetch(`${BACKEND_URL}/api/sessions/${sessionId}`, {
        method: 'DELETE'
    })
        .then(res => res.json())
        .then(data => {
            if (data.deleted) {
                if (currentSessionId === sessionId) {
                    startNewChat();
                }
                loadSessions();
            } else {
                alert('Failed to delete session: ' + data.message);
            }
        })
        .catch(err => {
            console.error('Error deleting session:', err);
            alert('Failed to delete session: ' + err.message);
        });
};

// Health Check of Python server
function checkBackendHealth() {
    fetch(`${BACKEND_URL}/api/health`)
        .then(res => res.json())
        .then(data => {
            if (data.status === 'online') {
                const statusDot = connectionStatus.querySelector('.status-indicator');
                const statusTxt = connectionStatus.querySelector('.status-text');

                statusDot.className = 'status-indicator online';

                if (data.openai_configured) {
                    statusTxt.textContent = 'Connected (API Ready)';
                } else {
                    statusTxt.textContent = 'Connected (Config Required)';
                }

                loadSessions();
            }
        })
        .catch(err => {
            console.warn('Backend server unreachable: ', err);
            const statusDot = connectionStatus.querySelector('.status-indicator');
            const statusTxt = connectionStatus.querySelector('.status-text');

            statusDot.className = 'status-indicator offline';
            statusTxt.textContent = 'Backend Offline';
        });
}

// Run checks on page load
document.addEventListener('DOMContentLoaded', () => {
    checkBackendHealth();
    // Periodically ping backend health status every 10 seconds
    setInterval(checkBackendHealth, 10000);
});


