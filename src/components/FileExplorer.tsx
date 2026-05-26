/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Folder, FolderOpen, FileCode, Code, BookOpen, ChevronRight, 
  ChevronDown, Plus, Trash2, FolderPlus, Layers 
} from 'lucide-react';
import { WorkspaceApp } from '../system/workspaceData';

interface FileExplorerProps {
  apps: WorkspaceApp[];
  activeTabId: string | null;
  onFileSelect: (appId: string, objId: string, type: 'markup' | 'script' | 'markdown', isDoubleClick: boolean) => void;
  onAddScreen: (appId: string) => void;
  onDeleteScreen: (appId: string, objId: string) => void;
  onAddApp: () => void;
}

export function FileExplorer({
  apps,
  activeTabId,
  onFileSelect,
  onAddScreen,
  onDeleteScreen,
  onAddApp
}: FileExplorerProps) {
  // Navigation states of folders in explorer
  const [expandedApps, setExpandedApps] = useState<Record<string, boolean>>({
    SYSTEM_CORE: true,
    MESSAGES: true,
    SETTINGS: false,
    CLICKER: true
  });

  const toggleApp = (appId: string) => {
    setExpandedApps(prev => ({
      ...prev,
      [appId]: !prev[appId]
    }));
  };

  const isTabActive = (appId: string, objId: string, type: 'markup' | 'script' | 'markdown') => {
    if (type === 'markdown') {
      return activeTabId === 'help:sml-docs:markdown';
    }
    return activeTabId === `${appId}:${objId}:${type}`;
  };

  return (
    <div className="w-full flex flex-col h-full bg-[#f0f2f7] text-[#1e1e24] select-none border-r border-[#a2a6b9] font-sans">
      
      {/* Workspace Header */}
      <div className="p-2 py-1.5 border-b border-[#a2a6b9] flex items-center justify-between shrink-0 bg-[#e2e4ef]">
        <span className="text-[10px] font-sans font-bold tracking-tight text-[#1c2233] uppercase flex items-center gap-1.5">
          <Layers size={13} className="text-[#00569d]" />
          Solution Explorer
        </span>
        
        {/* New Virtual App Button */}
        <button
          onClick={onAddApp}
          title="Create New SML App Definition"
          className="p-0.5 text-[#1e1e24] hover:bg-[#ffebc2] hover:text-black border border-[#a2a6b9] bg-[#f0f2f7] rounded-none transition-all cursor-pointer"
        >
          <FolderPlus size={13} />
        </button>
      </div>

      {/* Directory File Trees */}
      <div className="flex-1 overflow-y-auto p-1.5 py-2 flex flex-col gap-1 select-none no-scrollbar">
        
        {/* Core Apps Directories */}
        {apps.map(app => {
          const isExpanded = expandedApps[app.id];
          return (
            <div key={app.id} className="flex flex-col gap-0.5">
              
              {/* Desktop App Dir Folder Header */}
              <div 
                className="group flex items-center justify-between p-1 py-0.5 hover:bg-[#ffebc2] rounded-none transition-colors cursor-pointer"
                onClick={() => toggleApp(app.id)}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1e1e24] truncate max-w-[150px]">
                  {isExpanded ? (
                    <ChevronDown size={13} className="text-stone-600" />
                  ) : (
                    <ChevronRight size={13} className="text-stone-600" />
                  )}
                  {isExpanded ? (
                    <FolderOpen size={13} className="text-[#00569d] shrink-0" />
                  ) : (
                    <Folder size={13} className="text-[#00569d] shrink-0" />
                  )}
                  <span className="truncate">{app.displayName}</span>
                  <span className="text-[8px] font-mono text-stone-500 font-extrabold tracking-wide">
                    {app.id}
                  </span>
                </div>

                {/* Directory Interactions */}
                <div 
                  className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddScreen(app.id);
                  }}
                >
                  <button 
                    title="Add Screen to App"
                    className="p-0.5 hover:bg-[#e2e4ef] rounded-none text-stone-600 hover:text-[#00569d] cursor-pointer"
                  >
                    <Plus size={11} />
                  </button>
                </div>
              </div>

              {/* Collapsible Screen list */}
              {isExpanded && (
                <div className="pl-3.5 border-l border-[#d4d7e6] ml-2 my-0.5 flex flex-col gap-0.5">
                  {Object.values(app.objects).map(obj => {
                    const markupActive = isTabActive(app.id, obj.id, 'markup');
                    const scriptActive = isTabActive(app.id, obj.id, 'script');

                    return (
                      <div key={obj.id} className="flex flex-col mt-0.5">
                        
                        {/* Screen title divider line */}
                        <div className="group/screen flex justify-between items-center py-0.5 pl-1.5 text-[9px] text-stone-600 font-bold group hover:text-black uppercase tracking-wider">
                          <span className="truncate">{obj.id.replace('_', ' ')}</span>
                          {/* Screen deletes */}
                          {!['MSG_MENU', 'WRITE_MSG', 'INBOX_VIEW', 'OUTBOX_VIEW', 'MSG_DETAIL', 'SET_MENU', 'TONE_SET', 'SMS_TONE_SET', 'VIBE_SET', 'BEEP_SET', 'main', 'detail'].includes(obj.id) && (
                            <button
                              onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteScreen(app.id, obj.id);
                              }}
                              className="opacity-0 group-hover/screen:opacity-100 p-0.5 text-stone-500 hover:text-rose-600 hover:bg-[#ffebc2] rounded-none transition-all cursor-pointer"
                              title="Delete screen definition"
                            >
                              <Trash2 size={9} />
                            </button>
                          )}
                        </div>

                        {/* HTML Markup SML File Item */}
                        <div
                          onClick={(e) => onFileSelect(app.id, obj.id, 'markup', e.detail === 2)}
                          className={`flex items-center gap-1.5 p-1 py-0.5 pl-3 text-[11px] font-mono cursor-pointer rounded-none border ${
                            markupActive 
                              ? 'bg-[#ffe7a2] border-[#e2a100] text-black font-bold' 
                              : 'bg-transparent border-transparent hover:bg-[#ffe7a2]/50 text-stone-700 hover:text-black'
                          }`}
                        >
                          <FileCode size={11} className={markupActive ? 'text-[#00569d]' : 'text-stone-500'} />
                          <span>{obj.id}.sml</span>
                        </div>

                        {/* Control JS Logic File Item */}
                        <div
                          onClick={(e) => onFileSelect(app.id, obj.id, 'script', e.detail === 2)}
                          className={`flex items-center gap-1.5 p-1 py-0.5 pl-3 text-[11px] font-mono cursor-pointer rounded-none border ${
                            scriptActive 
                              ? 'bg-[#ffe7a2] border-[#e2a100] text-black font-bold' 
                              : 'bg-transparent border-transparent hover:bg-[#ffe7a2]/50 text-stone-700 hover:text-black'
                          }`}
                        >
                          <Code size={11} className={scriptActive ? 'text-[#a46000]' : 'text-stone-500'} />
                          <span>{obj.id}.js</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Documentation Section */}
        <div className="mt-3 pt-3 border-t border-[#d4d7e6] flex flex-col gap-0.5">
          <span className="px-1.5 text-[9px] font-sans font-bold tracking-tight text-stone-600 uppercase mb-0.5">
            Documentation
          </span>

          <div
            onClick={(e) => onFileSelect('', '', 'markdown', e.detail === 2)}
            className={`flex items-center gap-1.5 p-1 py-0.5 hover:bg-[#ffebc2]/50 rounded-none cursor-pointer text-[11px] font-semibold border ${
              isTabActive('', '', 'markdown') 
                ? 'bg-[#ffe7a2] border-[#e2a100] text-black' 
                : 'bg-transparent border-transparent text-[#1e1e24] hover:text-black'
            }`}
          >
            <BookOpen size={12} className={isTabActive('', '', 'markdown') ? 'text-[#00569d]' : 'text-stone-500'} />
            <div className="flex-1 flex items-center justify-between">
              <span>sml-documentation.md</span>
              <span className="text-[8px] font-sans font-bold py-0.5 px-1 bg-[#00569d]/10 text-[#00569d] border border-[#00569d]/20 rounded-none">
                DOCS
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Simulator Device ROM Guide */}
      <div className="p-2.5 border-t border-[#a2a6b9] bg-[#e2e4ef] shrink-0 text-[10px] leading-normal text-stone-600 rounded-none">
        <div className="flex items-center gap-1.5 font-sans text-[9px] text-[#00569d] mb-0.5 font-bold uppercase">
          <span className="h-1.5 w-1.5 bg-[#00569d] rounded-none inline-block" />
          SAMSOFT DEPLOYMENT TARGET
        </div>
        <span>ROM registers are fully editable. Compile with <b>Ctrl + S</b> anytime.</span>
      </div>
    </div>
  );
}
