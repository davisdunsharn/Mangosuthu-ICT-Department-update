// ===== js/auth.js =====
// Authentication System for MUT ICT Services Portal

// ===== STORAGE KEYS =====
const USERS_STORAGE_KEY = 'mutIctUsers';
const CURRENT_USER_KEY = 'mutIctCurrentUser';
const SESSIONS_KEY = 'mutIctSessions';
const BACKEND_API_URL = 'http://localhost:3000';

function getBackendApiBaseUrl() {
    if (window.location.protocol === 'file:') {
        return BACKEND_API_URL;
    }

    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return window.location.port === '3000' ? '' : BACKEND_API_URL;
    }

    return '';
}

function getCurrentUserEmail() {
    try {
        const session = JSON.parse(localStorage.getItem(CURRENT_USER_KEY));
        return session?.email || '';
    } catch (err) {
        return '';
    }
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    initializeAuth();
});

// ===== AUTH SYSTEM INITIALIZATION =====
function initializeAuth() {
    // Check if on auth page
    const authContainer = document.querySelector('.auth-container');
    if (authContainer) {
        // Initialize auth page
        setupAuthListeners();
        // Load saved email if exists
        const savedEmail = localStorage.getItem('mutIctLastEmail');
        if (savedEmail) {
            document.getElementById('login-email').value = savedEmail;
        }
    }

    // Check if on dashboard
    const dashboardContainer = document.querySelector('.dashboard-body');
    if (dashboardContainer) {
        // Check authentication
        checkAuthenticationStatus();
    }
}

// ===== FORM TOGGLE FUNCTIONALITY =====
function toggleForms() {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    loginForm.classList.toggle('active-form');
    registerForm.classList.toggle('active-form');

    // Clear error messages
    clearAllErrors();
}

// ===== SETUP AUTH LISTENERS =====
function setupAuthListeners() {
    // Real-time password strength check
    const registerPassword = document.getElementById('register-password');
    if (registerPassword) {
        registerPassword.addEventListener('input', function() {
            updatePasswordStrength(this.value);
        });
    }
}

// ===== PASSWORD STRENGTH VALIDATION =====
function updatePasswordStrength(password) {
    const strengthDiv = document.getElementById('password-strength');
    if (!strengthDiv) return;

    let strength = 0;
    let feedback = '';

    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;

    if (password.length === 0) {
        strengthDiv.innerHTML = '';
    } else if (strength < 2) {
        strengthDiv.innerHTML = '<span class="strength-weak">Weak password</span>';
    } else if (strength < 4) {
        strengthDiv.innerHTML = '<span class="strength-fair">Fair password</span>';
    } else if (strength < 5) {
        strengthDiv.innerHTML = '<span class="strength-good">Good password</span>';
    } else {
        strengthDiv.innerHTML = '<span class="strength-strong">Strong password</span>';
    }
}

// ===== TOGGLE PASSWORD VISIBILITY =====
function toggleLoginPassword() {
    const passwordInput = document.getElementById('login-password');
    const icon = event.currentTarget.querySelector('i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

function toggleRegisterPassword() {
    const passwordInput = document.getElementById('register-password');
    const icon = event.currentTarget.querySelector('i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

function toggleConfirmPassword() {
    const passwordInput = document.getElementById('register-confirm-password');
    const icon = event.currentTarget.querySelector('i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

// ===== SIMPLE PASSWORD HASHING (for demo) =====
function hashPassword(password) {
    // Simple hash function for demo purposes
    // In production, use bcrypt or similar
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
        const char = password.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(16);
}

// ===== USER VALIDATION FUNCTIONS =====
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePassword(password) {
    // At least 8 characters
    return password.length >= 8;
}

function getUsers() {
    const stored = localStorage.getItem(USERS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
}

function saveUsers(users) {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function normalizeStudentId(studentId) {
    const cleanStudentId = (studentId || '').trim();
    return cleanStudentId && cleanStudentId.toUpperCase() !== 'N/A' ? cleanStudentId : 'N/A';
}

function upsertLocalUser(user) {
    const users = getUsers();
    const existingIndex = users.findIndex(existingUser =>
        existingUser.email.toLowerCase() === user.email.toLowerCase()
    );

    if (existingIndex >= 0) {
        users[existingIndex] = {
            ...users[existingIndex],
            ...user,
            updatedAt: new Date().toISOString()
        };
    } else {
        users.push(user);
    }

    saveUsers(users);
}

function getLocalUserByEmail(email) {
    if (!email) return null;
    return getUsers().find(user => user.email.toLowerCase() === email.toLowerCase()) || null;
}

async function saveUserProfileToDatabase(user) {
    const response = await fetch(`${getBackendApiBaseUrl()}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: user.name,
            email: user.email,
            studentId: user.studentId === 'N/A' ? '' : user.studentId,
            passwordHash: user.passwordHash
        })
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || 'Could not save account to the database.');
    }

    return data.user;
}

async function syncLocalUserProfileByEmail(email) {
    const localUser = getLocalUserByEmail(email);
    if (!localUser) return null;
    return saveUserProfileToDatabase(localUser);
}

// ===== REGISTRATION HANDLER =====
async function handleRegister(event) {
    event.preventDefault();
    clearAllErrors();

    // Get form values
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const studentId = document.getElementById('register-studentid').value.trim();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;
    const messageDiv = document.getElementById('register-message');

    // Validation
    let isValid = true;

    // Name validation
    if (name.length < 2) {
        showError('register-name-error', 'Name must be at least 2 characters');
        isValid = false;
    }

    // Email validation
    if (!validateEmail(email)) {
        showError('register-email-error', 'Please enter a valid email address');
        isValid = false;
    }

    // Password validation
    if (!validatePassword(password)) {
        showError('register-password-error', 'Password must be at least 8 characters');
        isValid = false;
    }

    // Confirm password validation
    if (password !== confirmPassword) {
        showError('confirm-password-error', 'Passwords do not match');
        isValid = false;
    }

    if (!isValid) {
        messageDiv.className = 'form-message error';
        messageDiv.textContent = 'Please fix the errors above';
        return;
    }

    const submitButton = event.target.querySelector('button[type="submit"]');
    const passwordHash = hashPassword(password);

    // Create or update local user after the database accepts the profile.
    const newUser = {
        id: generateUserId(),
        name: name,
        email: email,
        studentId: normalizeStudentId(studentId),
        passwordHash,
        createdAt: new Date().toISOString(),
        lastLogin: null
    };

    try {
        if (submitButton) submitButton.disabled = true;
        messageDiv.className = 'form-message';
        messageDiv.textContent = 'Creating account...';

        const savedUser = await saveUserProfileToDatabase(newUser);
        if (savedUser?.id) newUser.id = savedUser.id;

        upsertLocalUser(newUser);

        // Show success message
        messageDiv.className = 'form-message success';
        messageDiv.innerHTML = '<i class="fas fa-check-circle"></i> Account created successfully and saved to the database! Please sign in.';

        // Reset form and switch to login
        document.getElementById('register-container').reset();
        setTimeout(() => {
            toggleForms();
            messageDiv.textContent = '';
        }, 2000);
    } catch (err) {
        const message = err.message === 'Failed to fetch'
            ? 'Could not reach the backend. Start it with npm start, then create the account again.'
            : err.message;
        messageDiv.className = 'form-message error';
        messageDiv.textContent = message || 'Account could not be saved to the database.';
    } finally {
        if (submitButton) submitButton.disabled = false;
    }
}

// ===== LOGIN HANDLER =====
async function handleLogin(event) {
    event.preventDefault();
    clearAllErrors();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const messageDiv = document.getElementById('login-message');

    // Validation
    let isValid = true;

    if (!validateEmail(email)) {
        showError('login-email-error', 'Please enter a valid email address');
        isValid = false;
    }

    if (password.length === 0) {
        showError('login-password-error', 'Password is required');
        isValid = false;
    }

    if (!isValid) {
        messageDiv.className = 'form-message error';
        messageDiv.textContent = 'Please fix the errors above';
        return;
    }

    // Find user
    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
        messageDiv.className = 'form-message error';
        messageDiv.innerHTML = '<i class="fas fa-times-circle"></i> Email not found';
        return;
    }

    // Verify password
    const passwordHash = hashPassword(password);
    if (user.passwordHash !== passwordHash) {
        messageDiv.className = 'form-message error';
        messageDiv.innerHTML = '<i class="fas fa-times-circle"></i> Incorrect password';
        return;
    }

    // Update last login
    user.lastLogin = new Date().toISOString();
    users[users.findIndex(u => u.id === user.id)] = user;
    saveUsers(users);

    try {
        const savedUser = await saveUserProfileToDatabase(user);
        if (savedUser?.id) {
            user.id = savedUser.id;
            users[users.findIndex(u => u.email.toLowerCase() === user.email.toLowerCase())] = user;
            saveUsers(users);
        }
    } catch (err) {
        console.warn('Could not sync user profile to database:', err.message);
    }

    // Save current session
    const session = {
        userId: user.id,
        email: user.email,
        name: user.name,
        loginTime: new Date().toISOString(),
        sessionId: generateSessionId()
    };
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(session));

    // Save last email
    localStorage.setItem('mutIctLastEmail', email);

    // Show success message
    messageDiv.className = 'form-message success';
    messageDiv.innerHTML = '<i class="fas fa-check-circle"></i> Login successful! Redirecting...';

    // Redirect to dashboard
    setTimeout(() => {
        window.location.href = 'dashboard.html';
    }, 1500);
}

// ===== LOGOUT HANDLER =====
function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear current session
        localStorage.removeItem(CURRENT_USER_KEY);

        // Redirect to auth page
        window.location.href = 'auth.html';
    }
}

// ===== DASHBOARD FUNCTIONS =====
function isUserLoggedIn() {
    const session = localStorage.getItem(CURRENT_USER_KEY);
    return session !== null;
}

function checkAuthenticationStatus() {
    if (!isUserLoggedIn()) {
        window.location.href = 'auth.html';
        return false;
    }
    return true;
}

function loadDashboardData() {
    const session = JSON.parse(localStorage.getItem(CURRENT_USER_KEY));
    if (session) {
        document.getElementById('user-name').textContent = session.name.split(' ')[0]; // First name
        syncLocalUserProfileByEmail(session.email).catch(err => {
            console.warn('Could not sync user profile to database:', err.message);
        });
    }
}

function switchTab(tabName) {
    // Hide all tabs
    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => tab.classList.remove('active'));

    // Remove active class from all nav buttons
    const navButtons = document.querySelectorAll('.nav-tab');
    navButtons.forEach(btn => btn.classList.remove('active'));

    // Show selected tab
    const selectedTab = document.getElementById(tabName + '-tab');
    if (selectedTab) {
        selectedTab.classList.add('active');
    }

    // Add active class to clicked button
    event.currentTarget.classList.add('active');

    // Scroll to top
    window.scrollTo(0, 0);
}

// ===== FORM SUBMISSION HANDLERS =====
async function handleAppointmentSubmit(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const form = event.target;
    const messageDiv = document.getElementById('appt-message');
    const submitButton = form.querySelector('button[type="submit"]');

    // Clear previous messages
    clearAppointmentErrors();
    setAppointmentMessage('', '');

    const date = document.getElementById('appt-date').value.trim();
    const time = document.getElementById('appt-time').value.trim();
    const department = document.getElementById('appt-department').value.trim();
    const topic = document.getElementById('appt-topic').value.trim();
    const email = document.getElementById('appt-email').value.trim();

    let isValid = true;

    if (!email || !validateEmail(email)) {
        showError('appt-email-error', 'Please enter a valid email address');
        isValid = false;
    }

    if (!date) {
        showError('appt-date-error', 'Date is required');
        isValid = false;
    }

    if (!time) {
        showError('appt-time-error', 'Time is required');
        isValid = false;
    }

    if (!department) {
        showError('appt-department-error', 'Department is required');
        isValid = false;
    }

    if (!topic) {
        showError('appt-topic-error', 'Topic is required');
        isValid = false;
    }

    // Validate date is in future
    if (date) {
        const selectedDate = new Date(`${date}T00:00:00`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (selectedDate < today) {
            showError('appt-date-error', 'Please select a future date');
            isValid = false;
        }
    }

    if (!isValid) {
        setAppointmentMessage('error', 'Please fix the errors above.');
        return;
    }

    try {
        if (submitButton) submitButton.disabled = true;
        setAppointmentMessage('', 'Submitting appointment...');

        const response = await fetch(`${getBackendApiBaseUrl()}/api/appointment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, time, department, topic, email })
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || 'Failed to set appointment.');
        }

        saveSubmission({
            type: 'appointment',
            date,
            time,
            department,
            topic,
            email,
            submittedAt: new Date().toISOString(),
            user: JSON.parse(localStorage.getItem(CURRENT_USER_KEY))
        });

        setAppointmentMessage('success', data.message || 'Appointment booked successfully!');
        form.reset();
    } catch (err) {
        const message = err.message === 'Failed to fetch'
            ? 'Could not reach the backend. Start it with npm start and try again.'
            : err.message;
        setAppointmentMessage('error', message || 'Error submitting appointment.');
    } finally {
        if (submitButton) submitButton.disabled = false;
    }

    // Clear message after 5 seconds
    setTimeout(() => {
        messageDiv.className = 'form-message';
        messageDiv.textContent = '';
    }, 5000);
}

async function handleSupportSubmit(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const form = event.target;
    const messageDiv = document.getElementById('support-message');
    const submitButton = form.querySelector('button[type="submit"]');

    // Clear previous messages
    messageDiv.className = '';
    messageDiv.textContent = '';

    // Get form data
    const issueType = document.getElementById('support-issue-type').value;
    const priority = document.getElementById('support-priority').value;
    const description = document.getElementById('support-description').value;
    const device = document.getElementById('support-device').value;
    const email = getCurrentUserEmail();

    // Validation
    if (!issueType || !priority || !description || !device || !email) {
        messageDiv.className = 'form-message error';
        messageDiv.textContent = 'All fields are required. Please log in again if your email is missing.';
        return;
    }

    try {
        if (submitButton) submitButton.disabled = true;
        messageDiv.className = 'form-message';
        messageDiv.textContent = 'Submitting support request...';

        const response = await fetch(`${getBackendApiBaseUrl()}/api/support`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                issueType,
                priority,
                description,
                device,
                email
            })
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || 'Failed to submit support request.');
        }

        if (data.ticketId) {
            messageDiv.className = 'form-message success';
            messageDiv.innerHTML = `<i class="fas fa-check-circle"></i> Support request submitted! Your ticket ID is: <strong>${data.ticketId}</strong>`;
            form.reset();
        } else {
            throw new Error(data.error || 'Failed to submit support request.');
        }
    } catch (err) {
        const message = err.message === 'Failed to fetch'
            ? 'Could not reach the backend. Start it with npm start and try again.'
            : err.message;
        messageDiv.className = 'form-message error';
        messageDiv.textContent = message || 'Error submitting support request.';
    } finally {
        if (submitButton) submitButton.disabled = false;
    }

    // Clear message after 5 seconds
    setTimeout(() => {
        messageDiv.textContent = '';
    }, 5000);
}

async function handleEnquirySubmit(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const form = event.target;
    const messageDiv = document.getElementById('enquiry-message');
    const submitButton = form.querySelector('button[type="submit"]');

    // Clear previous messages
    messageDiv.className = '';
    messageDiv.textContent = '';

    // Get form data
    const programme = document.getElementById('enquiry-programme').value;
    const question = document.getElementById('enquiry-question').value;
    const background = document.getElementById('enquiry-background').value;
    const wantContact = document.getElementById('enquiry-contact').checked;
    const email = getCurrentUserEmail();

    // Validation
    if (!programme || !question || !email) {
        messageDiv.className = 'form-message error';
        messageDiv.textContent = 'Programme and question are required. Please log in again if your email is missing.';
        return;
    }

    try {
        if (submitButton) submitButton.disabled = true;
        messageDiv.className = 'form-message';
        messageDiv.textContent = 'Submitting enquiry...';

        const response = await fetch(`${getBackendApiBaseUrl()}/api/enquiry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                programme,
                question,
                background,
                wantContact,
                email
            })
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || 'Failed to submit enquiry.');
        }

        if (data.message) {
            messageDiv.className = 'form-message success';
            messageDiv.innerHTML = '<i class="fas fa-check-circle"></i> Enquiry submitted successfully! The ICT department will respond to your question shortly.';
            form.reset();
        } else {
            throw new Error(data.error || 'Failed to submit enquiry.');
        }
    } catch (err) {
        const message = err.message === 'Failed to fetch'
            ? 'Could not reach the backend. Start it with npm start and try again.'
            : err.message;
        messageDiv.className = 'form-message error';
        messageDiv.textContent = message || 'Error submitting enquiry.';
    } finally {
        if (submitButton) submitButton.disabled = false;
    }

    // Clear message after 5 seconds
    setTimeout(() => {
        messageDiv.textContent = '';
    }, 5000);
}

// ===== UTILITY FUNCTIONS =====
function generateUserId() {
    return 'user_' + Date.now() + Math.random().toString(36).substr(2, 9);
}

function generateSessionId() {
    return 'session_' + Date.now() + Math.random().toString(36).substr(2, 9);
}

function generateTicketId() {
    const prefix = 'ICT';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substr(2, 5).toUpperCase();
    return `${prefix}-${timestamp}${random}`;
}

function saveSubmission(formData) {
    let submissions = [];
    const stored = localStorage.getItem('mutIctSubmissions');
    if (stored) {
        submissions = JSON.parse(stored);
    }
    submissions.push(formData);
    localStorage.setItem('mutIctSubmissions', JSON.stringify(submissions));
}

function clearAppointmentErrors() {
    ['appt-email-error', 'appt-date-error', 'appt-time-error', 'appt-department-error', 'appt-topic-error'].forEach(id => {
        const errorElement = document.getElementById(id);
        if (errorElement) {
            errorElement.textContent = '';
            errorElement.style.display = 'none';
        }
    });
}

function setAppointmentMessage(type, message) {
    const messageDiv = document.getElementById('appt-message');
    if (!messageDiv) return;

    messageDiv.className = type ? `form-message ${type}` : 'form-message';
    messageDiv.textContent = message;
}

function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
}

function clearAllErrors() {
    const errorElements = document.querySelectorAll('.error-message');
    errorElements.forEach(elem => {
        elem.textContent = '';
        elem.style.display = 'none';
    });
}
