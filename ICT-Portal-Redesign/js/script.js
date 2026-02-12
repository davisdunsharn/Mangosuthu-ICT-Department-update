

function acceptCookies() {
    alert("Thank you for accepting cookies!");
    document.getElementById("cookies-banner").style.display = "none";
}

function declineCookies() {
    alert("You declined cookies. Some features may not work properly.");

}

const toggle = document.getElementById("chat-toggle");
const chatbot = document.getElementById("chatbot");
const closeChat = document.querySelector("#chatbot #close-chat");
const chatBody = document.getElementById("chat-body");
const sendBtn = document.getElementById("send-btn");
const userInput = document.getElementById("user-input");

// Open chatbot
toggle.onclick = () => {
    chatbot.style.display = "flex";
};

// Close chatbot
closeChat.onclick = () => {
    chatbot.style.display = "none";
};

// Send message
function sendMessage() {
    const message = userInput.value.trim();
    if (!message) return;

    // User message
    const userDiv = document.createElement("div");
    userDiv.className = "user-message";
    userDiv.innerText = message;
    chatBody.appendChild(userDiv);

    userInput.value = "";
    chatBody.scrollTop = chatBody.scrollHeight;

    // Bot reply
    setTimeout(() => {
        const botDiv = document.createElement("div");
        botDiv.className = "bot-message";
        botDiv.innerHTML = getBotReply(message);
        chatBody.appendChild(botDiv);
        chatBody.scrollTop = chatBody.scrollHeight;
    }, 600);
}

// Press Enter to send message
userInput.addEventListener("keypress", function(e) {
    if (e.key === "Enter") sendMessage();
});

// Click Send button
sendBtn.addEventListener("click", sendMessage);

// Simple bot logic
function getBotReply(message) {
    message = message.toLowerCase();

    if (message.includes("course")) {
        return "📘 We offer:<br>• Diploma in IT (Extended)<br>• Advanced Diploma in ICT (Applications Development)";
    }

    if (message.includes("lab")) {
        return "💻 ICT Labs are fully equipped with modern computers and software for practical training.";
    }

    if (message.includes("qualification")) {
        return "🎓 ICT Qualifications include Diploma and Advanced Diploma in ICT Applications Development.";
    }

    if (message.includes("contact")) {
        return "📞 Contact ICT Department at MUT main campus.";
    }

    return "🤖 I'm here to help with ICT courses, labs, and qualifications!";
}






const codeLines = document.getElementById("code-lines");
const lines = [];

for (let i = 0; i < 100; i++) {
    lines.push("let x = Math.random(); console.log(x);");
}

codeLines.textContent = lines.join("\n");

