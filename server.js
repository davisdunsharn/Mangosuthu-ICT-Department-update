require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const Groq = require('groq-sdk');

const app = express();
const PORT = process.env.PORT || 3000;

// Validate environment variables
if (!process.env.GROQ_API_KEY) {
    console.error('❌ GROQ_API_KEY not found in .env file');
    process.exit(1);
}

// Set up Groq
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

// Security: Input sanitization function
const sanitizeInput = (input) => {
    if (typeof input !== 'string') return '';
    return input
        .substring(0, 500)  // Limit length
        .replace(/[<>"']/g, '')  // Remove dangerous characters
        .trim();
};


// Simple in-memory rate limiter (no external package required)
const rateLimitStore = new Map();
function rateLimit(maxRequests, windowMs) {
    return (req, res, next) => {
        const ip = req.ip || req.connection.remoteAddress || 'unknown';
        const now = Date.now();
        const windowStart = now - windowMs;
        
        if (!rateLimitStore.has(ip)) {
            rateLimitStore.set(ip, []);
        }
        
        // Remove old timestamps outside window
        const timestamps = rateLimitStore.get(ip).filter(t => t > windowStart);
        
        if (timestamps.length >= maxRequests) {
            return res.status(429).json({
                error: 'Too many requests. Please wait before trying again.',
                reply: '⏳ You are sending messages too quickly. Please wait a moment.'
            });
        }
        
        timestamps.push(now);
        rateLimitStore.set(ip, timestamps);
        next();
    };
}

// Clean up old entries every 5 minutes to prevent memory leaks
setInterval(() => {
    const cutoff = Date.now() - 15 * 60 * 1000;
    for (const [ip, timestamps] of rateLimitStore.entries()) {
        const fresh = timestamps.filter(t => t > cutoff);
        if (fresh.length === 0) rateLimitStore.delete(ip);
        else rateLimitStore.set(ip, fresh);
    }
}, 5 * 60 * 1000);

const chatLimiter = rateLimit(30, 15 * 60 * 1000);   // 30 chat requests per 15 min
const searchLimiter = rateLimit(60, 15 * 60 * 1000); // 60 search requests per 15 min

// Middleware - Security Headers
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com");
    next();
});

// Middleware - CORS (Restricted)
app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost', 'http://localhost:5500'],
    methods: ['GET', 'POST'],
    credentials: false,
    optionsSuccessStatus: 200
}));

app.use(express.json({ limit: '10kb' }));  // Limit request size
app.use(express.urlencoded({ limit: '10kb' }));
app.use(express.static(path.join(__dirname)));

// ICT-related search topics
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

// ========================================
// API ENDPOINTS
// ========================================

/**
 * GET /api/search - Get AI-powered search suggestions
 * Query params: q (search query)
 */
app.get('/api/search', searchLimiter, async (req, res) => {
    try {
        const query = sanitizeInput(req.query.q || '');

        if (!query || query.length < 2) {
            return res.json({ suggestions: [] });
        }

        const suggestPrompt = `You are a search suggestion assistant for MUT ICT Department.

Based on the user search query: "${query}"

Suggest 4-5 most relevant search topics from this list:
${ictSearchTopics.join('\n')}

Rules:
- Only suggest from the list above
- Match relevance to the query
- Format: Return ONLY the suggestions, one per line, starting with • 
- No explanations or extra text

Suggestions:`;

        const result = await groq.chat.completions.create({
            messages: [{ role: 'user', content: suggestPrompt }],
            model: 'llama-3.1-8b-instant',
        });
        const responseText = result.choices[0].message.content;

        const suggestions = responseText
            .split('\n')
            .filter(line => line.trim().startsWith('•'))
            .map(line => line.replace('•', '').trim())
            .filter(line => line.length > 0)
            .slice(0, 5);

        // If no AI suggestions, fall back to local filtering
        if (suggestions.length === 0) {
            const localSuggestions = ictSearchTopics
                .filter(topic => topic.toLowerCase().includes(query.toLowerCase()))
                .slice(0, 5);
            return res.json({ suggestions: localSuggestions });
        }

        res.json({ suggestions });

    } catch (error) {
        console.error('Search error:', error);

        // Fallback to local suggestions
        const localSuggestions = ictSearchTopics
            .filter(topic => topic.toLowerCase().includes((req.query.q || '').toLowerCase()))
            .slice(0, 5);

        res.json({ suggestions: localSuggestions });
    }
});

/**
 * POST /api/chat - Send message to AI chatbot
 * Body: { message: string }
 */
app.post('/api/chat', chatLimiter, async (req, res) => {
    try {
        const message = sanitizeInput(req.body.message || '');

        if (!message || message.length < 2) {
            return res.status(400).json({ error: 'Invalid message' });
        }

        const SYSTEM_PROMPT = `You are an ICT Virtual Assistant for MANGOSUTHU UNIVERSITY OF TECHNOLOGY (MUT) in South Africa ONLY.

IMPORTANT: You are NOT Malta University. You are Mangosuthu University of Technology (MUT) located in Durban, South Africa.

STRICT INSTRUCTIONS:
1. ONLY provide information listed below - DO NOT make up courses or programs
2. Keep ALL responses SHORT (1-3 sentences maximum)
3. Reject ALL questions not related to MUT ICT Department with: "I can only help with questions about MUT's ICT Department. Please contact us at 031 907 7111 or info@mut.ac.za for other queries."

EXACT MUT ICT DEPARTMENT INFORMATION (DO NOT DEVIATE):
Location: 511 Griffiths Mxenge Hwy, Umlazi, Durban, South Africa
Phone: 031 907 7111
Email: info@mut.ac.za
Website: www.mut.ac.za

EXACT COURSES OFFERED:
• Diploma in Information Technology
• Diploma in IT (Extended Program)
• Advanced Diploma in ICT

ADMISSION REQUIREMENTS:
• NSC or equivalent qualification
• Mathematics (must have passed)
• English proficiency

CAREER OPTIONS:
• Software Developer
• Systems Analyst
• Network Engineer
• IT Support Specialist

DEPARTMENT FACILITIES:
• Software Development Lab
• Networking Lab
• Cybersecurity Lab

APPLICATION PROCESS:
• Apply via CAO (Central Applications Office)
• Website: www.cao.ac.za

TOPICS YOU CAN DISCUSS:
✓ What courses we offer (only the 3 listed above)
✓ Admission requirements
✓ Careers in ICT
✓ How to apply
✓ Contact information
✓ Department facilities
✓ Fees/NSFAS funding

TOPICS YOU CANNOT DISCUSS:
✗ DO NOT invent courses or programs
✗ DO NOT provide information about other universities
✗ DO NOT answer general knowledge questions
✗ DO NOT provide tutoring or coding help
✗ DO NOT discuss topics unrelated to MUT ICT`;

        const fullPrompt = `${SYSTEM_PROMPT}\n\nUser: ${message}\n\nAssistant:`;

        const result = await groq.chat.completions.create({
            messages: [{ role: 'user', content: fullPrompt }],
            model: 'llama-3.1-8b-instant',
        });
        const aiResponse = result.choices[0].message.content.trim();

        res.json({
            reply: aiResponse || "I couldn't generate a response. Please try again."
        });

    } catch (error) {
        console.error('Chat error:', error);
        // Don't expose error details to client
        res.status(500).json({
            error: 'Service unavailable',
            reply: "❌ Sorry, I couldn't process that. Please try again shortly."
        });
    }
});

/**
 * GET / - Serve the main HTML page
 */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', server: 'running' });
});

// Start server
app.listen(PORT, () => {
    console.log(`✅ MUT ICT Portal Server running on http://localhost:${PORT}`);
    console.log(`🤖 Groq AI Integration: Active`);
    console.log(`📡 Search API: http://localhost:${PORT}/api/search`);
    console.log(`💬 Chat API: http://localhost:${PORT}/api/chat`);
});