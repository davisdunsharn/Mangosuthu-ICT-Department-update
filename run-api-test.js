const tests = [
  { msg: 'What qualifications does MUT ICT offer?', shouldAnswer: true },
  { msg: 'Tell me about Drake', shouldAnswer: false },
  { msg: 'What is the capital of France?', shouldAnswer: false },
  { msg: 'What are career opportunities in ICT?', shouldAnswer: true }
];

(async () => {
  console.log('Testing chatbot API restrictions...\n');
  for (const test of tests) {
    try {
      const res = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: test.msg, sessionId: 'test', email: 'test@mut.ac.za' })
      });
      const data = await res.json();
      const isRefused = data.reply.toLowerCase().includes('can only');
      const willAnswer = !isRefused;
      const status = willAnswer === test.shouldAnswer ? '✓ PASS' : '✗ FAIL';
      console.log(status + ": '" + test.msg + "'");
      console.log('  Response: ' + data.reply.substring(0, 100) + '...\n');
    } catch (e) {
      console.log('✗ ERROR: ' + test.msg + ' - ' + e.message);
    }
  }
})();
