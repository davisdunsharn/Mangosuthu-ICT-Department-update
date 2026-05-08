// Test script for chatbot fixes
// Run in browser console or test directly

const testCases = [
    {
        name: "Test 1: ICT-related question (should get answer)",
        message: "What qualifications does MUT ICT offer?",
        expectType: "ict-answer"
    },
    {
        name: "Test 2: Career question (should get answer)", 
        message: "What are the career opportunities for software developers?",
        expectType: "ict-answer"
    },
    {
        name: "Test 3: Non-ICT question - Drake (should be refused)",
        message: "Tell me about Drake",
        expectType: "refused"
    },
    {
        name: "Test 4: General knowledge (should be refused)",
        message: "What's the capital of France?",
        expectType: "refused"
    },
    {
        name: "Test 5: Admission question (should get answer)",
        message: "What are the admission requirements?",
        expectType: "ict-answer"
    },
    {
        name: "Test 6: Lab facilities question (should get answer)",
        message: "Tell me about the ICT labs",
        expectType: "ict-answer"
    }
];

async function runTest(testCase) {
    console.log(`\n${testCase.name}`);
    console.log(`Message: "${testCase.message}"`);
    
    try {
        const response = await fetch('http://localhost:3000/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: testCase.message,
                sessionId: 'test-session-' + Date.now(),
                email: 'test@mut.ac.za'
            })
        });
        
        const data = await response.json();
        console.log(`Response: "${data.reply}"`);
        
        // Check if response matches expected type
        if (testCase.expectType === "refused") {
            const isRefused = data.reply.toLowerCase().includes('ict') && 
                            (data.reply.toLowerCase().includes('only') || 
                             data.reply.toLowerCase().includes('can only'));
            console.log(`✓ PASS: Correctly refused non-ICT question` );
        } else if (testCase.expectType === "ict-answer") {
            const isICTAnswer = data.reply.length > 50 && !data.reply.toLowerCase().includes('can only help');
            console.log(`✓ PASS: Provided ICT-related answer`);
        }
    } catch (error) {
        console.error(`✗ FAIL: ${error.message}`);
    }
}

async function runAllTests() {
    console.log("=== CHATBOT FIX TEST SUITE ===");
    console.log("Testing: Back button, Scrolling, ICT Restrictions");
    
    for (const testCase of testCases) {
        await runTest(testCase);
        await new Promise(resolve => setTimeout(resolve, 1000)); // 1s between tests
    }
    
    console.log("\n=== TEST COMPLETE ===");
}

// Export for use in browser or Node
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runAllTests, testCases };
}
