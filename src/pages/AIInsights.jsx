import { useState, useRef, useEffect } from 'react';
import { ArrowUp, ChartCandlestick, Check, Copy, HandCoins, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { chat } from '@/api/ai';

const GREETING =
  "Assalamualaikum. I'm HisaabAI's analyst. Ask me about your holdings, whether a PSX stock passes KMI screening, today's market, or how much dividend income you need to purify. I answer from your portfolio data.";

// Render **bold** spans from the analyst's markdown-style replies.
function RichText({ text }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>
  );
}

function AnalystMark() {
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-crimson text-white">
      <Sparkles size={15} aria-hidden="true" />
    </span>
  );
}

function ChatMessage({ message, isUser }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <p className="max-w-[80%] rounded-3xl rounded-br-lg bg-frame px-5 py-3 text-sm leading-relaxed text-white whitespace-pre-wrap">{message}</p>
      </div>
    );
  }

  return (
    <div className="group flex gap-3">
      <AnalystMark />
      <div className="min-w-0 max-w-[85%]">
        <p className="rounded-3xl rounded-tl-lg bg-muted px-5 py-3.5 text-sm leading-relaxed whitespace-pre-wrap"><RichText text={message} /></p>
        <button
          onClick={handleCopy}
          className="mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

export default function AIInsights() {
  const [messages, setMessages] = useState([
    { id: 1, type: 'ai', content: GREETING }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [source, setSource] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const sendMessage = async (text) => {
    const content = text.trim();
    if (!content || isTyping) return;

    setMessages((prev) => [...prev, { id: Date.now(), type: 'user', content }]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const { data } = await chat({ message: content, conversationId });
      setConversationId(data.conversationId);
      setSource(data.source);
      setMessages((prev) => [...prev, { id: Date.now() + 1, type: 'ai', content: data.message }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, type: 'ai', content: `Sorry, I couldn't answer that: ${err.message}` },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSendMessage = () => sendMessage(inputMessage);

  const quickActions = [
    { icon: TrendingUp, label: 'Review my portfolio', query: 'Analyze my portfolio' },
    { icon: ShieldCheck, label: 'Which holdings fail screening?', query: 'Check portfolio compliance' },
    { icon: ChartCandlestick, label: 'How is the market today?', query: 'Market outlook' },
    { icon: HandCoins, label: 'How much do I purify?', query: 'Calculate purification' },
  ];

  const handleQuickAction = (query) => sendMessage(query);

  const isEmptyChat = messages.length === 1;

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col px-4 pt-6 sm:px-6">
      <div className="flex items-center gap-3">
        <AnalystMark />
        <div>
          <h2 className="font-display text-lg font-medium leading-tight">HisaabAI analyst</h2>
          <p className="text-xs text-muted-foreground">
            {source === 'simulated'
              ? 'Demo mode: rule-based answers from your portfolio data. Add an LLM API key for AI replies.'
              : 'Answers use your portfolio and the KMI screening data'}
          </p>
        </div>
      </div>

      <div className="mt-6 flex-1 space-y-5 overflow-y-auto pb-4" aria-live="polite">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg.content} isUser={msg.type === 'user'} />
        ))}
        {isTyping && (
          <div className="flex gap-3" aria-label="Analyst is typing">
            <AnalystMark />
            <div className="flex gap-1.5 rounded-3xl rounded-tl-lg bg-muted px-5 py-4">
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:300ms]" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {isEmptyChat && (
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          {quickActions.map((action) => (
            <button
              key={action.label}
              onClick={() => handleQuickAction(action.query)}
              className="flex items-center gap-2.5 rounded-2xl border border-border px-4 py-3 text-left text-sm hover:bg-muted"
            >
              <action.icon size={16} className="shrink-0 text-crimson" aria-hidden="true" />
              {action.label}
            </button>
          ))}
        </div>
      )}

      <div className="pb-4">
        <div className="flex items-end gap-2 rounded-[28px] border border-border bg-background p-2 focus-within:ring-2 focus-within:ring-ring/30">
          <textarea
            ref={inputRef}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Ask about a stock, your portfolio or purification"
            aria-label="Message the analyst"
            maxLength={1000}
            rows={1}
            className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isTyping}
            aria-label="Send message"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-frame text-white transition-opacity disabled:opacity-30"
          >
            <ArrowUp size={18} />
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          The analyst can be wrong. Check important decisions with a qualified advisor.
        </p>
      </div>
    </div>
  );
}
