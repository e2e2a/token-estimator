"use client";
import React, { useState, useMemo, useDeferredValue } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { javascript } from '@codemirror/lang-javascript';

import { ContentClass, UIReceiptItem } from '@/types';
import { getTokenCount, resolveModelProfile } from '@/helpers/token-estimator';

const INITIAL_FILES = [
  { id: '1', name: 'Auth.ts', type: 'code' as ContentClass, content: 'export const login = () => { console.log("Success"); }', included: false },
  { id: '2', name: 'Notes.md', type: 'markdown' as ContentClass, content: '# Project Estimator\nStatus: In Progress.', included: false },
  { id: '3', name: 'Data.json', type: 'json' as ContentClass, content: '{"status": "ok"}', included: false },
  { id: '4', name: 'plaintext', type: 'unknown' as ContentClass, content: '{"status": "ok"}', included: true },
];

export default function TokenReceipt() {
  const [files, setFiles] = useState(INITIAL_FILES);
  const [prompt, setPrompt] = useState("Explain the auth logic.");
  
  // State holds the SPECIFIC model the user selected from the dropdown
  const [selectedModel, setSelectedModel] = useState("gpt-4o");
  const [preferExact, setPreferExact] = useState(false);
  const [activeId, setActiveId] = useState('1');

  const deferredFiles = useDeferredValue(files);
  const deferredPrompt = useDeferredValue(prompt);
  const deferredModel = useDeferredValue(selectedModel);

  // The Magic: The profile is derived automatically and hidden from the user's input!
  const resolvedProfile = useMemo(() => {
    return resolveModelProfile(deferredModel);
  }, [deferredModel]);

  const results = useMemo(() => {
    const list: UIReceiptItem[] = [];
    const options = { preferExactTokenizer: preferExact };
    
    if (deferredPrompt.trim()) {
      const promptEstimate = getTokenCount(deferredPrompt, 'english', resolvedProfile, undefined, options);
      list.push({ ...promptEstimate, label: "User Prompt" }); 
    }

    deferredFiles.filter(f => f.included).forEach(f => {
      const fileEstimate = getTokenCount(f.content, f.type, resolvedProfile, undefined, options);
      list.push({ ...fileEstimate, label: `File: ${f.name}` }); 
    });

    return {
      details: list,
      totalTypical: list.reduce((s, i) => s + i.estimated_tokens, 0),
      totalUpper: list.reduce((s, i) => s + i.safe_upper_tokens, 0),
      totalLower: list.reduce((s, i) => s + i.lower_bound_tokens, 0),
    };
  }, [deferredFiles, deferredPrompt, resolvedProfile, preferExact]);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-sm">
      
      <aside className="w-64 bg-white border-r p-4 flex flex-col gap-4">
        <h3 className="font-bold text-slate-400 uppercase text-[10px]">Context Window Files</h3>
        {files.map(f => (
          <div key={f.id} className={`p-2 rounded cursor-pointer flex items-center gap-2 ${activeId === f.id ? 'bg-blue-50 text-blue-700 font-bold' : ''}`}>
            <input type="checkbox" checked={f.included} onChange={() => setFiles(prev => prev.map(x => x.id === f.id ? {...x, included: !x.included} : x))} />
            <span className="truncate flex-1" onClick={() => setActiveId(f.id)}>{f.name}</span>
          </div>
        ))}
      </aside>

      <main className="flex-1 flex flex-col p-6 gap-4 relative w-auto overflow-x-hidden">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold">Aragorn Pre-Flight Budgeter</h2>
            {/* We show the user the derived profile just so you can see your code working! */}
            <p className="text-xs text-slate-500 mt-1">
              Active Profile: <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded">{resolvedProfile}</span>
            </p>
          </div>
          
          <div className="flex flex-col items-end gap-2">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
              <input type="checkbox" checked={preferExact} onChange={(e) => setPreferExact(e.target.checked)} className="w-4 h-4" />
              Request Exact Tokenizer
            </label>

            {/* YOUR IDEA: A Dropdown of specific Models! */}
            <select 
              className="border p-2 rounded bg-white font-semibold outline-none shadow-sm w-48" 
              value={selectedModel} 
              onChange={(e) => setSelectedModel(e.target.value)}
            >
              <optgroup label="OpenAI Models">
                <option value="gpt-4o">GPT-4o</option>
                <option value="gpt-4.1">GPT-4.1</option>
                <option value="gpt-4.5">GPT-4.5</option>
                <option value="gpt-5">GPT-5</option>
                <option value="gpt-oss">GPT-oss</option>
                <option value="o-series">o-series</option>
              </optgroup>
              <optgroup label="Meta Models">
                <option value="llama-3">Llama 3</option>
                <option value="llama-3.1">Llama 3.1</option>
                <option value="llama-4">Llama 4</option>
              </optgroup>
              <optgroup label="Alibaba Models">
                <option value="qwen-2">Qwen 2</option>
                <option value="qwen-2.5">Qwen 2.5</option>
                <option value="qwen-3">Qwen 3</option>
                <option value="qvq">QVQ</option>
                <option value="qwq">QWQ</option>
              </optgroup>
              <optgroup label="Other/Testing">
                <option value="unknown-ai-9000">Unknown AI (Test Fallback)</option>
              </optgroup>
            </select>
          </div>
        </div>

        <div className="flex-1 border rounded bg-white overflow-hidden shadow-sm w-auto">
          <CodeMirror 
            value={files.find(f => f.id === activeId)?.content || ""} 
            height="100%"
            extensions={files.find(f => f.id === activeId)?.type === 'code' ? [javascript()] : [markdown()]}
            onChange={(val) => setFiles(prev => prev.map(f => f.id === activeId ? {...f, content: val} : f))}
          />
        </div>

        <textarea 
          className="border rounded p-4 h-32 shadow-sm" 
          placeholder="Type your prompt here..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
      </main>

      <aside className="w-64 bg-white border-l p-6 flex flex-col gap-6 shadow-2xl overflow-y-auto">
        <h3 className="font-bold border-b pb-2 uppercase text-xs text-slate-400">Final Receipt</h3>
        
        <div className="bg-indigo-600 text-white p-6 rounded-2xl text-center shadow-lg shrink-0">
          <p className="text-[10px] uppercase opacity-70 font-bold">Closest Prediction</p>
          <p className="text-5xl font-mono font-bold">{results.totalTypical}</p>
          
          <div className="mt-3 pt-3 border-t border-indigo-500/50 flex justify-between px-2">
            <p className="text-[10px] opacity-80">Min: {results.totalLower}</p>
            <p className="text-[10px] font-bold text-indigo-200">Max Limit: {results.totalUpper}</p>
          </div>
        </div>

        <div className="space-y-3">
          {results.details.map((item, i) => (
            <div key={i} className="flex flex-col text-[10px] border-b pb-3 border-slate-100 gap-1">
              <div className="flex justify-between items-center">
                <span className="truncate text-slate-700 font-bold max-w-37.5">{item.label}</span>
                <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded">{item.estimated_tokens}</span>
              </div>
              <div className="flex justify-between items-center text-slate-400">
                <span>Class: {item.content_class}</span>
                <span>{item.utf8_bytes} bytes</span>
              </div>
              
              {item.notes && item.notes.length > 0 && (
                <div className="mt-1 p-1.5 bg-orange-50 border border-orange-100 rounded text-orange-600 text-[9px] leading-tight">
                  {item.notes.map((note, idx) => (
                    <div key={idx}>• {note}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}