import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Bot,
  User,
  AlertTriangle,
  CheckCircle2,
  ArrowLeftRight,
  MessageSquareMore,
} from "lucide-react";

const examples = ["how do i turn on 2fa", "my coupon isn't applying", "how do i cook biryani"];

const starterMessages = [
  {
    id: 1,
    role: "assistant",
    text: "Hi! Ask a support question in your own words.",
    meta: null,
  },
];

const handOverMessage = "No FAQ is close enough to this question, so it would go to a person.";
const loadErrorMessage = "The search could not be loaded. Check your connection and try again.";

function Card({ children, className = "" }) {
  return <div className={`bg-white border border-slate-200 rounded-3xl shadow-sm ${className}`}>{children}</div>;
}

function CardHeader({ children }) {
  return <div className="p-5 pb-3">{children}</div>;
}

function CardContent({ children, className = "" }) {
  return <div className={`p-5 pt-0 ${className}`}>{children}</div>;
}

function Badge({ children, variant = "default" }) {
  const styles =
    variant === "destructive"
      ? "bg-red-100 text-red-700 border-red-200"
      : variant === "secondary"
        ? "bg-slate-100 text-slate-700 border-slate-200"
        : "bg-slate-900 text-white border-slate-900";

  return <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${styles}`}>{children}</span>;
}

function StatCard({ title, value, icon: Icon, hint }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">{title}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
            <p className="mt-2 text-xs text-slate-500">{hint}</p>
          </div>
          <div className="rounded-2xl bg-slate-100 p-3">
            <Icon className="h-5 w-5 text-slate-700" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
          isUser ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-900"
        }`}
      >
        <div className="mb-2 flex items-center gap-2 text-xs opacity-80">
          {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
          <span>{isUser ? "Customer" : "FAQ search"}</span>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-6">{message.text}</p>

        {message.meta && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant="secondary">{message.meta.id}</Badge>
            <Badge variant="secondary">Match {message.meta.score.toFixed(2)}</Badge>
            <Badge variant={message.meta.answered ? "default" : "destructive"}>
              {message.meta.answered ? "Answered" : "Sent to a person"}
            </Badge>
          </div>
        )}
        {message.meta && message.meta.keywordId !== message.meta.id && (
          <p className="mt-2 text-xs text-slate-500">Keyword search would have picked: {message.meta.keywordQuestion}</p>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState(starterMessages);
  const [input, setInput] = useState("");
  const [logs, setLogs] = useState([]);
  const [selectedTab, setSelectedTab] = useState("support");
  const [isSending, setIsSending] = useState(false);

  const chatRef = useRef(null);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight });
  }, [messages]);

  const stats = useMemo(() => {
    const total = logs.length;
    const answered = logs.filter((log) => log.answered).length;
    const changed = logs.filter((log) => log.keywordId !== log.id).length;
    return { total, answered, handedOver: total - answered, changed };
  }, [logs]);

  const addMessage = (role, text, meta = null) => {
    setMessages((prev) => [...prev, { id: prev.length + 1, role, text, meta }]);
  };

  const sendMessage = async () => {
    const question = input.trim();
    if (!question || isSending) return;

    addMessage("user", question);
    setInput("");
    setIsSending(true);

    try {
      const { findAnswer } = await import("./findAnswer.js");
      const { best, keywordPick, answered } = await findAnswer(question);
      const result = {
        question,
        id: best.id,
        score: best.score,
        category: best.category,
        answered,
        keywordId: keywordPick.id,
        keywordQuestion: keywordPick.question,
      };

      addMessage("assistant", answered ? best.answer : handOverMessage, result);
      setLogs((prev) => [result, ...prev]);
    } catch (error) {
      console.warn("Search failed:", error);
      addMessage("assistant", loadErrorMessage);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-900 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <p className="text-sm font-medium text-slate-500">AI Workflow Project</p>
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Agentic Customer Support System</h1>
            <p className="mt-2 max-w-3xl text-slate-600">
              Ask a question in your own words. The page finds the closest of 210 FAQs by meaning, or says that the question would go to a person.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge>Runs in your browser</Badge>
            <Badge variant="secondary">No backend</Badge>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Questions" value={stats.total} icon={MessageSquareMore} hint="Asked since this page was opened" />
          <StatCard title="Answered" value={stats.answered} icon={CheckCircle2} hint="A close FAQ was found" />
          <StatCard title="Sent to a person" value={stats.handedOver} icon={AlertTriangle} hint="No FAQ was close enough" />
          <StatCard title="Different pick" value={stats.changed} icon={ArrowLeftRight} hint="Keyword search picked another FAQ" />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedTab("support")}
            className={`rounded-2xl px-4 py-2 text-sm font-medium ${selectedTab === "support" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"}`}
          >
            Support Console
          </button>
          <button
            onClick={() => setSelectedTab("analytics")}
            className={`rounded-2xl px-4 py-2 text-sm font-medium ${selectedTab === "analytics" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"}`}
          >
            Analytics
          </button>
          <button
            onClick={() => setSelectedTab("architecture")}
            className={`rounded-2xl px-4 py-2 text-sm font-medium ${selectedTab === "architecture" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"}`}
          >
            Architecture
          </button>
        </div>

        {selectedTab === "support" && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <h2 className="text-xl font-semibold">Customer Support Chat</h2>
                <p className="text-sm text-slate-500">
                  The first question downloads about 30 MB, so it takes longer than the rest.
                </p>
              </CardHeader>

              <CardContent className="space-y-4">
                <div ref={chatRef} className="h-[420px] space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-100 p-4">
                  {messages.map((message) => (
                    <MessageBubble key={message.id} message={message} />
                  ))}
                </div>

                <div className="space-y-3">
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Type a support question"
                    className="min-h-[110px] w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-slate-300"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button onClick={sendMessage} className="inline-flex items-center rounded-2xl bg-slate-900 px-5 py-2.5 text-white hover:bg-slate-800">
                      <Send className="mr-2 h-4 w-4" />
                      {isSending ? "Searching..." : "Ask"}
                    </button>
                    {examples.map((example) => (
                      <button key={example} onClick={() => setInput(example)} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 hover:bg-slate-50">
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <h2 className="text-xl font-semibold">What runs here</h2>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-700">
                  <div className="rounded-2xl border p-3">This page runs only the search step of the workflow, inside your browser.</div>
                  <div className="rounded-2xl border p-3">The replies are the FAQ answers. No language model writes them.</div>
                  <div className="rounded-2xl border p-3">Nobody receives the questions marked "Sent to a person". The label shows what the search would do.</div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {selectedTab === "analytics" && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <h2 className="text-xl font-semibold">Questions Asked</h2>
                <p className="text-sm text-slate-500">Questions since this page was opened.</p>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-slate-500">
                        <th className="py-3 pr-4">Question</th>
                        <th className="py-3 pr-4">Closest FAQ</th>
                        <th className="py-3 pr-4">Match</th>
                        <th className="py-3 pr-4">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log, index) => (
                        <tr key={logs.length - index} className="border-b last:border-0">
                          <td className="py-3 pr-4 font-medium">{log.question}</td>
                          <td className="py-3 pr-4">{log.id}</td>
                          <td className="py-3 pr-4">{log.score.toFixed(2)}</td>
                          <td className="py-3 pr-4">
                            <Badge variant={log.answered ? "default" : "destructive"}>{log.answered ? "Answered" : "Sent to a person"}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <h2 className="text-xl font-semibold">Category Split</h2>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {["billing", "account", "technical", "general"].map((category) => {
                    const count = logs.filter((log) => log.category === category).length;
                    const width = `${Math.max(8, (count / Math.max(logs.length, 1)) * 100)}%`;

                    return (
                      <div key={category} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="capitalize">{category}</span>
                          <span>{count}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-slate-900" style={{ width }} />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {selectedTab === "architecture" && (
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Workflow Architecture</h2>
              <p className="text-sm text-slate-500">The full workflow makes two model calls and applies a set of rules. This page runs only the search.</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {[
                  "Sort the question and search the FAQs",
                  "Answer from the FAQs found",
                  "Rules: FAQ answer or a person",
                ].map((step, index) => (
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.06 }}
                    className="rounded-2xl border bg-white p-4 shadow-sm"
                  >
                    <div className="mb-2 text-xs text-slate-500">Step {index + 1}</div>
                    <div className="font-medium text-slate-900">{step}</div>
                  </motion.div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl border bg-slate-100 p-5">
                <p className="text-sm leading-7 text-slate-700">
                  One model call sets the category, urgency and mood while the search finds the three closest FAQs. A second call writes an answer using only those FAQs. The rules then send that answer to the customer, or the question to a person. The first version, from April 2026, ran on n8n and is no longer online.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
