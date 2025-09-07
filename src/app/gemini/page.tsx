"use client";
import { useState } from "react";
import { askGemini } from "@/lib/gemini"; // uses Gemini API

export default function GeminiPage() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");

  const handleAsk = async () => {
    const res = await askGemini(input);
    setOutput(res);
  };

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">Gemini Test</h1>
      <textarea
        className="border p-2 w-full"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button
        onClick={handleAsk}
        className="mt-2 px-4 py-2 bg-blue-500 text-white rounded"
      >
        Ask Gemini
      </button>
      {output && <p className="mt-4">{output}</p>}
    </div>
  );
}
