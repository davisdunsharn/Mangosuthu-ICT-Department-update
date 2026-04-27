# ICT Chatbot Testing Guide

## Quick Test Instructions

Open your browser **Developer Console** (F12 or Right-Click → Inspect → Console) and run these commands:

### 1. **Initial System Check**
```javascript
mutChatbot.getSessionStats()
```
Expected output shows current session count and messages.

### 2. **Test New Session Flow**
```javascript
mutChatbot.testNewSession()
```
This should:
- Show "New Session Created: YES ✓"
- Show "Old Session Saved: YES ✓"

### 3. **Full Functional Test**
```javascript
mutChatbot.testSessionFlow()
```
This runs a complete 3-step test and shows if everything works.

### 4. **View Current Session**
```javascript
mutChatbot.getCurrentSession()
```
Shows current active session with all details.

### 5. **View Past Conversations**
```javascript
mutChatbot.viewPastConversations()
```
Lists all saved conversations with message counts.

---

## Manual Testing Checklist

### ✅ Test 1: Start New Chat
1. Click "Chat with ICT" button
2. You should see the **Welcome Menu**
3. Click "✨ Start New Chat"
4. You should see a **fresh chat screen** with welcome message
5. Type a message and send it
6. Message should appear in chat

### ✅ Test 2: Continue Chat
1. While in chat, send another message
2. Click the **Back Arrow**
3. You should see the **Menu** again
4. Click "▶️ Continue Chat"
5. The chat should show both messages (the conversation resumes)

### ✅ Test 3: Past Conversations
1. Click Back to return to Menu
2. Click "📋 Past Conversations"
3. You should see a list of previous conversations
4. Click on one to view its messages
5. Click Back arrow to return to menu

### ✅ Test 4: New Session After Timeout
1. Start a chat and send messages
2. Wait 30+ minutes (or manually clear session)
3. Click "▶️ Continue Chat"
4. Should start a **NEW chat** automatically
5. The old one should appear in "Past Conversations"

### ✅ Test 5: Multiple Sessions
1. Start new chat → Send message A
2. Go back to Menu → Start new chat → Send message B
3. Go to Past Conversations
4. Should see both conversations separately
5. Each conversation should have its own messages

---

## Expected Behavior

### Menu Screen
- Shows 3 options: New Chat, Continue, Past Conversations
- Back button should NOT appear (only on other screens)

### Chat Screen
- Shows conversation history
- Input field ready for typing
- Send button works
- Back button returns to menu

### Conversations List
- Shows current session with status (Active/Expired)
- Shows past sessions numbered with dates
- Each clickable to open
- Back button returns to menu

---

## Troubleshooting

### Issue: Chat shows old message when clicking "Start New Chat"
**Solution:** Clear all data and test again:
```javascript
mutChatbot.clearAllSessions()
```

### Issue: "Continue Chat" doesn't show previous messages
**Solution:** Check current session status:
```javascript
mutChatbot.getCurrentSession()
```

### Issue: Messages aren't saving
**Solution:** Verify session is active:
```javascript
mutChatbot.getSessionStats()
```

---

## Console Commands Summary

| Command | Purpose |
|---------|---------|
| `mutChatbot.testNewSession()` | Test new session creation |
| `mutChatbot.testSessionFlow()` | Full functional test |
| `mutChatbot.getCurrentSession()` | View active session |
| `mutChatbot.viewPastConversations()` | View all past chats |
| `mutChatbot.getSessionStats()` | View statistics |
| `mutChatbot.clearAllSessions()` | Reset everything (careful!) |

---

## Success Indicators ✅

- ✓ New chat creates fresh session each time
- ✓ Continue chat resumes conversation without showing old messages
- ✓ Past conversations appear in list correctly
- ✓ Each conversation maintains its own messages
- ✓ 30-minute timeout works (shows as "Expired" in list)
- ✓ Back button properly navigates between screens
- ✓ Menu appears on first open
- ✓ Messages persist when navigating away and back
