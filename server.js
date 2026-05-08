require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const Groq = require('groq-sdk');
const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;
const LOCAL_BACKEND_URL = `http://localhost:${PORT}`;

// Validate environment variables
if (!process.env.GROQ_API_KEY) {
    console.error('❌ GROQ_API_KEY not found in .env file');
    process.exit(1);
}

// ==============================
// SETUP
// ==============================

// Groq
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

// Supabase
const supabase = createClient(
    process.env.SUPABASE_URL || 'https://ztciieafcfqfuvlorxcm.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_Y0gMZKXakOWADT4JCYxG1w_mbumVa56'
);

// Email
const transporter = process.env.EMAIL_USER && process.env.EMAIL_PASS
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    })
    : null;

// ==============================
// HELPERS
// ==============================

const sanitizeInput = (input) => {
    if (typeof input !== 'string') return '';
    return input.substring(0, 500).replace(/[<>"']/g, '').trim();
};

const normalizeEmail = (email) => email.trim().toLowerCase();
const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(email);
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

const buildNameFromEmail = (email) => {
    const localPart = email.split('@')[0] || 'Portal User';
    return localPart
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, char => char.toUpperCase())
        .trim() || 'Portal User';
};

const makeSupabaseError = (error, action) => {
    const message = error?.message || String(error);
    const isRlsError = error?.code === '42501' || /row-level security|permission denied/i.test(message);

    if (isRlsError && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
        return new Error(
            `Supabase blocked ${action}. Add SUPABASE_SERVICE_ROLE_KEY to .env for server-side database writes, or create Row Level Security policies for the anon role.`
        );
    }

    return error;
};

function normalizePasswordHash(passwordHash) {
    if (typeof passwordHash !== 'string') return '';
    return passwordHash.substring(0, 200).replace(/[^a-zA-Z0-9._:-]/g, '');
}

function buildUserProfileUpdates(profile = {}) {
    const updates = {};
    const hasStudentId = hasOwn(profile, 'studentId') || hasOwn(profile, 'student_id');

    if (hasOwn(profile, 'name')) {
        const cleanName = sanitizeInput(profile.name);
        if (cleanName) updates.name = cleanName;
    }

    if (hasStudentId) {
        const rawStudentId = hasOwn(profile, 'studentId') ? profile.studentId : profile.student_id;
        const cleanStudentId = sanitizeInput(rawStudentId);
        updates.student_id = cleanStudentId && cleanStudentId.toUpperCase() !== 'N/A'
            ? cleanStudentId
            : null;
    }

    if (hasOwn(profile, 'passwordHash') || hasOwn(profile, 'password_hash')) {
        const rawPasswordHash = hasOwn(profile, 'passwordHash') ? profile.passwordHash : profile.password_hash;
        const cleanPasswordHash = normalizePasswordHash(rawPasswordHash);
        if (cleanPasswordHash) updates.password_hash = cleanPasswordHash;
    }

    return updates;
}

async function findOrCreatePortalUser(email, profile = {}) {
    const cleanEmail = normalizeEmail(email);
    const profileUpdates = buildUserProfileUpdates(profile);

    const { data: existingUser, error: selectError } = await supabase
        .from('users')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

    if (selectError) {
        throw makeSupabaseError(selectError, 'the user lookup');
    }

    if (existingUser?.id) {
        if (Object.keys(profileUpdates).length > 0) {
            const { error: updateError } = await supabase
                .from('users')
                .update(profileUpdates)
                .eq('id', existingUser.id);

            if (updateError) {
                throw makeSupabaseError(updateError, 'the user update');
            }
        }

        return existingUser.id;
    }

    const newUser = {
        name: profileUpdates.name || buildNameFromEmail(cleanEmail),
        email: cleanEmail,
        student_id: hasOwn(profileUpdates, 'student_id') ? profileUpdates.student_id : null,
        password_hash: profileUpdates.password_hash || `external-${Date.now().toString(36)}`,
        status: 'active'
    };

    const { data: createdUser, error: insertError } = await supabase
        .from('users')
        .insert([newUser])
        .select('id')
        .single();

    if (insertError) {
        if (insertError.code === '23505') {
            const { data: racedUser, error: racedSelectError } = await supabase
                .from('users')
                .select('id')
                .eq('email', cleanEmail)
                .single();

            if (racedSelectError) {
                throw makeSupabaseError(racedSelectError, 'the user lookup');
            }

            if (Object.keys(profileUpdates).length > 0) {
                const { error: racedUpdateError } = await supabase
                    .from('users')
                    .update(profileUpdates)
                    .eq('id', racedUser.id);

                if (racedUpdateError) {
                    throw makeSupabaseError(racedUpdateError, 'the user update');
                }
            }

            return racedUser.id;
        }

        throw makeSupabaseError(insertError, 'the user insert');
    }

    return createdUser.id;
}

async function findOrCreateChatSession(sessionId, userId = null) {
    const cleanSessionId = sanitizeInput(String(sessionId || ''));

    if (!cleanSessionId) {
        return null;
    }

    const { data: existingSession, error: selectError } = await supabase
        .from('chat_sessions')
        .select('id')
        .eq('session_id', cleanSessionId)
        .maybeSingle();

    if (selectError) {
        throw makeSupabaseError(selectError, 'the chat session lookup');
    }

    if (existingSession?.id) {
        const updates = { last_active: new Date().toISOString() };
        if (userId) updates.user_id = userId;

        const { error: updateError } = await supabase
            .from('chat_sessions')
            .update(updates)
            .eq('id', existingSession.id);

        if (updateError) {
            throw makeSupabaseError(updateError, 'the chat session update');
        }

        return existingSession.id;
    }

    const { data: createdSession, error: insertError } = await supabase
        .from('chat_sessions')
        .insert([{
            session_id: cleanSessionId,
            user_id: userId,
            last_active: new Date().toISOString()
        }])
        .select('id')
        .single();

    if (insertError) {
        throw makeSupabaseError(insertError, 'the chat session insert');
    }

    return createdSession.id;
}

function authMiddleware(req, res, next) {
    const token = req.headers['x-auth-token'] || req.query.token;
    if (!token || token !== process.env.DEMO_AUTH_TOKEN) {
        return res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }
    next();
}

// ==============================
// MIDDLEWARE
// ==============================

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com"
    );
    next();
});

app.use(cors({
    origin(origin, callback) {
        if (!origin) return callback(null, true);

        try {
            const url = new URL(origin);
            if (['localhost', '127.0.0.1'].includes(url.hostname)) {
                return callback(null, true);
            }
        } catch (err) {
            return callback(err);
        }

        return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST']
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ limit: '10kb', extended: true }));
app.use(express.static(path.join(__dirname)));

// ==============================
// DATA
// ==============================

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

// ==============================
// ROUTES
// ==============================

// Register / sync portal user profile
app.post('/api/register', async (req, res) => {
    const name = sanitizeInput(req.body.name);
    const cleanEmail = typeof req.body.email === 'string' ? normalizeEmail(req.body.email) : '';
    const studentId = sanitizeInput(req.body.studentId ?? req.body.student_id ?? '');
    const passwordHash = normalizePasswordHash(req.body.passwordHash ?? req.body.password_hash ?? '');

    if (!name || !cleanEmail || !passwordHash) {
        return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: 'Invalid email address.' });
    }

    try {
        const userId = await findOrCreatePortalUser(cleanEmail, {
            name,
            studentId,
            passwordHash
        });

        res.status(201).json({
            message: 'Account saved to database.',
            user: {
                id: userId,
                name,
                email: cleanEmail,
                studentId: studentId || null
            }
        });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: err.message || 'Failed to create account.' });
    }
});

// Appointment
app.post('/api/appointment', async (req, res) => {
    const { date, time, department, topic, email } = req.body;
    const cleanEmail = typeof email === 'string' ? normalizeEmail(email) : '';

    if (!date || !time || !department || !topic || !cleanEmail) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: 'Invalid email address.' });
    }

    try {
        const userId = await findOrCreatePortalUser(cleanEmail);

        // Save to Supabase
        const { error } = await supabase
            .from('appointments')
            .insert([{
                email: cleanEmail,
                appointment_date: date,
                appointment_time: time,
                department: department,
                topic: topic,
                status: 'pending',
                user_id: userId,
                submitted_at: new Date().toISOString()
            }]);

        if (error) throw makeSupabaseError(error, 'the appointment insert');

        // Send confirmation email
        if (transporter) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: cleanEmail,
                subject: 'ICT Appointment Confirmation',
                text: `Your appointment is set for ${date} at ${time} with ${department}\nTopic: ${topic}`
            });
        } else {
            console.warn('Appointment saved, but EMAIL_USER/EMAIL_PASS are not configured. Skipping confirmation email.');
        }

        res.json({
            message: transporter
                ? 'Appointment set! Confirmation email sent.'
                : 'Appointment set! Email confirmation is not configured yet.'
        });

    } catch (err) {
        console.error('Error:', err);
        res.status(500).json({ error: err.message || 'Failed to set appointment.' });
    }
});

// Support Request
app.post('/api/support', async (req, res) => {
    const { issueType, priority, description, device, email } = req.body;
    const cleanEmail = typeof email === 'string' ? normalizeEmail(email) : '';

    if (!issueType || !priority || !description || !device || !cleanEmail) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: 'Invalid email address.' });
    }

    try {
        const userId = await findOrCreatePortalUser(cleanEmail);

        // Generate ticket ID
        const ticketId = `ICT-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;

        // Save to Supabase
        const { error } = await supabase
            .from('support_requests')
            .insert([{
                ticket_id: ticketId,
                issue_type: issueType,
                priority: priority,
                description: description,
                device: device,
                status: 'open',
                user_id: userId,
                submitted_at: new Date().toISOString()
            }]);

        if (error) throw makeSupabaseError(error, 'the support request insert');

        // Send confirmation email
        if (transporter) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: cleanEmail,
                subject: `Support Ticket Created: ${ticketId}`,
                text: `Your support request has been created.\nTicket ID: ${ticketId}\nPriority: ${priority}\nIssue: ${description}\n\nWe will get back to you shortly.`
            });
        }

        res.json({ message: 'Support request submitted!', ticketId });

    } catch (err) {
        console.error('Error:', err);
        res.status(500).json({ error: err.message || 'Failed to submit support request.' });
    }
});

// Course Enquiry
app.post('/api/enquiry', async (req, res) => {
    const { programme, question, background, wantContact, email } = req.body;
    const cleanEmail = typeof email === 'string' ? normalizeEmail(email) : '';

    if (!programme || !question || !cleanEmail) {
        return res.status(400).json({ error: 'Programme, question, and email are required.' });
    }

    if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ error: 'Invalid email address.' });
    }

    try {
        const userId = await findOrCreatePortalUser(cleanEmail);

        // Save to Supabase
        const { error } = await supabase
            .from('course_enquiries')
            .insert([{
                programme: programme,
                question: question,
                background: background || null,
                wants_contact: wantContact || false,
                status: 'new',
                user_id: userId,
                submitted_at: new Date().toISOString()
            }]);

        if (error) throw makeSupabaseError(error, 'the course enquiry insert');

        // Send confirmation email
        if (transporter) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: cleanEmail,
                subject: 'Course Enquiry Received',
                text: `Thank you for your enquiry about ${programme}.\n\nYour question: ${question}\n\nThe ICT department will respond to you shortly.`
            });
        }

        res.json({ message: 'Enquiry submitted successfully!' });

    } catch (err) {
        console.error('Error:', err);
        res.status(500).json({ error: err.message || 'Failed to submit enquiry.' });
    }
});

// Search
app.get('/api/search', async (req, res) => {
    try {
        const query = sanitizeInput(req.query.q || '');

        if (!query || query.length < 2) {
            return res.json({ suggestions: [] });
        }

        const prompt = `Suggest relevant topics for: "${query}" from:\n${ictSearchTopics.join('\n')}`;

        const result = await groq.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model: 'llama-3.1-8b-instant',
        });

        const suggestions = result.choices[0].message.content
            .split('\n')
            .map(s => s.replace('•', '').trim())
            .filter(Boolean)
            .slice(0, 5);

        res.json({ suggestions });

    } catch (err) {
        console.error('Search error:', err);

        const fallback = ictSearchTopics
            .filter(t => t.toLowerCase().includes((req.query.q || '').toLowerCase()))
            .slice(0, 5);

        res.json({ suggestions: fallback });
    }
});

// Chat
app.post('/api/chat', async (req, res) => {
    try {
        const message = sanitizeInput(req.body.message || '');
        const sessionId = req.body.sessionId;
        const cleanEmail = typeof req.body.email === 'string' ? normalizeEmail(req.body.email) : '';

        if (!message || message.length < 2) {
            return res.status(400).json({ error: 'Invalid message' });
        }

        // ICT Keywords for validation
        const ictKeywords = [
            'ict', 'diploma', 'certificate', 'course', 'qualification', 'program',
            'software', 'developer', 'network', 'engineer', 'analyst', 'cybersecurity',
            'admission', 'requirements', 'career', 'job', 'lecturer', 'faculty', 'lab',
            'contact', 'fees', 'apply', 'enrollment', 'mut', 'course', 'java', 'python',
            'database', 'web', 'mobile', 'cloud', 'technology', 'systems', 'it support'
        ];

        // Check if message contains ICT-related keywords
        const lowerMsg = message.toLowerCase();
        const hasICTKeyword = ictKeywords.some(keyword => lowerMsg.includes(keyword));

        // Stricter ICT context with refusal instructions
        const ictContext = `You are Nino, the ICT Virtual Assistant for the Mangosuthu University of Technology (MUT) ICT Department.

YOUR PRIMARY ROLE: ONLY answer questions strictly related to the MUT ICT Department.

ALLOWED TOPICS:
1. ICT Qualifications: Extended Certificate, ECP Diploma, Diploma, Advanced Diploma
2. Admission Requirements: Entry requirements for each qualification
3. Career Opportunities: Software Developer, Systems Analyst, Network Engineer, IT Support Specialist
4. ICT Labs: Software Development Lab, Networking Lab, Cybersecurity Lab
5. Faculty & Lecturers
6. Contact Information
7. Course Content & Curriculum

TOPICS YOU MUST REFUSE:
- General knowledge questions (history, sports, geography, etc.)
- Medical, legal, or financial advice
- Other university departments
- Non-ICT programming help
- Social topics (dating, lifestyle, etc.)
- General chat or small talk
- Questions about celebrities, entertainment, etc.

REFUSAL TEMPLATE: If a question is NOT about MUT ICT programs, politely respond:
"I'm Nino, the ICT Virtual Assistant. I can only help with questions about MUT's ICT Department. Please ask about our qualifications, admission requirements, career paths, or facilities."

CRITICAL: Be extremely strict. If unsure, err on the side of refusing to answer.`;

        // Get Groq response
        const result = await groq.chat.completions.create({
            messages: [
                { role: 'system', content: ictContext },
                { role: 'user', content: message }
            ],
            model: 'llama-3.1-8b-instant',
        });

        let reply = result.choices[0].message.content.trim();

        // Post-processing: Check if response indicates refusal or is very short (might mean rejection)
        // If response mentions "I can only help" or similar, that's correct behavior
        // If response is about non-ICT topics, log it but still send (Groq should refuse)
        
        // Save to chat_messages if sessionId is provided
        if (sessionId) {
            try {
                const userId = cleanEmail && isValidEmail(cleanEmail)
                    ? await findOrCreatePortalUser(cleanEmail)
                    : null;
                const chatSessionId = await findOrCreateChatSession(sessionId, userId);

                if (!chatSessionId) {
                    throw new Error('Chat session could not be created.');
                }

                await supabase.from('chat_messages').insert([
                    { session_id: chatSessionId, sender: 'user', message_text: message },
                    { session_id: chatSessionId, sender: 'bot', message_text: reply }
                ]);
            } catch (dbErr) {
                console.warn('Could not save chat to database:', dbErr.message);
            }
        }

        res.json({ reply });

    } catch (err) {
        console.error('Chat error:', err);
        res.status(500).json({ error: 'Chat failed' });
    }
});

// Protected route
app.get('/dashboard', authMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

// Home
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Health
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', server: 'running' });
});

// ==============================
// START SERVER
// ==============================

app.listen(PORT, () => {
    console.log(`✅ Server running on ${LOCAL_BACKEND_URL}`);
});
