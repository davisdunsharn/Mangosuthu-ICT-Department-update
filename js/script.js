// ===== js/script.js =====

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
            backBtn.style.display = "none";
        } else if (screenName === "conversations") {
            conversationsScreen.style.display = "flex";
            chatTitle.textContent = "Conversations";
            backBtn.style.display = "block";
            populateConversationsList();
        } else if (screenName === "chat") {
            chatScreen.style.display = "flex";
            chatTitle.textContent = "Chat";
            backBtn.style.display = "block";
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
        newBtn.textContent = "✨ Start New Conversation";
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

            // SECURITY FIX: use DOM methods instead of innerHTML with user data
            const avatar = document.createElement("div");
            avatar.className = "conversation-avatar";
            avatar.textContent = "📌";
            const info = document.createElement("div");
            info.className = "conversation-info";
            const titleEl = document.createElement("div");
            titleEl.className = "conversation-title";
            titleEl.textContent = "Current Session";
            const dateEl = document.createElement("div");
            dateEl.className = "conversation-date";
            dateEl.textContent = date + " • " + preview;
            const statusEl = document.createElement("div");
            statusEl.className = "conversation-status " + (isExpired ? "timeout" : "active");
            statusEl.textContent = isExpired ? "Expired" : "Active";
            info.appendChild(titleEl);
            info.appendChild(dateEl);
            item.appendChild(avatar);
            item.appendChild(info);
            item.appendChild(statusEl);
            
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

                // SECURITY FIX: use DOM methods instead of innerHTML with user data
                const avatar2 = document.createElement("div");
                avatar2.className = "conversation-avatar";
                avatar2.textContent = String(index + 1);
                const info2 = document.createElement("div");
                info2.className = "conversation-info";
                const titleEl2 = document.createElement("div");
                titleEl2.className = "conversation-title";
                titleEl2.textContent = "Conversation " + (index + 1);
                const dateEl2 = document.createElement("div");
                dateEl2.className = "conversation-date";
                dateEl2.textContent = date + " • " + preview;
                info2.appendChild(titleEl2);
                info2.appendChild(dateEl2);
                item.appendChild(avatar2);
                item.appendChild(info2);
                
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
            addMessage("👋 Hello! Welcome to MUT ICT. How can I assist you today?", "bot-message", false);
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
        chatBody.scrollTop = chatBody.scrollHeight;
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
        } catch (error) {
            console.error("Error:", error);
            const lastMessage = chatBody.lastChild;
            if (lastMessage && lastMessage.textContent.includes("Thinking")) {
                lastMessage.remove();
            }
            const errorMsg = "❌ Sorry, I couldn't process that. Please try again shortly.";
            addMessage(errorMsg, "bot-message");
            ChatbotSessionManager.saveMessage(currentSession.id, errorMsg, "bot");
        }
    }

    // ===== AI Bot Logic =====
    async function getBotReplyAI(userMessage) {
        try {
            const response = await fetch("http://localhost:3000/api/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    message: userMessage,
                    sessionId: currentSession.id,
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
    document.getElementById("option-new-chat").addEventListener("click", startNewChat);
    
    document.getElementById("option-continue-chat").addEventListener("click", () => {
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

    document.getElementById("option-past-chats").addEventListener("click", () => {
        showScreen("conversations");
    });

    sendBtn.addEventListener("click", sendMessage);

    userInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            sendMessage();
        }
    });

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
    if (!query || query.length < 2) {
        searchSuggestions.classList.remove('active');
        return;
    }

    searchSuggestions.innerHTML = '<div class="search-suggestion-loading"><i class="fas fa-spinner"></i> Finding suggestions...</div>';
    searchSuggestions.classList.add('active');

    try {
        const response = await fetch(`http://localhost:3000/api/search?q=${encodeURIComponent(query)}`);
        const data = await response.json();
        displaySuggestions(data.suggestions || []);
    } catch (error) {
        console.error('Suggestion error:', error);
        // Fallback to local filtering
        const localSuggestions = ictSearchTopics.filter(topic =>
            topic.toLowerCase().includes(query.toLowerCase())
        ).slice(0, 5);
        displaySuggestions(localSuggestions);
    }
}

function displaySuggestions(suggestions) {
    if (suggestions.length === 0) {
        searchSuggestions.classList.remove('active');
        return;
    }

    // SECURITY FIX: Build DOM nodes instead of innerHTML to prevent XSS from suggestion text
    searchSuggestions.innerHTML = '';
    suggestions.forEach(suggestion => {
        const item = document.createElement('div');
        item.className = 'search-suggestion-item';
        item.dataset.query = suggestion;

        const icon = document.createElement('i');
        icon.className = 'fas fa-search';

        const span = document.createElement('span');
        span.textContent = suggestion;

        item.appendChild(icon);
        item.appendChild(span);
        item.addEventListener('click', () => {
            searchInput.value = suggestion;
            performSearch(suggestion);
        });
        searchSuggestions.appendChild(item);
    });

    searchSuggestions.classList.add('active');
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