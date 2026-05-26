/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Hardware } from './system/Hardware';
import { 
  Terminal, X, Smartphone, RefreshCw, Power, FileCode, Code, BookOpen 
} from 'lucide-react';
import { VirtualAppEngine } from './system/VirtualAppEngine';
import Editor from '@monaco-editor/react';

// Import our modular components
import { WorkspaceApp, WorkspaceObject, IDETab, INITIAL_WORKSPACE_APPS } from './system/workspaceData';
import { FileExplorer } from './components/FileExplorer';
import { DocsTab } from './components/DocsTab';
import { PhoneSimulator } from './components/PhoneSimulator';

export default function App() {
  const hardwareRef = useRef<Hardware | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [initFinished, setInitFinished] = useState(false);

  // Core Physical Phone simulator States
  const [powerOn, setPowerOn] = useState(true);
  const [simTime, setSimTime] = useState('12:00 PM');
  const [signalStrength, setSignalStrength] = useState(4);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [activeFrameName, setActiveFrameName] = useState('MAIN LAUNCHER');

  // IDE Editor States
  const [workspaceApps, setWorkspaceApps] = useState<WorkspaceApp[]>(INITIAL_WORKSPACE_APPS);
  const [openTabs, setOpenTabs] = useState<IDETab[]>([
    {
      id: 'help:sml-docs:markdown',
      title: 'sml-documentation.md',
      isTransient: false,
      appId: '',
      objId: '',
      type: 'markdown'
    }
  ]);
  const [activeTabId, setActiveTabId] = useState<string | null>('help:sml-docs:markdown');
  const [commitStatus, setCommitStatus] = useState<'success' | 'error' | ''>('');
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedTabId(id);
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/plain') || draggedTabId;
    if (!draggedId || draggedId === targetId) return;

    const sourceIndex = openTabs.findIndex(t => t.id === draggedId);
    const targetIndex = openTabs.findIndex(t => t.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const updatedTabs = [...openTabs];
    const [draggedTab] = updatedTabs.splice(sourceIndex, 1);
    updatedTabs.splice(targetIndex, 0, draggedTab);

    setOpenTabs(updatedTabs);
    setDraggedTabId(null);
  };

  // Add Terminal Log Message
  const logMessage = (msg: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setTerminalLogs(prev => [`[${time}] ${msg}`, ...prev].slice(0, 80));
  };

  // Instantiate Plain HTML Canvas Hardware Class on Mount
  useEffect(() => {
    if (canvasRef.current) {
      logMessage('Samsoft Emulator hardware loop starting up...');
      try {
        const hwInstance = new Hardware(canvasRef.current);
        hardwareRef.current = hwInstance;
        hwInstance.start();
        logMessage('Hardware frame loop active (30 FPS rendering pipeline initialized).');
      } catch (err: any) {
        logMessage(`Hardware instantiate failed: ${err.message}`);
      }
    }
    return () => {
      if (hardwareRef.current) {
        hardwareRef.current.stop();
        hardwareRef.current = null;
      }
    };
  }, []);

  // Setup live polling for phone clock and status
  useEffect(() => {
    const interval = setInterval(() => {
      if (hardwareRef.current) {
        const hw = hardwareRef.current;
        const os = hw.getOS();
        if (os) {
          // Poll dynamic stats
          setSimTime(os.getClockTime());
          setActiveFrameName(os.activeFrame?.displayName || os.activeFrameId?.replace('VIRT__', '') || 'MAIN SCREEN');
          setSignalStrength(os.getSignalBars());
          // Sync powerOn with actual OS power state dynamically
          setPowerOn(os.getPowerState() !== 'OFF');
        }
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // Initialize and register all applications during boot
  useEffect(() => {
    // Auto register all workspace app nodes in VirtualAppEngine on load
    try {
      INITIAL_WORKSPACE_APPS.forEach(app => {
        VirtualAppEngine.registerApp({
          id: app.id,
          displayName: app.displayName,
          objects: app.objects,
          initialObjectId: app.initialObjectId
        });
      });
      logMessage('Default system apps MESSAGES & SETTINGS mapped into workspace registers.');
      logMessage('Compiler environment hot reload initialized.');
      setInitFinished(true);
    } catch (err: any) {
      logMessage(`ROM Boot failure: ${err.message}`);
    }
  }, []);

  // Sync virtual frames into hardware after VirtualAppEngine mounts
  useEffect(() => {
    if (initFinished && hardwareRef.current) {
      const os = hardwareRef.current.getOS();
      VirtualAppEngine.compileVirtualFrames(os);
      logMessage('Hardware frame allocations bound successfully to device.');
    }
  }, [initFinished]);

  // Retrieve active code value for Monaco rendering
  const getActiveTabCode = (): string => {
    if (!activeTabId) return '';
    const activeTab = openTabs.find(t => t.id === activeTabId);
    if (!activeTab || activeTab.type === 'markdown') return '';

    const app = workspaceApps.find(a => a.id === activeTab.appId);
    if (!app) return '';

    const obj = app.objects[activeTab.objId];
    if (!obj) return '';

    return activeTab.type === 'markup' ? obj.markup : obj.script;
  };

  // Handles manual typing modifications inside Monaco editor
  const handleEditorChange = (value: string | undefined) => {
    if (!value || !activeTabId) return;
    const activeTab = openTabs.find(t => t.id === activeTabId);
    if (!activeTab || activeTab.type === 'markdown') return;

    // 1. Force state to permanent (VS Code-like behavior)
    if (activeTab.isTransient) {
      setOpenTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, isTransient: false } : t));
    }

    // 2. Persist changed code content in React state
    setWorkspaceApps(prevApps => 
      prevApps.map(app => {
        if (app.id !== activeTab.appId) return app;
        const targetObj = app.objects[activeTab.objId];
        if (!targetObj) return app;

        return {
          ...app,
          objects: {
            ...app.objects,
            [activeTab.objId]: {
              ...targetObj,
              markup: activeTab.type === 'markup' ? value : targetObj.markup,
              script: activeTab.type === 'script' ? value : targetObj.script
            }
          }
        };
      })
    );
  };

  // VS Code style tab selector logic (handles Single Click and Double Click)
  const handleFileSelect = (
    appId: string, 
    objId: string, 
    type: 'markup' | 'script' | 'markdown', 
    isDoubleClick: boolean
  ) => {
    const tabId = type === 'markdown' ? 'help:sml-docs:markdown' : `${appId}:${objId}:${type}`;
    const fileTitle = type === 'markdown' 
      ? 'sml-documentation.md' 
      : `${objId}.${type === 'markup' ? 'sml' : 'js'}`;

    const tabExists = openTabs.some(t => t.id === tabId);

    if (tabExists) {
      // Tab is already open. Activate it.
      setActiveTabId(tabId);
      if (isDoubleClick) {
        // Double-clicking forces tab to become permanent
        setOpenTabs(prev => prev.map(t => t.id === tabId ? { ...t, isTransient: false } : t));
      }
    } else {
      // Tab is not open currently.
      const hasTransient = openTabs.some(t => t.isTransient);

      if (hasTransient && !isDoubleClick) {
        // Replace existing transient tab
        setOpenTabs(prev => 
          prev.map(t => t.isTransient ? {
            id: tabId,
            title: fileTitle,
            isTransient: true,
            appId,
            objId,
            type
          } : t)
        );
      } else {
        // Append a new tab
        setOpenTabs(prev => [
          ...prev,
          {
            id: tabId,
            title: fileTitle,
            isTransient: !isDoubleClick, // Keep transient on single click, permanent on double click
            appId,
            objId,
            type
          }
        ]);
      }
      setActiveTabId(tabId);
    }
  };

  // Double clicking on a tab label itself makes it permanent
  const handleTabHeaderDoubleClick = (tabId: string) => {
    setOpenTabs(prev => prev.map(t => t.id === tabId ? { ...t, isTransient: false } : t));
  };

  // Closes an active editor tab
  const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const tabIndex = openTabs.findIndex(t => t.id === tabId);
    if (tabIndex === -1) return;

    const updatedTabs = openTabs.filter(t => t.id !== tabId);
    setOpenTabs(updatedTabs);

    if (activeTabId === tabId) {
      if (updatedTabs.length > 0) {
        // Focus nearest sibling
        const nextIndex = Math.min(tabIndex, updatedTabs.length - 1);
        setActiveTabId(updatedTabs[nextIndex].id);
      } else {
        setActiveTabId(null);
      }
    }
  };

  // Code Snippet insert helper callback from Documentation
  const handleInsertSnippet = (markup: string, script: string) => {
    if (!activeTabId) {
      logMessage('No active editable tab to apply code injection.');
      return;
    }
    const activeTab = openTabs.find(t => t.id === activeTabId);
    if (!activeTab || activeTab.type === 'markdown') {
      logMessage('Please select an SML or JS file inside the file explorer to insert snippets.');
      return;
    }

    setOpenTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, isTransient: false } : t));

    setWorkspaceApps(prevApps => 
      prevApps.map(app => {
        if (app.id !== activeTab.appId) return app;
        const targetObj = app.objects[activeTab.objId];
        if (!targetObj) return app;

        return {
          ...app,
          objects: {
            ...app.objects,
            [activeTab.objId]: {
              ...targetObj,
              markup: activeTab.type === 'markup' ? markup : targetObj.markup,
              script: activeTab.type === 'script' ? script : targetObj.script
            }
          }
        };
      })
    );
    logMessage(`Snippet injected directly into ${activeTab.title}! Click compile button to reload virtual hardware.`);
  };

  // Core Compile Routine to register live modifications into OS Launcher
  const handleCompileApps = () => {
    try {
      workspaceApps.forEach(app => {
        VirtualAppEngine.registerApp({
          id: app.id,
          displayName: app.displayName,
          objects: app.objects,
          initialObjectId: app.initialObjectId
        });
      });

      if (hardwareRef.current) {
        const os = hardwareRef.current.getOS();
        VirtualAppEngine.compileVirtualFrames(os);
        os.sound.beep();
        os.showNotification({
          id: 'compile_' + Date.now(),
          header: 'COMPILE ALL OK',
          body: 'All system apps (Messages, Settings) and custom clicks compiled!',
          softKeys: { left: 'OK', right: 'Dismiss' },
          type: 'info',
          priority: 'HIGH',
          timeout: 4000,
          onAction: () => {}
        });
      }

      logMessage('SUCCESS: Compiled and committed all workspace applications to CPU memory.');
      setCommitStatus('success');
      setTimeout(() => setCommitStatus(''), 4000);
    } catch (err: any) {
      logMessage(`COMPILER SYSTEM FAILED: ${err.message}`);
      setCommitStatus('error');
    }
  };

  // Set up save hotkey listener (Ctrl+S) inside Monaco
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleCompileApps();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [workspaceApps]);

  // Action hook to add a screen definition to an App
  const handleAddScreen = (appId: string) => {
    const screenNameInput = prompt("Enter new Screen identifier name (e.g. TONE_CONFIG):");
    if (!screenNameInput) return;
    const cleanId = screenNameInput.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    if (!cleanId) return;

    setWorkspaceApps(prev => 
      prev.map(app => {
        if (app.id !== appId) return app;
        if (app.objects[cleanId]) {
          alert('A screen with that name already exists under this app.');
          return app;
        }

        const newObj: WorkspaceObject = {
          id: cleanId,
          markup: `<box direction="COLUMN" width="128" height="128" color="bg" justify="CENTER" align="CENTER">\n  <text color="white" weight="bold">SCREEN ${cleanId}</text>\n</box>`,
          script: `app.onEnter = function() {\n  app.setSoftKeys('', 'Back');\n};`
        };

        logMessage(`Added new screen "${cleanId}" successfully into App ${appId}.`);
        return {
          ...app,
          objects: {
            ...app.objects,
            [cleanId]: newObj
          }
        };
      })
    );
  };

  // Action hook to delete a screen
  const handleDeleteScreen = (appId: string, objId: string) => {
    if (!confirm(`Are you sure you want to remove the screen node "${objId}" from ${appId}?`)) return;

    setWorkspaceApps(prev => 
      prev.map(app => {
        if (app.id !== appId) return app;
        const updatedObjects = { ...app.objects };
        delete updatedObjects[objId];

        // Close associated active tabs
        setOpenTabs(open => open.filter(t => !(t.appId === appId && t.objId === objId)));
        logMessage(`Deleted screen "${objId}" from App ${appId}. Compile to lock CPU registers.`);

        return {
          ...app,
          objects: updatedObjects
        };
      })
    );
  };

  // Action hook to create a brand design custom application
  const handleAddCustomApp = () => {
    const appNameInput = prompt("Enter a unique developer identifier for your App (e.g. SNAKE):");
    if (!appNameInput) return;
    const cleanAppId = appNameInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleanAppId) return;

    if (workspaceApps.some(a => a.id === cleanAppId)) {
      alert('This application ID is already deployed.');
      return;
    }

    const newApp: WorkspaceApp = {
      id: cleanAppId,
      displayName: appNameInput.trim(),
      initialObjectId: 'main',
      objects: {
        main: {
          id: 'main',
          markup: `<box direction="COLUMN" width="128" height="128" backgroundColor="#0b0f19" padding="4" align="CENTER">\n  <text color="active" weight="bold">Welcome to ${cleanAppId}</text>\n</box>`,
          script: `app.onEnter = function() {\n  app.setSoftKeys('', 'Exit');\n};\napp.onKey = function(key) {\n  if (key === 'SOFT_R') {\n    app.exit();\n    return true;\n  }\n  return false;\n};`
        }
      }
    };

    setWorkspaceApps(prev => [...prev, newApp]);
    logMessage(`Provisioned fully functional application runtime folder "${cleanAppId}". Add files and compilation components!`);
  };

  // Handle dynamic down/up state for retro key holds (e.g. END key boot hold)
  const handleDeviceKeyDown = (key: string) => {
    if (!powerOn && key !== 'END') return;
    if (hardwareRef.current) {
      hardwareRef.current.getInputManager().pressKey(key as any);
    }
  };

  const handleDeviceKeyUp = (key: string) => {
    if (hardwareRef.current) {
      hardwareRef.current.getInputManager().releaseKey(key as any);
    }
  };

  // Send hardware keypress interaction directly to running emulator shell
  const sendDeviceKey = (key: string) => {
    if (!powerOn && key !== 'END') return;
    if (hardwareRef.current) {
      hardwareRef.current.getInputManager().sendKey(key as any);
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#e6e8f4] text-[#1e1e24] antialiased font-sans">
      
      {/* 1. IDE Interface Container */}
      <div className="flex-1 flex flex-col h-full overflow-hidden animate-fade-in">
        
        {/* Dynamic Workspace Toolbar */}
        <div className="h-10 border-b border-[#a2a6b9] bg-[#d4d7e6] px-4 flex items-center justify-between shrink-0 select-none">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 p-0.5 px-2 bg-white text-[#00569d] border border-[#a2a6b9] rounded-none text-xs font-mono font-bold">
              <span className="h-2 w-2 bg-emerald-600 inline-block" />
              PORT: 3000 LIVE
            </div>
            <h1 className="text-xs font-bold text-[#1c2233] font-sans hidden sm:block">
              Afterthought A200 Custom ROM Compiler - Active Session
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Compile Actions */}
            <button
              onClick={handleCompileApps}
              className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-[#ffe7a2] text-stone-930 border border-[#a2a6b9] font-sans text-[11px] font-bold rounded-none transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <RefreshCw size={11} className="animate-spin-slow text-[#00569d]" />
              <span>Compile ROM (Ctrl+S)</span>
            </button>

            {/* Quick Diagnostic Power loop */}
            <button
              onClick={() => {
                setPowerOn(!powerOn);
                logMessage(`Emulated device hardware key POWER triggered: ${!powerOn ? 'ON' : 'OFF'}`);
              }}
              className={`p-1 px-1.5 border rounded-none transition-all cursor-pointer ${
                powerOn 
                  ? 'border-[#00569d] bg-[#ffe7a2] text-black font-semibold' 
                  : 'border-[#a2a6b9] bg-white text-stone-500 hover:bg-[#ffe7a2]'
              }`}
            >
              <Power size={11} />
            </button>
          </div>
        </div>

        {/* Core Editor & Sidebar split panel */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* File explorer side navigation */}
          <div className="w-[240px] h-full shrink-0 flex flex-col overflow-hidden select-none">
            <FileExplorer
              apps={workspaceApps}
              activeTabId={activeTabId}
              onFileSelect={handleFileSelect}
              onAddScreen={handleAddScreen}
              onDeleteScreen={handleDeleteScreen}
              onAddApp={handleAddCustomApp}
            />
          </div>

          {/* Core Monaco and rendered Tabs space */}
          <div className="flex-1 flex flex-col h-full bg-white overflow-hidden border-r border-[#a2a6b9]">
            
            {/* Visual VS Tab Bar Layout */}
            <div className="h-7 bg-[#d4d7e6] border-b border-[#a2a6b9] flex items-center overflow-x-auto select-none shrink-0 no-scrollbar">
              {openTabs.map(tab => {
                const isActive = activeTabId === tab.id;
                const isBeingDragged = draggedTabId === tab.id;
                return (
                  <div
                    key={tab.id}
                    onClick={() => setActiveTabId(tab.id)}
                    onDoubleClick={() => handleTabHeaderDoubleClick(tab.id)}
                    draggable={true}
                    onDragStart={(e) => handleDragStart(e, tab.id)}
                    onDragOver={(e) => handleDragOver(e, tab.id)}
                    onDrop={(e) => handleDrop(e, tab.id)}
                    onDragEnd={() => setDraggedTabId(null)}
                    className={`group h-full px-3 flex items-center gap-1.5 border-r border-[#a2a6b9] text-[11px] transition-all relative shrink-0 cursor-grab active:cursor-grabbing ${
                      isActive 
                        ? 'bg-white text-black font-bold border-t-2 border-t-[#00569d] border-b border-b-transparent' 
                        : 'bg-[#cbd0e3] text-stone-700 hover:bg-[#ffe7a2] border-b border-b-[#a2a6b9]'
                    } ${isBeingDragged ? 'opacity-40 bg-[#cbd0e3]/50' : ''}`}
                  >
                    {/* File language Icon indicators */}
                    {tab.type === 'markup' && <FileCode size={11} className="text-[#00569d] shrink-0" />}
                    {tab.type === 'script' && <Code size={11} className="text-[#a46000] shrink-0" />}
                    {tab.type === 'markdown' && <BookOpen size={11} className="text-purple-600 shrink-0" />}

                    {/* Header text rendering */}
                    <span className={`text-[11px] font-sans select-none truncate max-w-[120px] ${tab.isTransient ? 'italic' : ''}`}>
                      {tab.title}
                    </span>

                    {/* Tab Header close icon */}
                    <button
                      onClick={(e) => handleCloseTab(tab.id, e)}
                      className="p-0.5 rounded-none hover:bg-[#ffe7a2] text-stone-500 hover:text-black transition-colors cursor-pointer"
                    >
                      <X size={9} />
                    </button>
                  </div>
                );
              })}

              {openTabs.length === 0 && (
                <div className="px-3 text-[10px] text-[#555a6a] font-sans font-medium">
                  No active ROM buffers loaded. Double-click files in Solution Explorer to load editors.
                </div>
              )}
            </div>

            {/* Editor Workspace pane */}
            <div className="flex-1 relative overflow-hidden bg-white">
              {activeTabId ? (
                (() => {
                  const activeTab = openTabs.find(t => t.id === activeTabId);
                  
                  if (activeTab?.type === 'markdown') {
                    // Open gorgeous documentation page inline as editable tab
                    return <DocsTab onInsertSnippet={handleInsertSnippet} />;
                  }

                  const codeVal = getActiveTabCode();
                  const mapLanguage = activeTab?.type === 'markup' ? 'html' : 'javascript';

                  return (
                    <Editor
                      height="100%"
                      theme="vs"
                      language={mapLanguage}
                      value={codeVal}
                      onChange={handleEditorChange}
                      onMount={(editor, monaco) => {
                        monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
                          target: monaco.languages.typescript.ScriptTarget.ES2015,
                          allowNonTsExtensions: true,
                        });
                        monaco.languages.typescript.javascriptDefaults.addExtraLib(`
interface VirtualElement {
  text: string;
  setAttribute(name: string, value: string | number | boolean): void;
  getAttribute(name: string): string;
}

interface VirtualDocument {
  getElementById(id: string): VirtualElement | null;
}

interface Message {
  from: string;
  text: string;
  time: string;
  read: boolean;
}

interface SystemBridge {
  dialedNumber: string;
  smsCountdown: number;
  triggerSMS(): void;
  getInbox(): Array<Message>;
  getOutbox(): Array<Message>;
  addSentMessage(msg: { to: string; text: string; time: string; read: boolean }): void;
  decrementUnread(): void;
  showNotification(header: string, body: string, type?: 'info' | 'error' | 'call' | 'message'): void;
  showPromptNotification(header: string, body: string, leftLabel: string, rightLabel: string, type?: 'info' | 'error' | 'call' | 'message', priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT', onAction?: (btn: 'left' | 'right') => void): void;
  resetSettings(): void;
  clearInbox(): void;
  clearOutbox(): void;
  receiveMessage(): void;
  systemReset(): void;
  openMainMenu(): void;
}

interface SoundBridge {
  beep(): void;
  error(): void;
  playSequence(sequence: any): void;
}

interface SettingsBridge {
  get(key: string): any;
  set(key: string, value: any): void;
}

interface AppBridge {
  state: any;
  onKey: ((key: string) => boolean) | null;
  onRender: (() => void) | null;
  onEnter: ((extra?: any) => void) | null;
  onLeave: (() => void) | null;
  document: VirtualDocument;
  system: SystemBridge;
  sound: SoundBridge;
  settings: SettingsBridge;
  switchObject(targetObjId: string, extraData?: any): void;
  setSML(newMarkup: string): void;
  setSoftKeys(left: string, right: string): void;
  exit(): void;
}

declare let app: AppBridge;
declare let document: VirtualDocument;
declare let system: SystemBridge;
declare let sound: SoundBridge;
declare let settings: SettingsBridge;
                        `, 'ts:sml-bridge-api.d.ts');
                      }}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 12,
                        fontFamily: 'monospace',
                        lineHeight: 18,
                        wordWrap: 'on',
                        automaticLayout: true,
                        scrollbar: {
                          vertical: 'visible',
                          horizontal: 'visible'
                        }
                      }}
                    />
                  );
                })()
              ) : (
                /* Static Welcome Empty Screen */
                <div className="h-full w-full flex flex-col justify-center items-center bg-[#f0f2f7] p-6 text-center select-none border-b border-[#a2a6b9]">
                  <div className="p-3 bg-white text-[#00569d] border border-[#a2a6b9] rounded-none mb-3 shrink-0 shadow-xs">
                    <Smartphone size={24} />
                  </div>
                  <h3 className="text-stone-900 font-sans font-bold text-xs mb-1">
                    Samsoft ROM compiler ready for deployment
                  </h3>
                  <p className="text-[11px] text-[#555a6a] max-w-sm leading-relaxed mb-4">
                    Double-click files in Solution Explorer tree to load permanent editor screens, or launch documentation.
                  </p>

                  <div className="flex flex-col gap-1 w-full max-w-xs text-left bg-white p-3 border border-[#a2a6b9] rounded-none font-mono text-[10.5px]">
                    <div className="flex justify-between border-b border-stone-250 pb-1"><span className="text-stone-500">Run code compile & sync</span><span className="text-[#00569d] font-bold">Ctrl + S</span></div>
                    <div className="flex justify-between border-b border-stone-250 py-1"><span className="text-stone-500">Add custom applications</span><span className="text-[#00569d] font-bold">Workspace top icon</span></div>
                    <div className="flex justify-between pt-1"><span className="text-stone-500">Trigger system diagnostic</span><span className="text-[#00569d] font-bold">Hardware click panel</span></div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Integrated Output Console - Visual Studio 2010 Light styling */}
            <div className="h-32 bg-white border-t border-[#a2a6b9] flex flex-col overflow-hidden shrink-0">
              <div className="h-6 border-b border-[#a2a6b9] bg-[#e2e4ef] px-3 flex items-center justify-between text-[9px] font-sans font-bold text-stone-700 shrink-0 select-none">
                <div className="flex items-center gap-1 text-[#00569d]">
                  <Terminal size={11} />
                  <span>OUTPUT WINDOW - ROM TRACE LOGS</span>
                </div>
                <span>AUTO-WATCH: ON</span>
              </div>
              <div className="flex-1 overflow-y-auto p-2 font-mono text-[10px] leading-relaxed text-[#101010] flex flex-col select-text no-scrollbar">
                {terminalLogs.map((log, i) => (
                  <div key={i} className="hover:bg-[#ffe7a2] px-1 transition-colors py-0.5 truncate border-l border-[#00569d]">
                    {log}
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* 2. Interactive Pixel-Perfect Physical Hardware Simulator Container */}
      <PhoneSimulator
        canvasRef={canvasRef}
        powerOn={powerOn}
        sendDeviceKey={sendDeviceKey}
        activeFrameName={activeFrameName}
        onDeviceKeyDown={handleDeviceKeyDown}
        onDeviceKeyUp={handleDeviceKeyUp}
      />

    </div>
  );
}
