"use client";

import { Mic, MicOff, Sparkles, StopCircle } from "lucide-react";
import { useMemo, useRef, useState } from "react";

type Scenario = {
  id: "interview" | "office" | "restaurant" | "travel";
  title: string;
  subtitle: string;
};

type ChatItem = { role: "user" | "assistant"; text: string };

type SessionSummary = {
  strengths: string[];
  improvements: string[];
  score: number;
};

type SpeechRecognitionResultLike = {
  0: { transcript: string };
};

type SpeechRecognitionEventLike = {
  results: { 0: SpeechRecognitionResultLike };
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

const scenarios: Scenario[] = [
  { id: "interview", title: "Professional", subtitle: "Job interview" },
  { id: "office", title: "Professional", subtitle: "Office conflict management" },
  { id: "restaurant", title: "Daily Life", subtitle: "Restaurant ordering" },
  { id: "travel", title: "Travel", subtitle: "Airport and directions" }
];

export default function Home() {
  const [uiLanguage, setUiLanguage] = useState<"en" | "tr">("en");
  const [selectedScenario, setSelectedScenario] = useState<Scenario["id"]>("interview");
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [coachReply, setCoachReply] = useState("");
  const [feedback, setFeedback] = useState("");
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [error, setError] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatItem[]>([]);
  const historyRef = useRef<ChatItem[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const selectedLabel = useMemo(
    () => scenarios.find((s) => s.id === selectedScenario)?.subtitle ?? "",
    [selectedScenario]
  );

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = uiLanguage === "tr" ? "tr-TR" : "en-US";
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  };

  const callCoach = async (
    requestType: "opening" | "reply" | "summary",
    userText = ""
  ): Promise<{
    coachReply: string;
    feedback: string;
    summary?: SessionSummary;
  }> => {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scenario: selectedScenario,
        language: uiLanguage,
        userText,
        requestType,
        transcriptHistory: historyRef.current
      })
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || "Request failed.");
    }

    return res.json();
  };

  const startSession = async () => {
    setSummary(null);
    setError("");
    setIsLoading(true);
    try {
      const response = await callCoach("opening");
      setCoachReply(response.coachReply);
      setFeedback(response.feedback);
      historyRef.current = [{ role: "assistant", text: response.coachReply }];
      setChatHistory(historyRef.current);
      setSessionStarted(true);
      speak(response.coachReply);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : uiLanguage === "tr"
            ? "Oturum başlatılamadı."
            : "Session could not be started."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const stopSession = async () => {
    setIsListening(false);
    recognitionRef.current?.stop();
    setIsLoading(true);
    setError("");
    try {
      const response = await callCoach("summary");
      setSummary(response.summary ?? null);
      setFeedback(response.feedback);
      setCoachReply(
        uiLanguage === "tr"
          ? "Oturum tamamlandı. Aşağıdaki performans özetini inceleyebilirsin."
          : "Session completed. Review your performance summary below."
      );
      setSessionStarted(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : uiLanguage === "tr"
            ? "Özet oluşturulamadı."
            : "Summary could not be created."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const startListening = () => {
    setError("");
    if (typeof window === "undefined") return;

    const SpeechRecognitionImpl =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionImpl) {
      setError(
        uiLanguage === "tr"
          ? "Bu tarayıcı ses tanımayı desteklemiyor."
          : "Speech recognition is not supported in this browser."
      );
      return;
    }

    if (!sessionStarted) {
      setError(
        uiLanguage === "tr"
          ? "Konuşmadan önce oturumu başlat."
          : "Start session first to begin speaking."
      );
      return;
    }

    const recognition = new SpeechRecognitionImpl();
    recognition.lang = uiLanguage === "tr" ? "tr-TR" : "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = async (event: SpeechRecognitionEventLike) => {
      const transcript = event.results[0][0]?.transcript?.trim() ?? "";
      setRecognizedText(transcript);
      if (!transcript) return;
      setIsLoading(true);

      try {
        historyRef.current.push({ role: "user", text: transcript });
        setChatHistory([...historyRef.current]);
        const response = await callCoach("reply", transcript);
        setCoachReply(response.coachReply);
        setFeedback(response.feedback);
        historyRef.current.push({ role: "assistant", text: response.coachReply });
        setChatHistory([...historyRef.current]);
        speak(response.coachReply);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : uiLanguage === "tr"
              ? "Koç yanıtı alınamadı."
              : "Coach response failed."
        );
      } finally {
        setIsLoading(false);
      }
    };

    recognition.onerror = () =>
      setError(
        uiLanguage === "tr"
          ? "Ses algılama başarısız oldu. Tekrar dene."
          : "Voice input failed. Please try again."
      );
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const exportSession = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      language: uiLanguage,
      scenario: selectedScenario,
      history: chatHistory,
      latestFeedback: feedback,
      summary
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `linguflow-session-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="relative min-h-screen overflow-hidden px-6 py-10 text-slate-100">
      <div className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 top-24 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="mx-auto w-full max-w-5xl">
        <section className="mb-8 rounded-3xl border border-slate-800/80 bg-slate-900/60 p-8 shadow-[0_20px_80px_rgba(14,116,144,0.22)] backdrop-blur">
          <h1 className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-4xl font-bold text-transparent">
            LinguaFlow AI
          </h1>
          <div className="mt-4 inline-flex rounded-xl border border-slate-700 p-1 text-sm">
            <button
              type="button"
              onClick={() => setUiLanguage("en")}
              className={`rounded-lg px-3 py-1.5 ${uiLanguage === "en" ? "bg-cyan-500 text-slate-950" : "text-slate-300"}`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setUiLanguage("tr")}
              className={`rounded-lg px-3 py-1.5 ${uiLanguage === "tr" ? "bg-cyan-500 text-slate-950" : "text-slate-300"}`}
            >
              Türkçe
            </button>
          </div>
          <p className="mt-3 text-slate-300">
            {uiLanguage === "tr"
              ? "Senaryo bazlı yapay zeka koçluğu ile gerçek hayat konuşma pratiği yap."
              : "Practice real-life English speaking with scenario-based AI coaching."}
          </p>
          <p className="mt-2 text-sm text-slate-400">
            {uiLanguage === "tr" ? "Seçili senaryo:" : "Selected scenario:"}{" "}
            <span className="font-medium text-slate-200">{selectedLabel}</span>
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-cyan-200">
              Gemini-powered coaching
            </span>
            <span className="rounded-full border border-violet-500/40 bg-violet-500/10 px-3 py-1 text-violet-200">
              Real-time voice interaction
            </span>
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-emerald-200">
              Instant correction + summary
            </span>
          </div>
        </section>

        <section className="grid gap-3 md:grid-cols-2">
          {scenarios.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              className={`rounded-2xl border p-4 text-left transition ${
                selectedScenario === scenario.id
                  ? "border-cyan-400 bg-cyan-500/10"
                  : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
              }`}
              onClick={() => {
                setSelectedScenario(scenario.id);
                setSessionStarted(false);
                setSummary(null);
                setRecognizedText("");
                setCoachReply("");
                setFeedback("");
                historyRef.current = [];
                setChatHistory([]);
              }}
            >
              <p className="text-sm text-cyan-300">{scenario.title}</p>
              <p className="mt-1 text-lg font-semibold">{scenario.subtitle}</p>
            </button>
          ))}
        </section>

        <section className="mt-8 rounded-3xl border border-slate-800/80 bg-slate-900/60 p-8 backdrop-blur">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
              <p className="mb-2 text-xs uppercase tracking-wide text-cyan-300">You said</p>
              <p className="min-h-16 text-slate-200">
                {recognizedText ||
                  (uiLanguage === "tr"
                    ? "Konuşmak için mikrofon butonuna basılı tut."
                    : "Press and hold the mic button to speak.")}
              </p>
            </div>
            <div className="rounded-2xl border border-violet-900/70 bg-violet-950/30 p-4">
              <p className="mb-2 text-xs uppercase tracking-wide text-violet-300">AI Partner</p>
              <p className="min-h-16 text-slate-100">
                {coachReply ||
                  (uiLanguage === "tr"
                    ? "AI'dan ilk cümleyi almak için oturumu başlat."
                    : "Start a session to receive the first line from AI.")}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-emerald-800/60 bg-emerald-950/30 p-4">
            <p className="mb-1 flex items-center gap-2 text-xs uppercase tracking-wide text-emerald-300">
              <Sparkles className="h-4 w-4" /> {uiLanguage === "tr" ? "Hata düzeltme" : "Error correction"}
            </p>
            <p className="text-sm text-emerald-100">
              {feedback || (uiLanguage === "tr" ? "Geri bildirim burada görünecek." : "Feedback will appear here.")}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="rounded-xl bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={startSession}
              disabled={isLoading}
            >
              {uiLanguage === "tr" ? "Simülasyonu Başlat" : "Start Simulation"}
            </button>
            <button
              type="button"
              className="rounded-xl border border-rose-700 bg-rose-900/40 px-4 py-2 font-medium text-rose-100 hover:bg-rose-900/70 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={stopSession}
              disabled={isLoading || !sessionStarted}
            >
              <span className="inline-flex items-center gap-2">
                <StopCircle className="h-4 w-4" />
                {uiLanguage === "tr" ? "Bitir ve Özet Al" : "End & Get Summary"}
              </span>
            </button>
            <button
              type="button"
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 font-medium text-slate-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={exportSession}
              disabled={chatHistory.length === 0}
            >
              {uiLanguage === "tr" ? "Oturumu Dışa Aktar" : "Export Session"}
            </button>

            <button
              type="button"
              disabled={isLoading}
              onMouseDown={startListening}
              onMouseUp={stopListening}
              onMouseLeave={stopListening}
              onTouchStart={startListening}
              onTouchEnd={stopListening}
              className={`ml-auto inline-flex h-16 w-16 items-center justify-center rounded-full transition ${
                isListening ? "bg-rose-500 animate-pulse" : "bg-violet-600 hover:bg-violet-500"
              } disabled:cursor-not-allowed disabled:opacity-50`}
              aria-label={uiLanguage === "tr" ? "Konuşmak için basılı tut" : "Hold to speak"}
              title={uiLanguage === "tr" ? "Konuşmak için basılı tut" : "Hold to speak"}
            >
              {isListening ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
            </button>
          </div>

          {isLoading && (
            <p className="mt-4 text-sm text-slate-300">
              {uiLanguage === "tr" ? "İşleniyor..." : "Processing..."}
            </p>
          )}
          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
        </section>

        <section className="mt-8 rounded-3xl border border-slate-800/80 bg-slate-900/60 p-8">
          <h2 className="text-xl font-semibold text-cyan-300">
            {uiLanguage === "tr" ? "Konuşma Geçmişi" : "Conversation History"}
          </h2>
          <div className="mt-4 space-y-3">
            {chatHistory.length === 0 ? (
              <p className="text-sm text-slate-400">
                {uiLanguage === "tr"
                  ? "Henüz konuşma kaydı yok."
                  : "No conversation history yet."}
              </p>
            ) : (
              chatHistory.map((item, index) => (
                <div
                  key={`${item.role}-${index}`}
                  className={`rounded-xl border p-3 text-sm ${
                    item.role === "assistant"
                      ? "border-violet-900/60 bg-violet-950/30"
                      : "border-slate-800 bg-slate-950/60"
                  }`}
                >
                  <p className="mb-1 font-medium text-slate-300">
                    {item.role === "assistant"
                      ? uiLanguage === "tr"
                        ? "AI Koç"
                        : "AI Coach"
                      : uiLanguage === "tr"
                        ? "Sen"
                        : "You"}
                  </p>
                  <p className="text-slate-100">{item.text}</p>
                </div>
              ))
            )}
          </div>
        </section>

        {summary && (
          <section className="mt-8 rounded-3xl border border-slate-800/80 bg-slate-900/60 p-8">
            <h2 className="text-2xl font-semibold text-cyan-300">
              {uiLanguage === "tr" ? "Performans Özeti" : "Performance Summary"}
            </h2>
            <p className="mt-2 text-slate-300">
              {uiLanguage === "tr" ? "Genel puan" : "Overall score"}:{" "}
              {Math.max(0, Math.min(100, summary.score))}/100
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                style={{ width: `${Math.max(0, Math.min(100, summary.score))}%` }}
              />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-900/60 bg-emerald-950/20 p-4">
                <h3 className="font-semibold text-emerald-300">
                  {uiLanguage === "tr" ? "Güçlü Yönler" : "Strengths"}
                </h3>
                <ul className="mt-2 list-inside list-disc text-sm text-emerald-100">
                  {summary.strengths.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-amber-900/60 bg-amber-950/20 p-4">
                <h3 className="font-semibold text-amber-300">
                  {uiLanguage === "tr" ? "Gelişim Alanları" : "Improvement Areas"}
                </h3>
                <ul className="mt-2 list-inside list-disc text-sm text-amber-100">
                  {summary.improvements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
