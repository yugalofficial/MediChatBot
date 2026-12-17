import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, Send, User } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, errorMessage]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const prompt = input.trim();
    if (!prompt || isLoading) return;

    setInput('');
    setErrorMessage(null);
    setMessages((prev) => [...prev, { role: 'user', content: prompt }]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const data = (await response.json()) as {
        formattedResponse?: string;
        error?: string;
      };

      if (!response.ok || !data.formattedResponse) {
        throw new Error(data.error || `Request failed with status ${response.status}`);
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.formattedResponse as string },
      ]);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(`Error: ${message}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <main className="chat-container">
        <h1 className="app-title">Ask Chatbot!</h1>

        <div className="messages-list">
          {messages.map((message, index) => (
            <div key={index} className={`chat-message ${message.role}`}>
              <div className={`avatar ${message.role}`} aria-hidden="true">
                {message.role === 'user' ? <User size={18} /> : <Bot size={18} />}
              </div>
              <div className="message-body">
                <ReactMarkdown>{message.content}</ReactMarkdown>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="chat-message assistant">
              <div className="avatar assistant" aria-hidden="true">
                <Bot size={18} />
              </div>
              <div className="message-body loading-dots">Searching medical sources...</div>
            </div>
          )}

          {errorMessage && (
            <div className="error-banner" role="alert">
              {errorMessage}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </main>

      <div className="chat-input-dock">
        <form className="chat-input-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="chat-input"
            placeholder="Pass your prompt here"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            aria-label="Pass your prompt here"
          />
          <button
            type="submit"
            className="send-button"
            disabled={isLoading || !input.trim()}
            aria-label="Send prompt"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
