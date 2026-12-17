import { useState, useRef, useEffect } from 'react';
import { 
  Brain, Send, Copy, Check, User, Bot, Zap, TrendingUp, Shield, Calculator
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { chat } from '@/api/ai';

// Render **bold** spans from the analyst's markdown-style replies.
function RichText({ text }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>
  );
}

// Chat Message Component
function ChatMessage({ message, isUser, onCopy }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onCopy?.();
  };

  return (
    <div className={`flex gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-gradient-to-br from-primary to-pink' : 'bg-gradient-to-br from-crimson to-pink'}`}>
        {isUser ? <User size={18} className="text-white" /> : <Bot size={18} className="text-white" />}
      </div>
      <div className={`flex-1 max-w-2xl flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`inline-block rounded-2xl px-5 py-3.5 ${isUser ? 'bg-gradient-to-r from-primary to-pink text-white rounded-tr-sm' : 'bg-white/5 border border-transparent rounded-tl-sm card-gradient-border hover-lift'}`}>
          <p className="leading-relaxed text-sm whitespace-pre-wrap"><RichText text={message} /></p>
        </div>
        <div className="flex gap-2 mt-2 opacity-0 hover:opacity-100 transition-opacity">
          <button onClick={handleCopy} className="text-muted-foreground hover:text-primary transition-colors">
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}

// Quick Action Button
function QuickAction({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-transparent hover:bg-white/10 transition-all group text-sm card-gradient-border hover-lift"
    >
      <Icon size={16} className="text-primary group-hover:text-pink transition-colors flex-shrink-0" />
      <span className="text-xs font-medium whitespace-nowrap">{label}</span>
    </button>
  );
}

export default function AIInsights() {
  const [messages, setMessages] = useState([
    { id: 1, type: 'ai', content: "Assalamualaikum! 👋 I'm HisaabAI's investment analyst. I can help you with:\n\n📊 Stock Analysis & Recommendations\n🛡️ Shariah Compliance Checks\n💰 Portfolio Performance Insights\n📈 Market Trends & Sector Outlook\n🧮 Purification Calculations\n\nWhat would you like to know?" }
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
    { icon: TrendingUp, label: "Analyze Portfolio", query: "Analyze my portfolio" },
    { icon: Shield, label: "Shariah Check", query: "Check portfolio compliance" },
    { icon: Zap, label: "Market Outlook", query: "Market outlook" },
    { icon: Calculator, label: "Purification", query: "Calculate purification" },
  ];

  const handleQuickAction = (query) => sendMessage(query);

  const isEmptyChat = messages.length === 1;

  return (
    <div className="h-full overflow-auto bg-gradient-to-b from-background to-card/20">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 h-full flex flex-col">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-pink flex items-center justify-center">
              <Brain size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">HisaabAI Analyst</h1>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                {source === 'simulated'
                  ? 'Demo mode: rule-based answers from your real portfolio data (add an LLM API key for AI replies)'
                  : 'Ready to assist'}
              </p>
            </div>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto mb-6 space-y-6 pr-2">
          {messages.map((msg) => (
            <ChatMessage 
              key={msg.id} 
              message={msg.content} 
              isUser={msg.type === 'user'}
            />
          ))}
          {isTyping && (
            <div className="flex gap-4">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-crimson to-pink flex items-center justify-center flex-shrink-0">
                <Bot size={18} className="text-white" />
              </div>
              <div className="bg-white/5 border border-transparent rounded-2xl px-5 py-3.5 rounded-tl-sm card-gradient-border hover-lift">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 bg-white/50 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-white/50 rounded-full animate-bounce delay-150"></div>
                  <div className="w-2 h-2 bg-white/50 rounded-full animate-bounce delay-300"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Actions - Show only on empty chat */}
        {isEmptyChat && (
          <div className="mb-6">
            <p className="text-xs text-muted-foreground mb-2 font-medium">Quick Actions</p>
            <div className="flex flex-wrap gap-2">
              {quickActions.map((action, idx) => (
                <QuickAction
                  key={idx}
                  icon={action.icon}
                  label={action.label}
                  onClick={() => handleQuickAction(action.query)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="space-y-3">
          <div className="flex gap-3">
            <Textarea
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask about stocks, portfolio, Shariah compliance..."
              maxLength={1000}
              className="resize-none min-h-[56px] max-h-32 bg-white/5 border border-white/10 focus:border-primary rounded-xl text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || isTyping}
              className="h-[56px] px-8 bg-gradient-to-r from-primary to-pink hover:opacity-90 rounded-xl shadow-lg shadow-primary/20 flex-shrink-0"
            >
              <Send size={18} />
            </Button>
          </div>
          <p className="text-center text-[10px] text-muted-foreground">
            AI may provide inaccurate information • Always verify important decisions
          </p>
        </div>
      </div>
    </div>
  );
}
