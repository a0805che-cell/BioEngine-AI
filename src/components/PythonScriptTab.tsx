import React, { useState, useEffect } from 'react';
import { getPythonCodeTemplate } from '../data/pythonScriptGenerator';
import { Code2, Copy, Check, Download, Terminal, Cpu, ShieldCheck, Layers, FileCheck } from 'lucide-react';

export const PythonScriptTab: React.FC = () => {
  const [pythonCode, setPythonCode] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/python-script')
      .then((res) => res.text())
      .then((text) => setPythonCode(text))
      .catch(() => setPythonCode(getPythonCodeTemplate()));
  }, []);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(pythonCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const element = document.createElement('a');
    const file = new Blob([pythonCode], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = 'bio_diagnostic_rag.py';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-8">
      {/* Overview Banner */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Code2 className="w-6 h-6 text-emerald-400" />
              <h2 className="text-xl font-bold text-white">
                完整且可以直接執行的 Python 程式碼 (Python 3.10+)
              </h2>
            </div>
            <p className="text-slate-300 text-xs sm:text-sm mt-1">
              整合 LangChain, Chroma, Pydantic 結構化輸出, 以及 Gemini LLM 的台灣 108 國中生物診斷出題引擎。
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              id="btn-copy-python-code"
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-medium text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? '已複製程式碼' : '複製 Python 程式碼'}
            </button>

            <button
              id="btn-download-python-script"
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-medium text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 transition"
            >
              <Download className="w-4 h-4" />
              下載 bio_diagnostic_rag.py
            </button>
          </div>
        </div>

        {/* Architecture Pipeline Features */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
            <span className="font-bold text-emerald-400 flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5" /> 1. LangChain + Chroma
            </span>
            <p className="text-slate-400">向量檢索 108 課綱知識庫，快速鎖定特定生物單元 Text Chunk。</p>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
            <span className="font-bold text-amber-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> 2. 負向約束 Guardrails
            </span>
            <p className="text-slate-400">System Prompt 注入高中生物負向約束，絕不出 C3/C4、卡爾文等。</p>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
            <span className="font-bold text-teal-400 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> 3. 迷思誘答設計
            </span>
            <p className="text-slate-400">輸入迷思概念清單，強制 4 選項中含 2~3 個高誘惑力錯誤選項。</p>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
            <span className="font-bold text-indigo-400 flex items-center gap-1">
              <FileCheck className="w-3.5 h-3.5" /> 4. Pydantic 輸出
            </span>
            <p className="text-slate-400">PydanticOutputParser 強制回傳包含題目、選項、解析與範疇檢核的 JSON。</p>
          </div>
        </div>
      </div>

      {/* Code Display Box */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>bio_diagnostic_rag.py</span>
          </div>
          <span>Python 3.10+ • Pydantic v2 • LangChain</span>
        </div>

        <div className="p-4 sm:p-6 overflow-x-auto max-h-[600px] font-mono text-xs sm:text-sm text-emerald-300/90 leading-relaxed">
          <pre>{pythonCode}</pre>
        </div>
      </div>
    </div>
  );
};
