import React, { useState } from 'react';
import { Send, Bot, User } from 'lucide-react';
import type { StudentProfile } from '../types';
import { api } from '../services/api';

interface AssistantPageProps {
  profile: StudentProfile;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'gemini' | 'local-engine';
  suggestedQuestions?: string[];
}

const INITIAL_PROMPTS = [
  'Which career suits my profile?',
  'How do I become an AI engineer?',
  'What skills should I learn next?',
  'Why is my career compatibility at this level?',
  'Which project should I build?',
  'Compare Data Scientist and AI Engineer',
];

function renderSafeMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-display text-base font-bold text-white pt-1">
              {trimmed.slice(4)}
            </h4>
          );
        }

        const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ');
        const content = isBullet ? trimmed.slice(2) : trimmed;

        // Parse **bold** segments safely into React elements
        const parts = content.split(/(\*\*[^*]+\*\*)/g);
        const formatted = parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
        });

        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2 text-slate-300">
              <span className="text-indigo-400 mt-0.5">•</span>
              <span>{formatted}</span>
            </div>
          );
        }

        return (
          <p key={idx} className="text-slate-300">
            {formatted}
          </p>
        );
      })}
    </div>
  );
}

export function AssistantPage({ profile }: AssistantPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello ${profile.name || 'there'}. I am grounded directly in your current CareerIQ profile (${profile.skills.length} documented skill(s), ${profile.projects.length} project(s)), all 20 career role blueprints, and 115 curated learning resources. Ask me anything about your career options, skill gaps, or next project.`,
      suggestedQuestions: INITIAL_PROMPTS.slice(0, 4),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await api.chat({
        message: trimmed,
        history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        profile,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          source: res.source,
          suggestedQuestions: res.suggestedQuestions,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? `I encountered an issue answering that request: ${err.message}`
              : 'Unable to reach the assistant right now.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-11rem)]">
      {/* Main Chat Panel */}
      <div className="lg:col-span-8 rounded-xl border border-slate-800/80 bg-[#0C1220] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              AI Career Assistant
            </h2>
            <p className="text-xs text-slate-400">
              Contextual guidance backed by your live profile, job roles, and verified resources
            </p>
          </div>
        </div>

        <div className="flex-1 p-6 space-y-5 overflow-y-auto max-h-[560px]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3.5 ${
                msg.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-indigo-300 border border-slate-700'
                }`}
              >
                {msg.role === 'user' ? (
                  <User className="w-4 h-4" />
                ) : (
                  <Bot className="w-4 h-4" />
                )}
              </div>

              <div
                className={`max-w-[85%] rounded-xl px-4 py-3.5 ${
                  msg.role === 'user'
                    ? 'bg-indigo-600/20 border border-indigo-500/30 text-slate-100'
                    : 'bg-[#070B14] border border-slate-800/80 text-slate-200'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                ) : (
                  renderSafeMarkdown(msg.content)
                )}

                {msg.source && (
                  <div className="mt-3 pt-2 border-t border-slate-800/60 text-[11px] text-slate-500">
                    Powered by{' '}
                    {msg.source === 'gemini'
                      ? 'Gemini Career Intelligence'
                      : 'CareerIQ Contextual Rules Engine'}
                  </div>
                )}

                {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex flex-wrap gap-2">
                    {msg.suggestedQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        disabled={sending}
                        className="text-left text-xs px-2.5 py-1.5 rounded-md border border-slate-700 hover:border-indigo-500/60 text-slate-300 hover:text-white transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="text-xs text-slate-400 pl-11">
              Analyzing your profile and career datasets...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-800/80 flex items-center gap-3 bg-[#090E1B]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about career matches, skill gaps, project ideas, or role comparisons..."
            className="flex-1 px-4 py-2.5 rounded-lg bg-[#070B14] border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>

      {/* Right Context Sidebar */}
      <div className="lg:col-span-4 space-y-6">
        <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-3">
          <h3 className="font-display text-sm font-semibold text-white">
            Grounded Profile Context
          </h3>
          <div className="text-xs text-slate-400 space-y-2">
            <div>
              <span className="text-slate-500">Education:</span>{' '}
              <span className="text-slate-200">{profile.education || 'Unspecified'}</span>
            </div>
            <div>
              <span className="text-slate-500">Documented Skills:</span>{' '}
              <span className="text-slate-200">
                {profile.skills.map((s) => s.canonical).join(' · ') || 'None yet'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Stated Interests:</span>{' '}
              <span className="text-slate-200">
                {profile.interests.join(' · ') || 'Exploring'}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-3">
          <h3 className="font-display text-sm font-semibold text-white">
            Recommended Questions
          </h3>
          <div className="space-y-2">
            {INITIAL_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                disabled={sending}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-800 hover:border-indigo-500/50 bg-[#070B14] text-xs text-slate-300 hover:text-white transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
