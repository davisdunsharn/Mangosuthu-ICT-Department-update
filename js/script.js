// ===== js/script.js =====
const SCRIPT_BACKEND_API_URL = 'http://localhost:3000';

function getScriptBackendApiBaseUrl() {
    if (window.location.protocol === 'file:') {
        return SCRIPT_BACKEND_API_URL;
    }

    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return window.location.port === '3000' ? '' : SCRIPT_BACKEND_API_URL;
    }

    return '';
}

function getScriptCurrentUserEmail() {
    try {
        const session = JSON.parse(localStorage.getItem('mutIctCurrentUser'));
        return session?.email || '';
    } catch (err) {
        return '';
    }
}

// Cookies Banner
// Show cookie banner only once per device using localStorage

function acceptCookies() {
    localStorage.setItem("cookiesAccepted", "true");
    document.getElementById("cookies-banner").style.display = "none";
}

function declineCookies() {
    localStorage.setItem("cookiesAccepted", "declined");
    document.getElementById("cookies-banner").style.display = "none";
}

document.addEventListener("DOMContentLoaded", function () {

    // Image analysis support is not enabled on this page.
    // The dashboard upload feature is handled separately through IT support.

    var cookiesBanner = document.getElementById("cookies-banner");
    if (cookiesBanner) {
        var accepted = localStorage.getItem("cookiesAccepted");
        if (!accepted) {
            cookiesBanner.style.display = "block";
        } else {
            cookiesBanner.style.display = "none";
        }
    }

    // SECURITY FIX: Use event listeners instead of inline onclick handlers
    const acceptBtn = document.getElementById("cookies-accept-btn");
    const declineBtn = document.getElementById("cookies-decline-btn");
    
    if (acceptBtn) acceptBtn.addEventListener("click", acceptCookies);
    if (declineBtn) declineBtn.addEventListener("click", declineCookies);
});

// ========================================
// MUT ICT SMART CHATBOT WITH SESSION MANAGEMENT
// ========================================

const ChatbotSessionManager = {
    SESSION_TIMEOUT: 30 * 60 * 1000, // 30 minutes timeout
    STORAGE_KEY: "mutChatSessions",
    CURRENT_SESSION_KEY: "mutCurrentSession",

    // Generate unique session ID
    generateSessionId: function() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Force create a new session (always creates fresh, saves old one to history)
    forceNewSession: function() {
        const currentSession = localStorage.getItem(this.CURRENT_SESSION_KEY);
        
        // Save current session to history before replacing
        if (currentSession) {
            const session = JSON.parse(currentSession);
            this.saveSessionToHistory(session);
        }

        // Create new session
        const now = Date.now();
        const newSession = {
            id: this.generateSessionId(),
            createdAt: now,
            lastActive: now,
            messages: []
        };
        localStorage.setItem(this.CURRENT_SESSION_KEY, JSON.stringify(newSession));
        return newSession;
    },

    // Get or create session (returns existing if valid, creates new if expired)
    getOrCreateSession: function() {
        const currentSession = localStorage.getItem(this.CURRENT_SESSION_KEY);
        const now = Date.now();

        if (currentSession) {
            const session = JSON.parse(currentSession);
            // Check if session is still valid (within timeout)
            if (now - session.lastActive < this.SESSION_TIMEOUT) {
                session.lastActive = now;
                localStorage.setItem(this.CURRENT_SESSION_KEY, JSON.stringify(session));
                return session;
            }
        }

        // Create new session
        const newSession = {
            id: this.generateSessionId(),
            createdAt: now,
            lastActive: now,
            messages: []
        };
        localStorage.setItem(this.CURRENT_SESSION_KEY, JSON.stringify(newSession));
        return newSession;
    },

    // Save message to session
    saveMessage: function(sessionId, message, sender) {
        const session = JSON.parse(localStorage.getItem(this.CURRENT_SESSION_KEY));
        if (session && session.id === sessionId) {
            session.messages.push({
                text: message,
                sender: sender, // "user" or "bot"
                timestamp: Date.now()
            });
            session.lastActive = Date.now();
            localStorage.setItem(this.CURRENT_SESSION_KEY, JSON.stringify(session));
            this.saveSessionToHistory(session);
        }
    },

    // Save session to history
    saveSessionToHistory: function(session) {
        let allSessions = [];
        const stored = localStorage.getItem(this.STORAGE_KEY);
        if (stored) {
            allSessions = JSON.parse(stored);
        }

        // Remove current session from history (we'll add updated version)
        allSessions = allSessions.filter(s => s.id !== session.id);
        allSessions.unshift(session); // Add at beginning (most recent first)

        // Keep only last 10 sessions
        if (allSessions.length > 10) {
            allSessions = allSessions.slice(0, 10);
        }

        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(allSessions));
    },

    // Get past sessions
    getPastSessions: function() {
        const stored = localStorage.getItem(this.STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
    },

    // Load past session
    loadSession: function(sessionId) {
        const sessions = this.getPastSessions();
        return sessions.find(s => s.id === sessionId);
    }
};

document.addEventListener("DOMContentLoaded", function () {

    const toggle = document.getElementById("chat-toggle");
    const chatbot = document.getElementById("chatbot");
    const closeChat = document.getElementById("close-chat");
    const backBtn = document.getElementById("back-btn");
    const chatTitle = document.getElementById("chat-title");
    const sendBtn = document.getElementById("send-btn");
    const userInput = document.getElementById("user-input");
    const chatBody = document.getElementById("chat-body");

    // Screen elements
    const menuScreen = document.getElementById("menu-screen");
    const conversationsScreen = document.getElementById("conversations-screen");
    const chatScreen = document.getElementById("chat-screen");

    let currentSession = null;
    let sessionExpired = false;
    let currentScreen = "menu"; // "menu", "conversations", "chat"

    // ===== Screen Navigation =====
    function showScreen(screenName) {
        // Hide all screens
        menuScreen.style.display = "none";
        conversationsScreen.style.display = "none";
        chatScreen.style.display = "none";

        // Show selected screen
        if (screenName === "menu") {
            menuScreen.style.display = "flex";
            chatTitle.textContent = "ICT Virtual Assistant";
            backBtn.classList.remove("back-btn-visible");
            backBtn.classList.add("back-btn-hidden");
        } else if (screenName === "conversations") {
            conversationsScreen.style.display = "flex";
            chatTitle.textContent = "Conversations";
            backBtn.classList.remove("back-btn-hidden");
            backBtn.classList.add("back-btn-visible");
            populateConversationsList();
        } else if (screenName === "chat") {
            chatScreen.style.display = "flex";
            chatTitle.textContent = "Chat";
            backBtn.classList.remove("back-btn-hidden");
            backBtn.classList.add("back-btn-visible");
        }
        currentScreen = screenName;
    }

    // ===== Populate Conversations List =====
    function populateConversationsList() {
        const container = document.getElementById("conversations-container");
        container.innerHTML = "";

        const pastSessions = ChatbotSessionManager.getPastSessions();
        const currentSessionData = JSON.parse(localStorage.getItem(ChatbotSessionManager.CURRENT_SESSION_KEY));

        // Add "Start New Conversation" button
        const newBtn = document.createElement("div");
        newBtn.className = "new-conversation-btn";
        newBtn.innerHTML = "✨ Start New Conversation";
        newBtn.addEventListener("click", () => {
            startNewChat();
        });
        container.appendChild(newBtn);

        // Add current session if available
        if (currentSessionData) {
            const isExpired = checkSessionExpiration(currentSessionData);
            const item = document.createElement("div");
            item.className = "conversation-item";
            
            const date = new Date(currentSessionData.createdAt).toLocaleDateString();
            const preview = currentSessionData.messages.length > 0 
                ? currentSessionData.messages[currentSessionData.messages.length - 1].text.substring(0, 30) + "..."
                : "No messages yet";

            item.innerHTML = `
                <div class="conversation-avatar">📌</div>
                <div class="conversation-info">
                    <div class="conversation-title">Current Session</div>
                    <div class="conversation-date">${date} • ${preview}</div>
                </div>
                <div class="conversation-status ${isExpired ? 'timeout' : 'active'}">
                    ${isExpired ? 'Expired' : 'Active'}
                </div>
            `;
            
            if (!isExpired) {
                item.addEventListener("click", () => {
                    currentSession = currentSessionData;
                    loadChatMessages();
                    showScreen("chat");
                });
            }
            container.appendChild(item);
        }

        // Add past sessions
        if (pastSessions.length > 0) {
            pastSessions.forEach((session, index) => {
                const item = document.createElement("div");
                item.className = "conversation-item";
                
                const date = new Date(session.createdAt).toLocaleDateString();
                const preview = session.messages.length > 0 
                    ? session.messages[0].text.substring(0, 30) + "..."
                    : "No messages";

                item.innerHTML = `
                    <div class="conversation-avatar">${index + 1}</div>
                    <div class="conversation-info">
                        <div class="conversation-title">Conversation ${index + 1}</div>
                        <div class="conversation-date">${date} • ${preview}</div>
                    </div>
                `;
                
                item.addEventListener("click", () => {
                    currentSession = session;
                    loadChatMessages();
                    showScreen("chat");
                });
                container.appendChild(item);
            });
        }
    }

    // ===== Load Chat Messages =====
    function loadChatMessages() {
        chatBody.innerHTML = "";
        sessionExpired = false;

        if (!currentSession || currentSession.messages.length === 0) {
            addMessage("Hi, I'm Nino! 👋 I'm your ICT Virtual Assistant. How can I help you today?", "bot-message", false);
            return;
        }

        currentSession.messages.forEach(msg => {
            const className = msg.sender === "user" ? "user-message" : "bot-message";
            addMessage(msg.text, className, false);
        });
    }

    // ===== Check Session Expiration =====
    function checkSessionExpiration(session) {
        const now = Date.now();
        const timeout = ChatbotSessionManager.SESSION_TIMEOUT;
        return now - session.lastActive >= timeout;
    }

    // ===== Start New Chat =====
    function startNewChat() {
        currentSession = ChatbotSessionManager.forceNewSession();
        loadChatMessages();
        showScreen("chat");
        setTimeout(() => userInput.focus(), 100);
    }

    // ===== Add Message =====
    function addMessage(text, className, isHTML = false) {
        const div = document.createElement("div");
        div.className = className;

        // SECURITY FIX: Always use textContent to prevent XSS
        // Never use innerHTML for user-generated content
        div.textContent = text;

        chatBody.appendChild(div);
        
        // Force scroll to bottom - multiple approaches for reliability
        // Approach 1: Immediate scroll
        chatBody.scrollTop = chatBody.scrollHeight;
        
        // Approach 2: requestAnimationFrame for smooth scroll
        requestAnimationFrame(() => {
            chatBody.scrollTop = chatBody.scrollHeight;
        });
        
        // Approach 3: Multiple setTimeout to ensure scroll completes
        setTimeout(() => {
            chatBody.scrollTop = chatBody.scrollHeight;
        }, 0);
        
        setTimeout(() => {
            chatBody.scrollTop = chatBody.scrollHeight;
        }, 50);
        
        setTimeout(() => {
            chatBody.scrollTop = chatBody.scrollHeight;
        }, 150);
    }

    // ===== Send Message =====
    async function sendMessage() {
        if (sessionExpired || !currentSession) return;

        const message = userInput.value.trim();
        if (!message) return;

        addMessage(message, "user-message");
        ChatbotSessionManager.saveMessage(currentSession.id, message, "user");
        userInput.value = "";

        addMessage("🤖 Thinking...", "bot-message");

        try {
            const reply = await getBotReplyAI(message);
            const lastMessage = chatBody.lastChild;
            if (lastMessage && lastMessage.textContent.includes("Thinking")) {
                lastMessage.remove();
            }
            addMessage(reply, "bot-message", false);
            ChatbotSessionManager.saveMessage(currentSession.id, reply, "bot");
            
            // Ensure final scroll after bot reply is added - aggressive scrolling
            chatBody.scrollTop = chatBody.scrollHeight;
            setTimeout(() => {
                chatBody.scrollTop = chatBody.scrollHeight;
            }, 50);
            setTimeout(() => {
                chatBody.scrollTop = chatBody.scrollHeight;
            }, 150);
            setTimeout(() => {
                chatBody.scrollTop = chatBody.scrollHeight;
            }, 300);
        } catch (error) {
            console.error("Error:", error);
            const lastMessage = chatBody.lastChild;
            if (lastMessage && lastMessage.textContent.includes("Thinking")) {
                lastMessage.remove();
            }
            const errorMsg = "❌ Sorry, I couldn't process that. Please try again shortly.";
            addMessage(errorMsg, "bot-message");
            ChatbotSessionManager.saveMessage(currentSession.id, errorMsg, "bot");
            
            // Scroll to bottom on error
            setTimeout(() => {
                chatBody.scrollTop = chatBody.scrollHeight;
            }, 100);
        }
    }

    // ===== AI Bot Logic =====
    async function getBotReplyAI(userMessage) {
        try {
            const response = await fetch(`${getScriptBackendApiBaseUrl()}/api/chat`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    message: userMessage,
                    sessionId: currentSession.id,
                    email: getScriptCurrentUserEmail(),
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data.reply || "I couldn't generate a response. Please try again.";
        } catch (error) {
            console.error("Chat API error:", error);
            throw error;
        }
    }

    // ===== Event Listeners =====
    if (toggle && chatbot && closeChat && backBtn) {
        toggle.addEventListener("click", () => {
            if (chatbot.style.display === "none" || !chatbot.style.display) {
                chatbot.style.display = "flex";
                showScreen("menu");
            } else {
                chatbot.style.display = "none";
            }
        });

        closeChat.addEventListener("click", () => {
            chatbot.style.display = "none";
        });

        backBtn.addEventListener("click", () => {
            if (currentScreen === "chat") {
                showScreen("menu");
            } else if (currentScreen === "conversations") {
                showScreen("menu");
            }
        });

        // Menu options
        const optionNewChat = document.getElementById("option-new-chat");
        if (optionNewChat) {
            optionNewChat.addEventListener("click", startNewChat);
        }
        
        const optionContinueChat = document.getElementById("option-continue-chat");
        if (optionContinueChat) {
            optionContinueChat.addEventListener("click", () => {
                const currentSessionData = JSON.parse(localStorage.getItem(ChatbotSessionManager.CURRENT_SESSION_KEY));
                if (currentSessionData && !checkSessionExpiration(currentSessionData)) {
                    // Session is still valid - continue it
                    currentSession = JSON.parse(JSON.stringify(currentSessionData)); // Deep copy
                    loadChatMessages();
                    showScreen("chat");
                    userInput.focus();
                } else {
                    // Session expired or doesn't exist - start new one
                    startNewChat();
                }
            });
        }

        const optionPastChats = document.getElementById("option-past-chats");
        if (optionPastChats) {
            optionPastChats.addEventListener("click", () => {
                showScreen("conversations");
            });
        }

        sendBtn.addEventListener("click", sendMessage);

        userInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                sendMessage();
            }
        });
    }

});

// ========================================
// CHATBOT HELPER FUNCTIONS (FOR ADMIN/DEBUG)
// ========================================

// Commands:
// mutChatbot.viewPastConversations() - View all past conversations
// mutChatbot.getCurrentSession() - View current active session
// mutChatbot.getSessionStats() - Get detailed statistics
// mutChatbot.testNewSession() - Test creating a new session
// mutChatbot.testSessionFlow() - Run full functional test
// mutChatbot.clearAllSessions() - Clear all data

window.mutChatbot = {
    viewPastConversations: function() {
        const sessions = ChatbotSessionManager.getPastSessions();
        console.log("📋 Past Conversations (" + sessions.length + "):");
        sessions.forEach((session, index) => {
            const date = new Date(session.createdAt).toLocaleString();
            const msgCount = session.messages.length;
            console.log(`${index + 1}. Session ID: ${session.id} | Created: ${date} | Messages: ${msgCount}`);
            session.messages.forEach((msg, i) => {
                console.log(`   [${i}] ${msg.sender}: ${msg.text.substring(0, 50)}...`);
            });
        });
        return sessions;
    },

    getCurrentSession: function() {
        const current = localStorage.getItem(ChatbotSessionManager.CURRENT_SESSION_KEY);
        if (current) {
            const session = JSON.parse(current);
            console.log("📌 Current Session:");
            console.log(`  ID: ${session.id}`);
            console.log(`  Created: ${new Date(session.createdAt).toLocaleString()}`);
            console.log(`  Last Active: ${new Date(session.lastActive).toLocaleString()}`);
            console.log(`  Messages: ${session.messages.length}`);
            session.messages.forEach((msg, i) => {
                console.log(`    [${i}] ${msg.sender}: ${msg.text.substring(0, 50)}...`);
            });
            return session;
        } else {
            console.log("📌 No current session");
            return null;
        }
    },

    getSessionStats: function() {
        const sessions = ChatbotSessionManager.getPastSessions();
        const current = localStorage.getItem(ChatbotSessionManager.CURRENT_SESSION_KEY);
        const currentSession = current ? JSON.parse(current) : null;
        const currentMsgs = currentSession ? currentSession.messages.length : 0;
        const totalMessages = sessions.reduce((sum, s) => sum + s.messages.length, 0) + currentMsgs;
        
        console.log("📊 Chatbot Statistics:");
        console.log(`  Total Past Sessions: ${sessions.length}`);
        console.log(`  Current Session: ${current ? 'Active' : 'None'}`);
        console.log(`  Current Session Messages: ${currentMsgs}`);
        console.log(`  Total Messages: ${totalMessages}`);
        console.log(`  Session Timeout: ${ChatbotSessionManager.SESSION_TIMEOUT / 1000 / 60} minutes`);
    },

    testNewSession: function() {
        console.log("🧪 Testing new session creation...");
        const before = this.getCurrentSession();
        const newSession = ChatbotSessionManager.forceNewSession();
        const after = this.getCurrentSession();
        
        console.log("✅ Test Result:");
        console.log(`  Before ID: ${before ? before.id : 'None'}`);
        console.log(`  After ID: ${after.id}`);
        console.log(`  New Session Created: ${before && after && before.id !== after.id ? 'YES ✓' : 'FAILED ✗'}`);
        console.log(`  Old Session Saved: ${ChatbotSessionManager.getPastSessions().length > 0 ? 'YES ✓' : 'FAILED ✗'}`);
    },

    testSessionFlow: function() {
        console.log("🧪 Testing full session flow...");
        
        // Step 1: Create new session
        console.log("\n1️⃣ Creating new session...");
        this.clearAllSessions();
        const session1 = ChatbotSessionManager.forceNewSession();
        ChatbotSessionManager.saveMessage(session1.id, "Hello", "user");
        console.log(`  ✓ Session created with ID: ${session1.id}`);
        
        // Step 2: Create another session
        console.log("\n2️⃣ Creating second session (should save first to history)...");
        const session2 = ChatbotSessionManager.forceNewSession();
        console.log(`  ✓ Session 2 created with ID: ${session2.id}`);
        console.log(`  ✓ Past sessions count: ${ChatbotSessionManager.getPastSessions().length}`);
        
        // Step 3: Check current session
        console.log("\n3️⃣ Checking current session...");
        const current = this.getCurrentSession();
        console.log(`  ✓ Current session ID: ${current.id}`);
        console.log(`  ✓ Is Session 2: ${current.id === session2.id ? 'YES ✓' : 'FAILED ✗'}`);
        
        console.log("\n✅ Flow test complete!");
    },

    clearAllSessions: function() {
        if (confirm("⚠️ This will delete all chat history. Are you sure?")) {
            localStorage.removeItem(ChatbotSessionManager.STORAGE_KEY);
            localStorage.removeItem(ChatbotSessionManager.CURRENT_SESSION_KEY);
            console.log("✅ All sessions cleared!");
            location.reload();
        }
    }
};

// Scroll reveal animation for cards
document.addEventListener("DOMContentLoaded", function() {
    const cards = document.querySelectorAll(".card");

    function revealCards() {
        cards.forEach(card => {
            const cardTop = card.getBoundingClientRect().top;
            const windowHeight = window.innerHeight;
            if (cardTop < windowHeight - 100) {
                card.style.opacity = "1";
                card.style.transform = "translateY(0)";
            }
        });
    }

    // Set initial state
    cards.forEach(card => {
        card.style.opacity = "0";
        card.style.transform = "translateY(30px)";
        card.style.transition = "opacity 0.6s ease, transform 0.6s ease";
    });

    window.addEventListener("scroll", revealCards);
    revealCards(); // trigger on load


   // ===== Career Carousel =====
(function() {
    const track = document.querySelector('.carousel-track');
    const cards = Array.from(document.querySelectorAll('.carousel-card'));
    const prevBtn = document.querySelector('.carousel-btn.prev');
    const nextBtn = document.querySelector('.carousel-btn.next');
    const dotsContainer = document.querySelector('.carousel-dots');
    
    if (!track || cards.length === 0) return;
    
    let cardWidth = cards[0].getBoundingClientRect().width;
    let cardMargin = 32;
    let cardsPerView = window.innerWidth > 768 ? 3 : 1;
    let currentIndex = 1;
    
    const firstClones = cards.slice(0, cardsPerView).map(card => card.cloneNode(true));
    const lastClones = cards.slice(-cardsPerView).map(card => card.cloneNode(true));
    
    lastClones.forEach(clone => track.prepend(clone));
    firstClones.forEach(clone => track.appendChild(clone));
    
    const allCards = document.querySelectorAll('.carousel-card');
    const totalCards = allCards.length;
    
    const initialOffset = cardWidth * cardsPerView + cardMargin * cardsPerView;
    track.style.transform = `translateX(-${initialOffset}px)`;
    
    if (dotsContainer) {
        for (let i = 0; i < cards.length; i++) {
            const dot = document.createElement('span');
            dot.classList.add('dot');
            dot.dataset.index = i;
            dotsContainer.appendChild(dot);
        }
        updateDots(0);
    }
    
    function updateDots(index) {
        const dots = document.querySelectorAll('.dot');
        dots.forEach((dot, i) => {
            if (i === index) dot.classList.add('active');
            else dot.classList.remove('active');
        });
    }
    
    function moveToSlide(index) {
        const offset = (index + cardsPerView) * (cardWidth + cardMargin);
        track.style.transform = `translateX(-${offset}px)`;
        currentIndex = index;
        
        if (dotsContainer) {
            let realIndex = (index % cards.length + cards.length) % cards.length;
            updateDots(realIndex);
        }
    }
    
    function nextSlide() {
        if (currentIndex >= cards.length + cardsPerView - 1) {
            track.style.transition = 'none';
            moveToSlide(0);
            setTimeout(() => track.style.transition = 'transform 0.5s ease');
        } else {
            moveToSlide(currentIndex + 1);
        }
    }
    
    function prevSlide() {
        if (currentIndex <= 0) {
            track.style.transition = 'none';
            moveToSlide(cards.length - 1);
            setTimeout(() => track.style.transition = 'transform 0.5s ease');
        } else {
            moveToSlide(currentIndex - 1);
        }
    }
    
    if (prevBtn) prevBtn.addEventListener('click', () => {
        prevSlide();
        resetAutoPlay();
    });
    
    if (nextBtn) nextBtn.addEventListener('click', () => {
        nextSlide();
        resetAutoPlay();
    });
    
    if (dotsContainer) {
        dotsContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('dot')) {
                const index = parseInt(e.target.dataset.index);
                moveToSlide(index);
                resetAutoPlay();
            }
        });
    }
    
    let autoPlayInterval;
    const autoPlayDelay = 3000;
    
    function startAutoPlay() {
        autoPlayInterval = setInterval(() => {
            nextSlide();
        }, autoPlayDelay);
    }
    
    function stopAutoPlay() {
        clearInterval(autoPlayInterval);
    }
    
    function resetAutoPlay() {
        stopAutoPlay();
        startAutoPlay();
    }
    
    startAutoPlay();
    
    const carouselContainer = document.querySelector('.carousel-container');
    if (carouselContainer) {
        carouselContainer.addEventListener('mouseenter', stopAutoPlay);
        carouselContainer.addEventListener('mouseleave', startAutoPlay);
    }
    
    window.addEventListener('resize', () => {
        cardWidth = cards[0].getBoundingClientRect().width;
        cardsPerView = window.innerWidth > 768 ? 3 : 1;
        moveToSlide(currentIndex);
    });
})(); 
});


// Adjust scroll animation distance on window resize
const scrollTrack = document.querySelector('.scroll-track');
if (scrollTrack) {
    const updateAnimation = () => {
        const card = document.querySelector('.scroll-card');
        if (!card) return;
        const cardWidth = card.offsetWidth;
        const gap = 32;
        const totalWidth = (cardWidth + gap) * 4;
        scrollTrack.style.animation = `scrollLoop 40s linear infinite`;
        scrollTrack.style.animationName = 'none';
        setTimeout(() => {
            scrollTrack.style.animationName = 'scrollLoop';
        }, 10);
    };
    
    window.addEventListener('resize', updateAnimation);
}

document.addEventListener("DOMContentLoaded", function() {
    const backToTop = document.getElementById('back-to-top');

    if (backToTop) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 200) {
                backToTop.style.display = 'flex';
            } else {
                backToTop.style.display = 'none';
            }
        });

        backToTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
});

// Toggle search box
const searchToggle = document.getElementById('search-toggle');
const searchBox = document.getElementById('search-box');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchSuggestions = document.getElementById('search-suggestions');

// ICT-related search topics for fallback
const ictSearchTopics = [
    "Diploma in Information Technology",
    "Advanced Diploma in ICT",
    "Admission requirements",
    "ICT careers",
    "Apply to MUT",
    "Fees and NSFAS",
    "Department labs",
    "Software Developer",
    "Network Engineer",
    "Cybersecurity",
    "Contact MUT",
    "Student portal"
];

// Get AI-powered search suggestions
async function getSearchSuggestions(query) {
    const trimmedQuery = (query || '').trim();
    if (!trimmedQuery) {
        searchSuggestions.classList.remove('active');
        return;
    }

    const lowerQuery = trimmedQuery.toLowerCase();
    const localSuggestions = ictSearchTopics.filter(topic =>
        topic.toLowerCase().includes(lowerQuery)
    );

    const suggestions = [];
    if (!localSuggestions.some(topic => topic.toLowerCase() === lowerQuery)) {
        suggestions.push(trimmedQuery);
    }
    suggestions.push(...localSuggestions.slice(0, 5 - suggestions.length));

    displaySuggestions(suggestions.slice(0, 5));
}

function displaySuggestions(suggestions) {
    if (suggestions.length === 0) {
        searchSuggestions.classList.remove('active');
        return;
    }

    searchSuggestions.innerHTML = suggestions
        .map(suggestion => `
            <div class="search-suggestion-item" data-query="${suggestion}">
                <i class="fas fa-search"></i>
                <span>${suggestion}</span>
            </div>
        `)
        .join('');

    searchSuggestions.classList.add('active');

    document.querySelectorAll('.search-suggestion-item').forEach(item => {
        item.addEventListener('click', () => {
            searchInput.value = item.dataset.query;
            performSearch(item.dataset.query);
        });
    });
}

// Perform search
function performSearch(query) {
    const searchQuery = query || searchInput.value.trim();
    if (searchQuery) {
        window.open(`https://www.mut.ac.za/?s=${encodeURIComponent(searchQuery)}`, '_blank');
        searchBox.style.display = 'none';
        searchSuggestions.classList.remove('active');
        searchInput.value = '';
    }
}

// Only set up search if all required elements exist
if (searchToggle && searchBox && searchInput && searchBtn && searchSuggestions) {
    searchToggle.addEventListener('click', () => {
        searchBox.style.display = searchBox.style.display === 'flex' ? 'none' : 'flex';
        searchInput.focus();
        searchSuggestions.classList.remove('active');
    });

    // Close suggestions when clicking outside
    document.addEventListener('click', (e) => {
        if (!searchBox.contains(e.target) && e.target !== searchToggle) {
            searchBox.style.display = 'none';
            searchSuggestions.classList.remove('active');
        }
    });

    // Show suggestions on input
    let suggestionTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(suggestionTimeout);
        suggestionTimeout = setTimeout(() => {
            getSearchSuggestions(e.target.value);
        }, 300);
    });

    searchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        performSearch();
    });

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            performSearch();
        }
    });
}

// ===== FILE UPLOAD FUNCTIONALITY =====

// Store uploaded files for each form
const uploadedFiles = {
    support: [],
    enquiry: []
};

// Toggle upload menu visibility
function toggleUploadMenu(menuId) {
    const menu = document.getElementById(menuId);
    if (menu) {
        menu.classList.toggle('hidden');
        
        // Close menu when clicking outside
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target) && !e.target.closest('.btn-upload')) {
                menu.classList.add('hidden');
                document.removeEventListener('click', closeMenu);
            }
        });
    }
}

// Trigger file input click
function triggerFileUpload(inputId, type) {
    const input = document.getElementById(inputId);
    if (input) {
        input.click();
    }
}

// Handle file upload and display attachment
function handleFileUpload(event, formType) {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
        alert('File size exceeds 10MB limit. Please choose a smaller file.');
        return;
    }

    // Store file reference
    uploadedFiles[formType].push(file);

    // Create attachment display item
    const attachmentsList = document.getElementById(`${formType}-attachments`);
    if (attachmentsList) {
        const attachmentItem = document.createElement('div');
        attachmentItem.className = 'attachment-item';
        attachmentItem.innerHTML = `
            <i class="fas fa-${getFileIcon(file.type)}"></i>
            <span>${file.name}</span>
            <button type="button" class="attachment-remove" onclick="removeAttachment('${formType}', '${file.name}')">
                <i class="fas fa-times"></i>
            </button>
        `;
        attachmentsList.appendChild(attachmentItem);
    }

    // Close upload menu
    const menuId = `${formType}-upload-menu`;
    const menu = document.getElementById(menuId);
    if (menu) {
        menu.classList.add('hidden');
    }

    // Reset file input
    event.target.value = '';
}

// Remove attachment
function removeAttachment(formType, fileName) {
    // Remove file from uploaded files array
    uploadedFiles[formType] = uploadedFiles[formType].filter(f => f.name !== fileName);

    // Remove display item
    const attachmentsList = document.getElementById(`${formType}-attachments`);
    if (attachmentsList) {
        const items = attachmentsList.querySelectorAll('.attachment-item');
        items.forEach(item => {
            if (item.textContent.includes(fileName)) {
                item.remove();
            }
        });
    }
}

// Get appropriate file icon based on type
function getFileIcon(fileType) {
    if (fileType.startsWith('image/')) return 'image';
    if (fileType.includes('pdf')) return 'file-pdf';
    if (fileType.includes('word') || fileType.includes('document')) return 'file-word';
    if (fileType.includes('spreadsheet') || fileType.includes('excel')) return 'file-excel';
    return 'file';
}

// Capture screenshot using html2canvas
function captureScreenshot(formType) {
    // Check if html2canvas is available
    if (typeof html2canvas === 'undefined') {
        alert('Loading screenshot tool... Please try again in a moment.');
        loadHtml2Canvas();
        return;
    }

    // Hide modals/overlays temporarily
    const uploadMenu = document.getElementById(`${formType}-upload-menu`);
    if (uploadMenu) {
        uploadMenu.classList.add('hidden');
    }

    // Capture screenshot
    html2canvas(document.body, {
        allowTaint: true,
        useCORS: true,
        backgroundColor: '#ffffff'
    }).then(canvas => {
        // Convert canvas to blob
        canvas.toBlob(blob => {
            // Create file from blob
            const fileName = `screenshot-${Date.now()}.png`;
            const file = new File([blob], fileName, { type: 'image/png' });

            // Store file
            uploadedFiles[formType].push(file);

            // Display attachment
            const attachmentsList = document.getElementById(`${formType}-attachments`);
            if (attachmentsList) {
                const attachmentItem = document.createElement('div');
                attachmentItem.className = 'attachment-item';
                attachmentItem.innerHTML = `
                    <i class="fas fa-image"></i>
                    <span>${fileName}</span>
                    <button type="button" class="attachment-remove" onclick="removeAttachment('${formType}', '${fileName}')">
                        <i class="fas fa-times"></i>
                    </button>
                `;
                attachmentsList.appendChild(attachmentItem);
            }

            alert('Screenshot captured successfully!');
        }, 'image/png', 0.95);
    }).catch(err => {
        alert('Failed to capture screenshot. Please try uploading a file instead.');
        console.error('Screenshot error:', err);
    });
}

// Load html2canvas library
function loadHtml2Canvas() {
    if (typeof html2canvas === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
        document.head.appendChild(script);
    }
}
