"use client";
import React, { useState, useEffect } from 'react';
import { Mic, MicOff, MessageSquare, Play, RotateCcw } from 'lucide-react';

export default function LinguaFlow() {
  const [isListening, setIsListening] = useState(false);
  const [text, setText] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [feedback, setFeedback] = useState("");
  const [scenario, setScenario] = useState("Job Interview");

  // Web Speech API - Ses Tanıma
  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setText(transcript);
      processWithAI(transcript);
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  // Gemini API Bağlantısı (Buraya kendi API KEY'ini ekle)
  const processWithAI = async (userText: string) => {
    const API_KEY = "BURAYA_GEMINI_API_KEY_YAZ"; 
    const prompt = `You are a language coach in a ${scenario} scenario. 
    User said: "${userText}". 
    1. Respond naturally to the conversation.
    2. Provide a short grammar feedback in brackets.
    Keep it concise. Format: [Feedback] Response`;

    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await res.json();
      const fullAiText = data.candidates[0].content.parts[0].text;
      
      // Feedback ve cevabı ayır
      const feedbackMatch = fullAiText.match(/\[(.*?)\]/);
      setFeedback(feedbackMatch ? feedbackMatch[1] : "Good job!");
      const cleanResponse = fullAiText.replace(/\[.*?\]/, "").trim();
      setAiResponse(cleanResponse);
      
      // AI'yı Seslendir
      const utterance = new SpeechSynthesisUtterance(cleanResponse);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    } catch (err) { console.error("Hata:", err); }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-8 flex flex-col items-center font-sans">
      <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">LinguaFlow AI</h1>
      <p className="text-slate-400 mb-8">Master your English with real-time scenarios</p>

      <div className="flex gap-4 mb-10">
        {["Job Interview", "Coffee Shop", "Airport"].map((s) => (
          <button key={s} onClick={() => setScenario(s)} className={`px-4 py-2 rounded-full border ${scenario === s ? 'bg-blue-600 border-blue-600' : 'border-slate-700'}`}>{s}</button>
        ))}
      </div>

      <div className="w-full max-w-2xl bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-800">
        <div className="mb-6 min-h-[100px] p-4 bg-slate-800 rounded-lg border border-slate-700">
          <p className="text-xs text-blue-400 uppercase font-bold mb-2">You said:</p>
          <p className="text-lg italic text-slate-200">{text || "Waiting for you to speak..."}</p>
        </div>

        <div className="mb-6 min-h-[100px] p-4 bg-blue-900/20 rounded-lg border border-blue-800/50">
          <p className="text-xs text-purple-400 uppercase font-bold mb-2">AI Partner:</p>
          <p className="text-lg text-slate-100">{aiResponse || "Select a scenario and start talking!"}</p>
        </div>

        {feedback && (
          <div className="mb-8 p-3 bg-green-900/20 border border-green-800/50 rounded-lg text-green-400 text-sm">
            ✨ <strong>Coach Note:</strong> {feedback}
          </div>
        )}

        <div className="flex justify-center">
          <button 
            onClick={startListening}
            className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${isListening ? 'bg-red-500 animate-pulse' : 'bg-blue-600 hover:bg-blue-500'}`}
          >
            {isListening ? <MicOff size={32} /> : <Mic size={32} />}
          </button>
        </div>
      </div>
    </div>
  );
}