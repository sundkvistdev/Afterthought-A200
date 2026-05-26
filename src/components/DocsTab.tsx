/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, Copy, Check, FileCode, Play, Terminal, HelpCircle, Sparkles, BookOpen } from 'lucide-react';

interface DocsTabProps {
  onInsertSnippet: (markup: string, script: string) => void;
}

export function DocsTab({ onInsertSnippet }: DocsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const sections = [
    {
      category: 'SML MARKUP TAGS',
      title: '1. <box> Layout Container',
      desc: 'The fundamental block for rendering, alignments, borders, and margins.',
      attrs: [
        { name: 'direction', desc: '"ROW" | "COLUMN" sequence path.', val: 'ROW' },
        { name: 'width / height', desc: 'Sizing in pixels (e.g. "128") or percentage ("100%").', val: '100%' },
        { name: 'backgroundColor', desc: 'Any HEX/CSS color or name like "active", "bg".', val: '#0d1117' },
        { name: 'padding / margin', desc: 'Border bounds layout spacer values (e.g. "4").', val: '4' },
        { name: 'align / justify', desc: 'Alignment modes: START | CENTER | END | STRETCH.', val: 'CENTER' },
        { name: 'radius', desc: 'Rounded physical corner borders (e.g. "6").', val: '6' }
      ],
      markup: `<box direction="COLUMN" backgroundColor="#0b0f19" padding="4" justify="CENTER" align="CENTER">\n  <text color="active" weight="bold">BOX ROOT</text>\n</box>`,
      script: `app.onEnter = function() {\n  app.setSoftKeys('Ok', 'Back');\n};`
    },
    {
      category: 'SML MARKUP TAGS',
      title: '2. <text> Font Rasterizer',
      desc: 'Draws text strings onto the LCD frame with custom weights, spacing, and styles.',
      attrs: [
        { name: 'color', desc: 'HEX value, of standard OS terms ("white", "text", "active", "error").', val: 'white' },
        { name: 'size', desc: 'Choices: "tiny" (8px), "small" (9px), "normal" (10px), "medium" (11px), "large" (12px), "xlarge" (20px).', val: 'normal' },
        { name: 'weight', desc: 'Use "bold" for heavy stroke display weights.', val: 'bold' },
        { name: 'wrap', desc: 'Word wrap overflow modes: "word" | "ellipsis" | "none".', val: 'word' }
      ],
      markup: `<text color="active" size="large" weight="bold" wrap="word">This is bold wrapped string text</text>`,
      script: ''
    },
    {
      category: 'SML MARKUP TAGS',
      title: '3. <icon> Monolithic Glyphs',
      desc: 'Injects high-quality sharp vector line icons into box frames.',
      attrs: [
        { name: 'name', desc: 'Keys: "MESSAGE_SQUARE", "SETTINGS", "PHONE", "BATTERY", "LOCK", "LOCK_OPEN", "USER", "VOLUME_2", "VOLUME_X".', val: 'SETTINGS' },
        { name: 'size', desc: 'Dimension boundary in pixels (defaults to "10").', val: '12' },
        { name: 'color', desc: 'Acoustic waveform accent highlight color.', val: 'active' }
      ],
      markup: `<icon name="MESSAGE_SQUARE" size="12" color="active" />`,
      script: ''
    },
    {
      category: 'SML MARKUP TAGS',
      title: '4. <rect> Area Element',
      desc: 'Renders a solid divider line, background bar, or pixel spacing node.',
      attrs: [
        { name: 'width / height', desc: 'Explicit dimension offsets.', val: '100' },
        { name: 'color', desc: 'Render paint solid fill.', val: 'active' },
        { name: 'radius', desc: 'Border curvature curves.', val: '2' }
      ],
      markup: `<rect width="110" height="2" color="active" radius="1" />`,
      script: ''
    },
    {
      category: 'JS CONTROLLER API',
      title: '1. app (Application Context)',
      desc: 'The live running context for managing screen switching, soft-keys, and event handlers.',
      apis: [
        { name: 'app.state', desc: 'Transient key-value state store.' },
        { name: 'app.switchObject(id, stateObj)', desc: 'Switches the screen index, passing arguments.' },
        { name: 'app.setSML(markup)', desc: 'Reparses and updates the screen layout live.' },
        { name: 'app.setSoftKeys(left, right)', desc: 'Registers the two bottom contextual buttons.' },
        { name: 'app.exit()', desc: 'Exits back to the main system launching dashboard' }
      ],
      markup: `<box direction="COLUMN" backgroundColor="bg" justify="CENTER" align="CENTER">\n  <text id="cnt">0</text>\n</box>`,
      script: `let clickCount = 0;\napp.onEnter = function() {\n  app.setSoftKeys('Click', 'Exit');\n};\napp.onKey = function(key) {\n  if (key === 'SOFT_L') {\n    clickCount++;\n    sound.beep();\n    const el = document.getElementById('cnt');\n    if (el) el.text = String(clickCount);\n    return true;\n  }\n  if (key === 'SOFT_R') {\n    app.exit();\n    return true;\n  }\n  return false;\n};`
    },
    {
      category: 'JS CONTROLLER API',
      title: '2. document (Virtual DOM Accessor)',
      desc: 'Accesses active DOM objects in the SML live frame.',
      apis: [
        { name: 'document.getElementById(id)', desc: 'Fetches the screen element node by unique id matching.' },
        { name: 'el.text = "value"', desc: 'Sets text content dynamically.' },
        { name: 'el.setAttribute(attr, val)', desc: 'Sets layout attributes dynamically (e.g. background color, radius, width).' }
      ],
      markup: `<text id="clock-txt" color="white" size="large">12:00</text>`,
      script: `app.onRender = function() {\n  const date = new Date();\n  const time = date.toLocaleTimeString();\n  const el = document.getElementById('clock-txt');\n  if (el) el.text = time;\n};`
    },
    {
      category: 'JS CONTROLLER API',
      title: '3. sound & system Integration',
      desc: 'Integrates with device hardware buzzers and phone services.',
      apis: [
        { name: 'sound.beep()', desc: 'Emits a standard high beep alert sound.' },
        { name: 'sound.error()', desc: 'Emits a lower tone error buzzer.' },
        { name: 'system.getInbox()', desc: 'Retrieves inbox message arrays.' },
        { name: 'system.addSentMessage({to, text})', desc: 'Pushes custom message into outbound database.' },
        { name: 'system.showNotification(h, b, type)', desc: 'Instantly draws an OS notification box.' }
      ],
      markup: `<box padding="6"><text>Trigger Alarm Event</text></box>`,
      script: `app.onEnter = function() {\n  app.setSoftKeys('Alarms', 'Back');\n};\napp.onKey = function(key) {\n  if (key === 'SOFT_L') {\n    sound.beep();\n    system.showNotification('ALERT', 'Alarm triggered', 'info');\n    return true;\n  }\n  return false;\n};`
    }
  ];

  const filteredSections = sections.filter(sec => 
    sec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sec.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sec.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (sec.attrs && sec.attrs.some(a => a.name.toLowerCase().includes(searchQuery.toLowerCase()))) ||
    (sec.apis && sec.apis.some(a => a.name.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  return (
    <div className="w-full h-full bg-[#f8f9fa] text-[#1e1e24] flex flex-col overflow-hidden select-text">
      
      {/* Search and Title Panel */}
      <div className="p-4 border-b border-[#a2a6b9] bg-[#e2e4ef] shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="text-[#00569d]" />
            <span className="text-sm font-bold font-sans tracking-tight text-[#1c2233] flex items-center gap-2">
              SML Developer Guide
              <span className="text-[9px] font-mono py-0.5 px-1.5 bg-[#00569d]/10 text-[#00569d] border border-[#00569d]/20 rounded-none font-bold">
                API v2.4
              </span>
            </span>
          </div>
          <div className="text-[10px] text-stone-600 font-sans flex items-center gap-1">
            <Sparkles size={11} className="text-amber-600" />
            Live Preview Interactive Editor Context
          </div>
        </div>

        <p className="text-xs text-stone-600 max-w-3xl mb-3 leading-relaxed">
          Welcome to the Samsoft Developer Environment. This guide explains the SML (Samsoft Markup Language) declarative UI syntax. Select fragments to insert them into your open editor template screens.
        </p>

        <div className="relative">
          <input
            type="text"
            placeholder="Search API features, attributes, sound, app context..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full max-w-xl bg-white border border-[#a2a6b9] rounded-none pl-9 pr-3 py-1 text-xs text-[#1e1e24] focus:outline-hidden focus:border-[#00569d] font-mono"
          />
          <Search size={14} className="absolute left-3 top-2 text-stone-500" />
        </div>
      </div>

      {/* Structured Sections Scroll */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 no-scrollbar">
        {filteredSections.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 bg-white rounded-none border border-[#a2a6b9] text-center">
            <HelpCircle size={28} className="text-stone-400 mb-1" />
            <span className="text-xs font-semibold text-stone-600">No API indices matched your query</span>
            <span className="text-[11px] text-stone-500 font-mono mt-1">Try searching simple words like "box", "text", "beep", or "render"</span>
          </div>
        ) : (
          filteredSections.map((sec, index) => (
            <div key={index} className="flex flex-col gap-2.5 border border-[#c1c5d6] bg-white rounded-none p-4 hover:border-[#1c2233] transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[8.5px] font-mono font-bold text-stone-500 block uppercase">
                    {sec.category}
                  </span>
                  <h3 className="text-xs font-bold text-[#1c2233] font-sans">{sec.title}</h3>
                </div>
                {sec.markup && (
                  <button
                    onClick={() => onInsertSnippet(sec.markup, sec.script)}
                    className="p-1 px-2.5 bg-[#e2e4ef] hover:bg-[#ffe7a2] text-[#1c2233] hover:text-black border border-[#a2a6b9] uppercase font-mono text-[9px] font-bold rounded-none transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Play size={8} />
                    <span>Merge into workspace</span>
                  </button>
                )}
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">{sec.desc}</p>

              {/* Tag Attributes table */}
              {sec.attrs && (
                <div className="bg-[#f8f9fa] rounded-none border border-[#a2a6b9] overflow-hidden">
                  <div className="grid grid-cols-3 p-1 px-2 bg-[#e2e4ef] border-b border-[#a2a6b9] text-[9.5px] font-mono font-bold text-stone-600">
                    <span>Attribute</span>
                    <span>Description</span>
                    <span>Example</span>
                  </div>
                  <div className="divide-y divide-[#e2e4ef] flex flex-col">
                    {sec.attrs.map((at, idx) => (
                      <div key={idx} className="grid grid-cols-3 p-1.5 px-2 text-[10.5px] font-mono">
                        <span className="text-[#00569d] font-bold">{at.name}</span>
                        <span className="text-stone-600">{at.desc}</span>
                        <span className="text-[#a46000] font-sans truncate">{at.val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* JS APIs table */}
              {sec.apis && (
                <div className="bg-[#f8f9fa] rounded-none border border-[#a2a6b9] overflow-hidden">
                  <div className="grid grid-cols-2 p-1 px-2 bg-[#e2e4ef] border-b border-[#a2a6b9] text-[9.5px] font-mono font-bold text-stone-600">
                    <span>Method signature</span>
                    <span>System Description</span>
                  </div>
                  <div className="divide-y divide-[#e2e4ef] flex flex-col">
                    {sec.apis.map((api, idx) => (
                      <div key={idx} className="grid grid-cols-2 p-1.5 px-2 text-[10.5px] font-mono">
                        <span className="text-[#00569d] font-semibold">{api.name}</span>
                        <span className="text-stone-600 font-sans">{api.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Snippet Block Previews */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-0.5 text-[10px]">
                {sec.markup && (
                  <div className="flex flex-col bg-[#f0f2f7] rounded-none border border-[#a2a6b9] overflow-hidden">
                    <div className="px-2 py-1 bg-[#e2e4ef] border-b border-[#a2a6b9] flex justify-between items-center text-[9px] font-mono font-bold text-stone-600">
                      <div className="flex items-center gap-1">
                        <FileCode size={11} className="text-[#00569d]" />
                        <span>SML Markup Frame</span>
                      </div>
                      <button 
                        onClick={() => handleCopy(sec.markup, 'markup_' + index)}
                        className="hover:text-black transition-colors p-0.5"
                      >
                        {copiedId === 'markup_' + index ? <Check size={11} className="text-emerald-600 font-bold" /> : <Copy size={11} />}
                      </button>
                    </div>
                    <pre className="p-2 font-mono text-[#00569d] overflow-x-auto leading-normal">{sec.markup}</pre>
                  </div>
                )}

                {sec.script && (
                  <div className="flex flex-col bg-[#f0f2f7] rounded-none border border-[#a2a6b9] overflow-hidden">
                    <div className="px-2 py-1 bg-[#e2e4ef] border-b border-[#a2a6b9] flex justify-between items-center text-[9px] font-mono font-bold text-stone-600">
                      <div className="flex items-center gap-1">
                        <Terminal size={11} className="text-[#a46000]" />
                        <span>JS Controller script</span>
                      </div>
                      <button 
                        onClick={() => handleCopy(sec.script, 'script_' + index)}
                        className="hover:text-black transition-colors p-0.5"
                      >
                        {copiedId === 'script_' + index ? <Check size={11} className="text-emerald-600 font-bold" /> : <Copy size={11} />}
                      </button>
                    </div>
                    <pre className="p-2 font-mono text-[#a46000] overflow-x-auto leading-normal">{sec.script}</pre>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
