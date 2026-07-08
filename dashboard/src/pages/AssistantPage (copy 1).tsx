import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { Card } from "../components/ui";
import { useSummary, useTrends, useCategories } from "../features/dashboard/hooks";
import {
  answerQuestion, SUGGESTIONS, type AssistantContext,
} from "../features/assistant/knowledge";

interface Msg { role: "user" | "bot"; text: string }

export default function AssistantPage() {
  const summary = useSummary();
  const trends = useTrends(30);
  const categories = useCategories();

  const ctx: AssistantContext = {
    summary: summary.data?.data,
    trends: trends.data?.data.series,
    categories: categories.data?.data,
  };

  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "bot",
      text: "Bonjour 👋 Je suis l'assistant CamShield. Posez-moi une question sur la fraude, ou choisissez une suggestion.",
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  function send(text: string) {
    const q = text.trim();
    if (!q) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setTyping(true);
    // small delay simulates "thinking" and lets the UI feel responsive
    setTimeout(() => {
      const a = answerQuestion(q, ctx);
      setMessages((m) => [...m, { role: "bot", text: a }]);
      setTyping(false);
    }, 450);
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-3xl flex-col">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Assistant cybersécurité
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Conseils anti-fraude, ancrés dans vos données en direct
          </p>
        </div>
      </div>

      <Card className="flex min-h-0 flex-1 flex-col">
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div
              key={i}
              className={"flex gap-3 " + (m.role === "user" ? "flex-row-reverse" : "")}
            >
              <span
                className={
                  "grid h-8 w-8 shrink-0 place-items-center rounded-lg " +
                  (m.role === "user"
                    ? "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                    : "bg-brand text-white")
                }
              >
                {m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </span>
              <div
                className={
                  "max-w-[80%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed " +
                  (m.role === "user"
                    ? "bg-brand text-white"
                    : "bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-slate-200")
                }
              >
                {m.text}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand text-white">
                <Bot className="h-4 w-4" />
              </span>
              <div className="flex items-center gap-1 rounded-2xl bg-slate-100 px-4 py-3 dark:bg-white/5">
                {[0, 1, 2].map((d) => (
                  <span
                    key={d}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
                    style={{ animationDelay: `${d * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* suggestions */}
        {messages.length <= 2 && (
          <div className="flex flex-wrap gap-2 px-5 pb-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s.label}
                onClick={() => send(s.prompt)}
                className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition-colors hover:border-brand hover:text-brand dark:border-white/10 dark:text-slate-300"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-white/10">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send(input)}
            placeholder="Posez votre question…"
            className="flex-1 rounded-xl bg-transparent px-3 py-2 text-sm outline-none"
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim()}
            className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white transition-opacity disabled:opacity-40"
            aria-label="Envoyer"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </Card>
    </div>
  );
}
