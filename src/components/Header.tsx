import React, { useState } from 'react';
import { Dna, Menu, X, Shield, Layers, Settings, GraduationCap } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onRefreshQuestion?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const tabs = [
    { id: 'quiz', label: '學生測驗診斷', icon: GraduationCap },
    { id: 'teacher', label: '教師管理控制台', icon: Settings },
  ];

  return (
    <>
      {/* Desktop Sidebar Navigation */}
      <aside className="w-64 bg-slate-900 text-slate-300 hidden md:flex flex-col border-r border-slate-800 shrink-0 min-h-screen">
        {/* Logo Section */}
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3 text-white font-bold text-xl">
            <div className="w-9 h-9 bg-emerald-500 rounded-lg flex items-center justify-center text-slate-900 shadow-sm shadow-emerald-500/20">
              <Dna className="w-5 h-5 text-slate-950" />
            </div>
            <span>
              BioEngine <span className="text-emerald-400">AI</span>
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5 uppercase tracking-widest font-semibold">
            Junior High Biology Specialist
          </p>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 p-4 space-y-1.5">
          <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            主要功能選單
          </div>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}

          {/* Border Controls Monitoring Panel */}
          <div className="mt-8 px-3 pt-4 border-t border-slate-800/80">
            <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider mb-3">
              邊界控制監控
            </p>
            <div className="space-y-3.5">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-medium">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Shield className="w-3 h-3 text-emerald-400" /> 高中課程過濾
                  </span>
                  <span className="text-emerald-400 font-bold">Active</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full w-full bg-emerald-500 rounded-full"></div>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-medium">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Layers className="w-3 h-3 text-amber-400" /> 誘答機制強度
                  </span>
                  <span className="text-amber-400 font-bold">High</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full w-3/4 bg-amber-500 rounded-full"></div>
                </div>
              </div>
            </div>
          </div>
        </nav>

        {/* Server Footer Status */}
        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400">
          <div className="flex items-center gap-2 font-mono">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span>Server: Python 3.10 / ChromaDB</span>
          </div>
        </div>
      </aside>

      {/* Mobile Only Header Bar Container */}
      <div className="w-full md:hidden flex flex-col shrink-0">
        {/* Mobile Header */}
        <header className="md:hidden h-14 bg-slate-900 text-white flex items-center justify-between px-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-emerald-500 rounded flex items-center justify-center text-slate-950 font-bold">
              <Dna className="w-4 h-4 text-slate-950" />
            </div>
            <span className="font-bold text-sm">BioEngine AI</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-slate-300 hover:text-white rounded-lg border border-slate-700"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 border-b border-slate-800 text-slate-300 p-4 space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              主要功能選單
            </div>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    isActive ? 'bg-indigo-600 text-white font-semibold' : 'hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 text-white" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};


