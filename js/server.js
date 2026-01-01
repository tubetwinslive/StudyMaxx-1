<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>StudyMaxx AI Chat</title>
  <link rel="stylesheet" href="chat.css">

  <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
</head>
<body data-theme="dark">

<div id="ai-chat-root"></div>

<script type="text/babel">
  const { useState, useEffect, useRef } = React;

  function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', newTheme);
  }

  // --- Components ---

  const ThemeToggle = () => (
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          </button>
  );

  const Sidebar = ({ isOpen, historyItems }) => (
          <aside className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
            <div className="sidebar-header">
              <a href="index.html" className="sidebar-logo">StudyMaxx</a>
            </div>

            <button className="new-chat-btn">
              <span>+</span> New Chat
            </button>

            <div className="history-list">
              <div className="history-label">Recent</div>
              {historyItems.map((item, index) => (
                      <div key={index} className="history-item">
                        {item}
                      </div>
              ))}

              <div className="history-label">Previous 7 Days</div>
              <div className="history-item">Calculus II Exam Prep</div>
              <div className="history-item">Physics Lab Report</div>
            </div>
          </aside>
  );

  function MinimalChatApp({ userName }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isVoiceMode, setIsVoiceMode] = useState(false);

    // Sidebar State
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    // Mock History Data
    const [chatHistory, setChatHistory] = useState([
      "Database Schema Help",
      "React Component Logic",
      "Study Plan for Finals"
    ]);

    const handleSendMessage = async (text) => {
      if (!text.trim() || isLoading) return;

      const newMessage = { sender: 'user', text };
      setMessages((prev) => [...prev, newMessage]);
      setInput('');
      setIsLoading(true);

      // Add to history if it's the first message (simulated)
      if (messages.length === 0) {
        setChatHistory(prev => [text.substring(0, 20) + "...", ...prev]);
      }

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text }),
        });

        if (!response.ok) throw new Error('Backend server error.');
        const data = await response.json();
        setMessages((prev) => [...prev, { sender: 'ai', text: data.response || "Error." }]);
      } catch (error) {
        setMessages((prev) => [...prev, { sender: 'ai', text: "Connection error. Check server." }]);
      } finally {
        setIsLoading(false);
      }
    };

    return (
            <div className="app-shell">

              {/* Left Sidebar */}
              <Sidebar isOpen={isSidebarOpen} historyItems={chatHistory} />

              {/* Main Content Area */}
              <main className="chat-page-wrapper">

                {/* Top Left: Sidebar Toggle */}
                <button
                        className="sidebar-toggle-btn"
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        aria-label="Toggle Sidebar"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                </button>

                {/* Top Right: Theme Toggle */}
                <ThemeToggle />

                <h1 className="chat-greeting">Hello, {userName}</h1>

                <div className="main-chat-container">
                  <form className="minimal-input-wrapper" onSubmit={(e) => { e.preventDefault(); handleSendMessage(input); }}>
                    <div className="minimal-input-area">
                      <button type="button" className="input-action-btn plus-btn">+</button>
                      <input
                              type="text"
                              value={input}
                              onChange={(e) => setInput(e.target.value)}
                              placeholder={isVoiceMode ? "Speaking..." : "Ask StudyMaxx..."}
                              disabled={isLoading || isVoiceMode}
                      />
                      <button type="submit" className="input-action-btn" disabled={isLoading || !input.trim()}>
                        {isLoading ? '...' : '↑'}
                      </button>
                      <button
                              type="button"
                              className={`input-action-btn mic-btn ${isVoiceMode ? 'active' : ''}`}
                              onClick={() => setIsVoiceMode(!isVoiceMode)}
                      >
                        {isVoiceMode ? '🛑' : '🎤'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Messages Display (Optional: Only show if there are messages) */}
                {messages.length > 0 && (
                        <div style={{ marginTop: '20px', maxWidth: '700px', width: '100%', overflowY: 'auto', maxHeight: '400px', padding: '10px' }}>
                          {messages.map((m, i) => (
                                  <div key={i} style={{ marginBottom: '10px', textAlign: m.sender === 'user' ? 'right' : 'left', color: m.sender === 'user' ? 'var(--primary-purple)' : 'var(--text-primary)' }}>
                                    <strong>{m.sender === 'user' ? 'You' : 'AI'}:</strong> {m.text}
                                  </div>
                          ))}
                        </div>
                )}

              </main>
            </div>
    );
  }

  ReactDOM.createRoot(document.getElementById("ai-chat-root")).render(<MinimalChatApp userName="Friend" />);
</script>

</body>
</html>
