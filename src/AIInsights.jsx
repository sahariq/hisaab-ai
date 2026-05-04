import { useState, useRef, useEffect } from 'react';
import { 
  Brain, Send, Copy, Check, User, Bot, Sparkles, Zap, TrendingUp, Shield, Calculator
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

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
      <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-gradient-to-br from-primary to-pink' : 'bg-gradient-to-br from-purple-500 to-pink-500'}`}>
        {isUser ? <User size={18} className="text-white" /> : <Bot size={18} className="text-white" />}
      </div>
      <div className={`flex-1 max-w-2xl ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`inline-block rounded-2xl px-5 py-3.5 ${isUser ? 'bg-gradient-to-r from-primary to-pink text-white rounded-tr-sm' : 'bg-white/5 border border-transparent rounded-tl-sm card-gradient-border hover-lift'}`}>
          <p className="leading-relaxed text-sm whitespace-pre-wrap">{message}</p>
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

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isTyping) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage.trim()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Simulate AI thinking with professional responses
    setTimeout(() => {
      const lowerQuery = userMessage.content.toLowerCase();
      let aiResponse = "";

      if (lowerQuery.includes("mari") || lowerQuery.includes("mari petroleum")) {
        aiResponse = "**📊 MARI Petroleum Analysis**\n\n**Current Status:** BUY\n**Target Price:** Rs 340\n**Stop Loss:** Rs 275\n\n**Fundamentals:**\n• P/E: 6.2x (Sector: 7.5x)\n• P/B: 1.8x\n• ROE: 29%\n• Dividend Yield: 5.2%\n\n**Technical View:**\n• RSI: 65 (Neutral)\n• MACD: Bullish crossover\n• Support: Rs 280\n• Resistance: Rs 320\n\n**Shariah Status:** ✅ COMPLIANT\nDebt/Equity: 0.15 (Below 0.33 threshold)\n\n**Verdict:** Strong buy on dips. 23% YoY profit growth indicates solid fundamentals.";
      } 
      else if (lowerQuery.includes("engro")) {
        aiResponse = "**🏭 ENGRO Corporation Analysis**\n\n**Current Status:** HOLD\n**Target Price:** Rs 420\n**Stop Loss:** Rs 360\n\n**Fundamentals:**\n• P/E: 7.8x\n• P/B: 2.1x\n• ROE: 27%\n• Dividend Yield: 4.5%\n\n**Technical View:**\n• RSI: 58 (Neutral)\n• Trading above 50-day EMA\n• Support: Rs 380\n• Resistance: Rs 410\n\n**Shariah Status:** ✅ COMPLIANT\nNon-compliant income: <5%\n\n**Verdict:** Accumulate gradually. Strong fertilizer sector outlook.";
      }
      else if (lowerQuery.includes("luck") || lowerQuery.includes("lucky cement")) {
        aiResponse = "**🏗️ Lucky Cement Analysis**\n\n**Current Status:** BUY\n**Target Price:** Rs 280\n**Stop Loss:** Rs 220\n\n**Fundamentals:**\n• P/E: 5.8x\n• P/B: 1.4x\n• ROE: 24%\n• Dividend Yield: 3.2%\n\n**Technical View:**\n• RSI: 52 (Neutral)\n• Forming higher lows\n• Support: Rs 240\n• Resistance: Rs 260\n\n**Shariah Status:** ✅ COMPLIANT\n\n**Verdict:** Infrastructure spending catalyst. Good entry point.";
      }
      else if (lowerQuery.includes("hbl") || lowerQuery.includes("habib bank")) {
        aiResponse = "**🏦 HBL Analysis**\n\n**Current Status:** REDUCE\n**Warning:** Interest-based income\n\n**Fundamentals:**\n• P/E: 4.5x\n• P/B: 0.9x\n• ROE: 20%\n• Dividend Yield: 6.8%\n\n**Shariah Status:** ⚠️ DOUBTFUL\n• Interest income: 78% of revenue\n• Not recommended for Shariah portfolios\n\n**Recommendation:** Consider replacing with OGDC or MARI for better compliance.\n\n**Purification needed:** Rs 890 for dividends received.";
      }
      else if (lowerQuery.includes("portfolio") || lowerQuery.includes("holdings")) {
        aiResponse = "**📈 Portfolio Insights**\n\n**Compliance Status:** 94% Shariah Compliant\n\n**Holdings Breakdown:**\n• ENGRO: 32% (Halal)\n• LUCK: 25% (Halal)\n• OGDC: 22% (Halal)\n• MARI: 10% (Halal)\n• HBL: 11% (Doubtful)\n\n**Performance:**\n• Total Return: +7.19%\n• Best Performer: MARI (+23%)\n• Worst Performer: HBL (-2%)\n\n**Recommendations:**\n1. Reduce HBL exposure\n2. Add MARI on dips\n3. Consider FFC for fertilizer diversification\n\n**Purification Due:** Rs 1,240";
      }
      else if (lowerQuery.includes("shariah") || lowerQuery.includes("compliant") || lowerQuery.includes("halal")) {
        aiResponse = "**🛡️ Shariah Compliance Overview**\n\n**Your Portfolio:**\n✅ Halal: 5 holdings (ENGRO, LUCK, OGDC, MARI, FFC)\n⚠️ Doubtful: 1 holding (HBL)\n\n**Compliance Score:** 94%\n\n**KMI-30 Status:** 5/7 holdings in index\n\n**Purification Required:** Rs 1,240 for Q2 2024\n\n**Non-Compliant Income Sources:**\n• HBL: Interest income (Rs 890)\n• Others: Minimal (<5% threshold)\n\n**Action Items:**\n1. Purify through charity\n2. Consider replacing HBL\n3. Review quarterly compliance reports\n\nWould you like a detailed purification calculation?";
      }
      else if (lowerQuery.includes("purification") || lowerQuery.includes("donate")) {
        aiResponse = "**🧮 Purification Calculator**\n\n**Non-Compliant Income Breakdown:**\n\n**HBL (Doubtful Status)**\n• Dividend received: Rs 1,240\n• Estimated interest portion: 72%\n• Impure amount: Rs 893\n\n**Total to Purify:** Rs 893\n\n**Recommended Calculation:**\nTotal position value: Rs 45,000\nNon-compliant ratio: 11%\nPurification amount: Rs 893\n\n**Suggested Charities:**\n1. Edhi Foundation\n2. Saylani Welfare\n3. Local masjid fund\n4. Islamic Relief\n\n**Next Steps:**\n1. Pay Rs 893 to charity\n2. Keep receipt for records\n3. Track for next quarter\n\n✅ Purification complete after donation.";
      }
      else if (lowerQuery.includes("market") || lowerQuery.includes("sentiment") || lowerQuery.includes("outlook")) {
        aiResponse = "**📊 Market Sentiment & Outlook**\n\n**Current Distribution:**\n🟢 Bullish: 55% (Energy, Fertilizer)\n🟡 Neutral: 25% (Cement)\n🔴 Bearish: 20% (Banking)\n\n**Key Drivers:**\n✅ IMF program progress\n✅ Energy circular debt resolution\n✅ Stable currency\n❌ Interest rate uncertainty\n❌ Political noise\n\n**Sector Outlook:**\n• Energy: POSITIVE\n• Fertilizer: POSITIVE\n• Cement: NEUTRAL\n• Banking: NEGATIVE\n\n**KSE-100 Target:** 85,000 (6 months)\n\n**Strategy:** Overweight energy, underweight banking.";
      }
      else if (lowerQuery.includes("sector") || lowerQuery.includes("sectors")) {
        aiResponse = "**🏢 Sector Performance Ranking**\n\n**Top Performers (30 days):**\n\n1️⃣ **Energy** +8.5%\n   • OGDC: +12%\n   • MARI: +23%\n   • PPL: +5%\n\n2️⃣ **Fertilizer** +6.2%\n   • ENGRO: +8%\n   • FFC: +4%\n\n3️⃣ **Cement** +3.1%\n   • LUCK: +2%\n   • DGKC: +4%\n\n4️⃣ **Banking** -2.4%\n   • HBL: -3%\n   • MCB: -2%\n\n**Recommendation:** Shift from banking to energy sector for better returns.";
      }
      else {
        aiResponse = "I'm your investment analyst. I can help with:\n\n🔍 **Stock Analysis**\nType: \"Analyze MARI\" or \"Compare LUCK and OGDC\"\n\n🛡️ **Shariah Compliance**\nAsk: \"Check portfolio compliance\" or \"Is ENGRO halal?\"\n\n📊 **Portfolio Review**\nAsk: \"Analyze my portfolio\" or \"Performance summary\"\n\n📈 **Market Insights**\nAsk: \"Market outlook\" or \"Best sectors\"\n\n🧮 **Purification**\nAsk: \"Calculate purification\" or \"How to purify dividends?\"\n\nWhat specific information would you like?";
      }

      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: aiResponse
      }]);
      setIsTyping(false);
    }, 1000);
  };

  const quickActions = [
    { icon: TrendingUp, label: "Analyze Portfolio", query: "Analyze my portfolio" },
    { icon: Shield, label: "Shariah Check", query: "Check portfolio compliance" },
    { icon: Zap, label: "Market Outlook", query: "Market outlook" },
    { icon: Calculator, label: "Purification", query: "Calculate purification" },
  ];

  const handleQuickAction = (query) => {
    setInputMessage(query);
    setTimeout(() => {
      const userMessage = {
        id: Date.now(),
        type: 'user',
        content: query
      };
      setMessages(prev => [...prev, userMessage]);
      setInputMessage('');
      setIsTyping(true);

      setTimeout(() => {
        const lowerQuery = query.toLowerCase();
        let aiResponse = "";

        if (lowerQuery.includes("portfolio")) {
          aiResponse = "**📈 Portfolio Insights**\n\n**Compliance Status:** 94% Shariah Compliant\n\n**Holdings Breakdown:**\n• ENGRO: 32% (Halal)\n• LUCK: 25% (Halal)\n• OGDC: 22% (Halal)\n• MARI: 10% (Halal)\n• HBL: 11% (Doubtful)\n\n**Performance:**\n• Total Return: +7.19%\n• Best Performer: MARI (+23%)\n• Worst Performer: HBL (-2%)\n\n**Recommendations:**\n1. Reduce HBL exposure\n2. Add MARI on dips\n3. Consider FFC for fertilizer diversification\n\n**Purification Due:** Rs 1,240";
        } else if (lowerQuery.includes("shariah")) {
          aiResponse = "**🛡️ Shariah Compliance Overview**\n\n**Your Portfolio:**\n✅ Halal: 5 holdings (ENGRO, LUCK, OGDC, MARI, FFC)\n⚠️ Doubtful: 1 holding (HBL)\n\n**Compliance Score:** 94%\n\n**KMI-30 Status:** 5/7 holdings in index\n\n**Purification Required:** Rs 1,240 for Q2 2024\n\n**Non-Compliant Income Sources:**\n• HBL: Interest income (Rs 890)\n• Others: Minimal (<5% threshold)\n\n**Action Items:**\n1. Purify through charity\n2. Consider replacing HBL\n3. Review quarterly compliance reports";
        } else if (lowerQuery.includes("market")) {
          aiResponse = "**📊 Market Sentiment & Outlook**\n\n**Current Distribution:**\n🟢 Bullish: 55% (Energy, Fertilizer)\n🟡 Neutral: 25% (Cement)\n🔴 Bearish: 20% (Banking)\n\n**Key Drivers:**\n✅ IMF program progress\n✅ Energy circular debt resolution\n✅ Stable currency\n❌ Interest rate uncertainty\n❌ Political noise\n\n**Sector Outlook:**\n• Energy: POSITIVE\n• Fertilizer: POSITIVE\n• Cement: NEUTRAL\n• Banking: NEGATIVE\n\n**KSE-100 Target:** 85,000 (6 months)";
        } else if (lowerQuery.includes("purification")) {
          aiResponse = "**🧮 Purification Calculator**\n\n**Non-Compliant Income Breakdown:**\n\n**HBL (Doubtful Status)**\n• Dividend received: Rs 1,240\n• Estimated interest portion: 72%\n• Impure amount: Rs 893\n\n**Total to Purify:** Rs 893\n\n**Recommended Calculation:**\nTotal position value: Rs 45,000\nNon-compliant ratio: 11%\nPurification amount: Rs 893\n\n**Suggested Charities:**\n1. Edhi Foundation\n2. Saylani Welfare\n3. Local masjid fund\n4. Islamic Relief";
        }

        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          type: 'ai',
          content: aiResponse
        }]);
        setIsTyping(false);
      }, 1000);
    }, 100);
  };

  const isEmptyChat = messages.length === 1;

  return (
    <div className="h-full overflow-auto bg-gradient-to-b from-background to-card/20">
      <div className="max-w-4xl mx-auto p-6 lg:p-8 h-full flex flex-col">
        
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
                Ready to assist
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
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0">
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
