/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Renderer } from './Renderer';
import { MarkupEngine, MarkupNode } from './MarkupEngine';
import { FrameState, Message } from './types';

export interface VirtualObject {
  id: string;
  markup: string;
  script: string;
}

export interface VirtualApp {
  id: string;
  displayName: string;
  objects: Record<string, VirtualObject>;
  initialObjectId: string;
}

// Global interface for standard virtual nodes exposed to proxy
export class VirtualNode {
  constructor(public rawNode: MarkupNode, private onUpdate: () => void) {}

  getAttribute(name: string): string | undefined {
    return this.rawNode.attrs[name.toLowerCase()];
  }

  setAttribute(name: string, value: string) {
    this.rawNode.attrs[name.toLowerCase()] = String(value);
    this.onUpdate();
  }

  get text(): string {
    return this.rawNode.text;
  }

  set text(val: string) {
    this.rawNode.text = String(val);
    this.onUpdate();
  }

  setText(val: string) {
    this.text = val;
  }
}

export class VirtualDocument {
  constructor(private ast: MarkupNode, private onUpdate: () => void) {}

  getElementById(id: string): VirtualNode | null {
    const findNode = (node: MarkupNode): MarkupNode | null => {
      if (node.attrs['id'] === id) return node;
      for (const child of node.children) {
        const found = findNode(child);
        if (found) return found;
      }
      return null;
    };
    const node = findNode(this.ast);
    return node ? new VirtualNode(node, this.onUpdate) : null;
  }
}

export class VirtualAppEngine {
  private static apps: Record<string, VirtualApp> = {};
  public static activeSessions: Record<string, {
    appId: string;
    objId: string;
    ast: MarkupNode;
    state: Record<string, any>;
    appBridge: any;
    doc: VirtualDocument;
  }> = {};

  /**
   * Register a virtual app with the system
   */
  public static registerApp(app: VirtualApp) {
    this.apps[app.id] = app;
  }

  public static getApps(): Record<string, VirtualApp> {
    return this.apps;
  }

  public static getApp(id: string): VirtualApp | undefined {
    return this.apps[id];
  }

  /**
   * Initialize a frame session when entering a virtual frame view
   */
  public static enterFrame(frameId: string, state: FrameState, os: any) {
    const parts = frameId.split('__');
    if (parts.length < 3) return;
    const appId = parts[1];
    const objId = parts[2];

    const app = this.apps[appId];
    if (!app) return;

    const obj = app.objects[objId];
    if (!obj) return;

    // Preserve local state if we had it, or create a new execution context
    const runState = state.data?.state || {};
    
    // Parse markup SML to create our visual node tree
    const ast = MarkupEngine.parseMarkup(obj.markup, runState);
    
    // Create the virtual custom live DOM
    const doc = new VirtualDocument(ast, () => {
      os.debugForceRender();
    });

    const activeSoftKeys = { left: 'Select', right: 'Back' };

    // System Bridge API context
    const systemBridge = {
      get dialedNumber() { return os.dialedNumber; },
      set dialedNumber(val: string) { os.dialedNumber = val; os.debugForceRender(); },
      get smsCountdown() { return os.smsCountdown; },
      set smsCountdown(val: number) { os.smsCountdown = val; os.debugForceRender(); },
      triggerSMS: () => os.triggerSMS(),
      getInbox: () => os.getInbox(),
      getOutbox: () => os.getOutbox(),
      addSentMessage: (msg: any) => os.addSentMessage(msg),
      decrementUnread: () => os.decrementUnread(),
      showNotification: (header: string, body: string, type: 'info' | 'error' | 'call' | 'message' = 'info') => {
        os.showNotification({
          id: 'virt_note_' + Date.now(),
          header,
          body,
          softKeys: { left: 'OK', right: 'Dismiss' },
          type,
          priority: 'NORMAL',
          timeout: 4000,
          onAction: () => {}
        });
      },
      showPromptNotification: (header: string, body: string, leftLabel: string, rightLabel: string, type: 'info' | 'error' | 'call' | 'message' = 'info', priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' = 'NORMAL', onAction?: (btn: 'left' | 'right') => void) => {
        os.showNotification({
          id: 'virt_prompt_' + Date.now(),
          header,
          body,
          softKeys: { left: leftLabel, right: rightLabel },
          type,
          priority,
          timeout: 5000,
          onAction: (btn: 'left' | 'right') => {
            if (onAction) onAction(btn);
          }
        });
      },
      resetSettings: () => { os.settings.reset(); os.debugForceRender(); },
      clearInbox: () => { os.clearInbox(); os.debugForceRender(); },
      clearOutbox: () => { os.clearOutbox(); os.debugForceRender(); },
      receiveMessage: () => { os.receiveMessage(); os.debugForceRender(); },
      systemReset: () => { os.debugSystemReset(); os.debugForceRender(); },
      openMainMenu: () => { os.pushFrame('MAIN_MENU'); }
    };

    const soundBridge = {
      beep: () => os.sound.beep(),
      error: () => os.sound.error(),
      playSequence: (sequence: any) => os.sound.playSequence(sequence)
    };

    const settingsBridge = {
      get: (key: string) => os.settings.get(key),
      set: (key: string, value: any) => os.settings.set(key, value)
    };

    // Establish the sandboxed interactive JS API
    const appBridge = {
      state: runState,
      onKey: null as any,
      onRender: null as any,
      onEnter: null as any,
      onLeave: null as any,
      document: doc,
      system: systemBridge,
      sound: soundBridge,
      settings: settingsBridge,
      
      switchObject: (targetObjId: string, extraData: any = {}) => {
        // Construct the targeted Frame registry identifier
        const targetFrameId = `VIRT__${appId}__${targetObjId}`;
        os.pushFrame(targetFrameId, { 
          state: { ...runState, ...extraData } 
        });
      },

      setSML: (newMarkup: string) => {
        // Replace current SML design dynamically and reparse AST in place
        const newAst = MarkupEngine.parseMarkup(newMarkup, runState);
        // Mutate existing active ast wrapper structure
        ast.tag = newAst.tag;
        ast.attrs = newAst.attrs;
        ast.text = newAst.text;
        ast.children = newAst.children;
        os.debugForceRender();
      },

      setSoftKeys: (left: string, right: string) => {
        activeSoftKeys.left = left;
        activeSoftKeys.right = right;
        os.debugForceRender();
      },

      exit: () => {
        os.popFrame();
      }
    };

    // Store active context
    this.activeSessions[frameId] = {
      appId,
      objId,
      ast,
      state: runState,
      appBridge,
      doc
    };

    // Evaluate sandboxed script
    try {
      const keys = ['app', 'document', 'system', 'sound', 'settings'];
      const values = [appBridge, doc, systemBridge, soundBridge, settingsBridge];
      const runner = new Function(...keys, `
        try {
          ${obj.script}
        } catch (e) {
          console.error("Virtual App Execution Error in \${appId}:\${objId} script", e);
        }
      `);
      runner.call(appBridge, ...values);
    } catch (err) {
      console.error("Virtual App Compilation Failure in ${appId}:${objId}", err);
    }

    // Call onEnter hook if provided by developer
    if (appBridge.onEnter) {
      try {
        appBridge.onEnter.call(appBridge, state.data);
      } catch (err) {
        console.error("Error running developer's app.onEnter: ", err);
      }
    }

    // Set temporary soft keys configured by virtual script
    const currentFrame = os.frames[frameId];
    if (currentFrame) {
      currentFrame.displayName = objId.toUpperCase().replace('_', ' ');
      currentFrame.softKeys = activeSoftKeys;
    }
  }

  /**
   * Clean up active virtual frame script state on leave
   */
  public static leaveFrame(frameId: string, state: FrameState, os: any) {
    const session = this.activeSessions[frameId];
    if (session && session.appBridge && session.appBridge.onLeave) {
      try {
        session.appBridge.onLeave.call(session.appBridge);
      } catch (e) {
        console.error(e);
      }
    }
    delete this.activeSessions[frameId];
  }

  /**
   * Delegate interactive user keypresses to running sandboxed scripts
   */
  public static handleFrameKey(frameId: string, key: any, os: any): boolean {
    const session = this.activeSessions[frameId];
    if (session && session.appBridge && session.appBridge.onKey) {
      try {
        const handled = session.appBridge.onKey.call(session.appBridge, key);
        if (handled) return true;
      } catch (err) {
        console.error("Error in onKey callback: ", err);
      }
    }
    // Default soft-key pop on SOFT_R
    if (key === 'SOFT_R') {
      os.popFrame();
      return true;
    }
    return false;
  }

  /**
   * Render pass for virtual frames with live AST Nodes
   */
  public static renderFrame(frameId: string, renderer: Renderer, state: FrameState, os: any) {
    const session = this.activeSessions[frameId];
    if (!session) return;

    // Run render hook if registered for animations/clocks
    if (session.appBridge && session.appBridge.onRender) {
      try {
        session.appBridge.onRender.call(session.appBridge);
      } catch (err) {
        console.error("Error in onRender callback: ", err);
      }
    }

    // Re-verify current live soft key updates
    const currentFrame = os.frames[frameId];
    if (currentFrame && session.appBridge) {
      // Sync frame title and soft keys dynamically from state
      currentFrame.displayName = session.objId.toUpperCase().replace('_', ' ');
    }

    try {
      MarkupEngine.renderAST(session.ast, renderer);
    } catch (err) {
      console.error(`Renderer AST Failure in ${frameId}: `, err);
    }
  }

  /**
   * Compile committed configurations into executable OS Frames
   */
  public static compileVirtualFrames(os: any) {
    const framesMap: any = {};
    for (const [appId, app] of Object.entries(this.apps)) {
      for (const [objId, obj] of Object.entries(app.objects)) {
        const frameId = `VIRT__${appId}__${objId}`;
        framesMap[frameId] = {
          id: frameId,
          displayName: objId.toUpperCase(),
          softKeys: { left: 'Select', right: 'Back' },
          onEnter: (st: FrameState, sys: any) => this.enterFrame(frameId, st, sys),
          onLeave: (st: FrameState, sys: any) => this.leaveFrame(frameId, st, sys),
          onKey: (ky: any, sys: any) => this.handleFrameKey(frameId, ky, sys),
          render: (rn: Renderer, st: FrameState, sys: any) => this.renderFrame(frameId, rn, st, sys)
        };
      }
    }
    // Augment frame registry dynamically
    os.frames = {
      ...os.frames,
      ...framesMap
    };
  }
}

// Pre-register Standard Built-in virtual applications
VirtualAppEngine.registerApp({
  id: 'MESSAGES',
  displayName: 'Messages',
  initialObjectId: 'MSG_MENU',
  objects: {
    MSG_MENU: {
      id: 'MSG_MENU',
      markup: `
        <box id="panel" direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">MESSAGES</text>
          </box>
          <box id="it-0" color="active" padding-left="6" padding-top="2" padding-bottom="2"><text color="white" weight="bold">1 Write New</text></box>
          <box id="it-1" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">2 Inbox</text></box>
          <box id="it-2" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">3 Outbox</text></box>
        </box>
      `,
      script: `
        let idx = 0;
        app.onEnter = function() {
          app.setSoftKeys('Select', 'Back');
        };
        app.onKey = function(key) {
          if (key === 'UP') {
            idx = (idx - 1 + 3) % 3;
            sound.beep();
            this.updateMenu();
            return true;
          }
          if (key === 'DOWN') {
            idx = (idx + 1) % 3;
            sound.beep();
            this.updateMenu();
            return true;
          }
          if (key === 'SOFT_L') {
            if (idx === 0) app.switchObject('WRITE_MSG');
            if (idx === 1) app.switchObject('INBOX_VIEW');
            if (idx === 2) app.switchObject('OUTBOX_VIEW');
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          if (key >= '1' && key <= '3') {
            const num = parseInt(key) - 1;
            if (num === 0) app.switchObject('WRITE_MSG');
            if (num === 1) app.switchObject('INBOX_VIEW');
            if (num === 2) app.switchObject('OUTBOX_VIEW');
            return true;
          }
          return false;
        };
        this.updateMenu = function() {
          for (let i = 0; i < 3; i++) {
            const el = document.getElementById('it-' + i);
            if (el) {
              el.setAttribute('color', i === idx ? 'active' : 'transparent');
            }
          }
        };
      `
    },
    WRITE_MSG: {
      id: 'WRITE_MSG',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="4">
          <box direction="COLUMN" flex="1" width="120" color="white" border="active" padding="6">
            <text id="msg-text" size="normal" color="black" wrap="word">_</text>
          </box>
        </box>
      `,
      script: `
        let txt = '';
        app.onEnter = function() {
          app.setSoftKeys('Send', 'Clear');
          txt = '';
          document.getElementById('msg-text').text = '_';
        };
        app.onKey = function(key) {
          if (key === 'SOFT_R') {
            if (txt.length > 0) {
              txt = txt.slice(0, -1);
              document.getElementById('msg-text').text = txt + '_';
            }
            return true;
          }
          if (key === 'SOFT_L') {
            if (txt) {
              system.addSentMessage({ to: 'Outbox', text: txt, time: 'Now', read: true });
              app.exit();
            }
            return true;
          }
          if (!isNaN(Number(key)) || key === '0' || key === '*' || key === '#') {
            txt += key === '0' ? ' ' : key;
            sound.beep();
            document.getElementById('msg-text').text = txt + '_';
            return true;
          }
          return false;
        };
      `
    },
    INBOX_VIEW: {
      id: 'INBOX_VIEW',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">INBOX</text>
          </box>
          <box id="list-container" direction="COLUMN" width="128" flex="1">
          </box>
        </box>
      `,
      script: `
        let selected = 0;
        this.renderInbox = function() {
          const inbox = system.getInbox();
          if (inbox.length === 0) {
            app.setSML('<box direction="COLUMN" width="128" height="128" color="bg" justify="CENTER" align="CENTER"><text>Empty</text></box>');
            app.setSoftKeys('', 'Back');
            return;
          }
          
          let listMarkup = '';
          inbox.forEach((m, idx) => {
            const isSel = idx === selected;
            const prefix = m.read ? '' : '* ';
            const bg = isSel ? 'active' : 'transparent';
            const textCol = isSel ? 'white' : 'text';
            const weight = isSel ? 'bold' : 'normal';
            listMarkup += m.from ? \`
              <box color="\${bg}" padding-left="6" padding-top="2" padding-bottom="2">
                <text color="\${textCol}" weight="\${weight}" size="normal">\${prefix}\${m.from}</text>
              </box>
            \` : '';
          });
          
          app.setSML(\`
            <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
              <box height="16" color="active" align="CENTER" justify="CENTER">
                <text color="white" weight="bold">INBOX</text>
              </box>
              <box direction="COLUMN" width="128">
                \${listMarkup}
              </box>
            </box>
          \`);
          app.setSoftKeys('Read', 'Back');
        };
        
        app.onEnter = function() {
          selected = 0;
          this.renderInbox();
        };
        
        app.onKey = function(key) {
          const inbox = system.getInbox();
          if (inbox.length === 0) {
            if (key === 'SOFT_R') { app.exit(); return true; }
            return false;
          }
          if (key === 'UP') {
            selected = (selected - 1 + inbox.length) % inbox.length;
            sound.beep();
            this.renderInbox();
            return true;
          }
          if (key === 'DOWN') {
            selected = (selected + 1) % inbox.length;
            sound.beep();
            this.renderInbox();
            return true;
          }
          if (key === 'SOFT_L') {
            const msg = inbox[selected];
            if (msg) {
              if (!msg.read) {
                msg.read = true;
                system.decrementUnread();
              }
              app.switchObject('MSG_DETAIL', { message: msg });
            }
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          return false;
        };
      `
    },
    OUTBOX_VIEW: {
      id: 'OUTBOX_VIEW',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">OUTBOX</text>
          </box>
          <box id="list-container" direction="COLUMN" width="128" flex="1">
          </box>
        </box>
      `,
      script: `
        let selected = 0;
        this.renderOutbox = function() {
          const outbox = system.getOutbox();
          if (outbox.length === 0) {
            app.setSML('<box direction="COLUMN" width="128" height="128" color="bg" justify="CENTER" align="CENTER"><text>Empty</text></box>');
            app.setSoftKeys('', 'Back');
            return;
          }
          
          let listMarkup = '';
          outbox.forEach((m, idx) => {
            const isSel = idx === selected;
            const bg = isSel ? 'active' : 'transparent';
            const textCol = isSel ? 'white' : 'text';
            const weight = isSel ? 'bold' : 'normal';
            listMarkup += \`
              <box color="\${bg}" padding-left="6" padding-top="2" padding-bottom="2">
                <text color="\${textCol}" weight="\${weight}" size="normal">\${m.from || 'Me'}</text>
              </box>
            \`;
          });
          
          app.setSML(\`
            <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
              <box height="16" color="active" align="CENTER" justify="CENTER">
                <text color="white" weight="bold">OUTBOX</text>
              </box>
              <box direction="COLUMN" width="128">
                \${listMarkup}
              </box>
            </box>
          \`);
          app.setSoftKeys('View', 'Back');
        };
        
        app.onEnter = function() {
          selected = 0;
          this.renderOutbox();
        };
        
        app.onKey = function(key) {
          const outbox = system.getOutbox();
          if (outbox.length === 0) {
            if (key === 'SOFT_R') { app.exit(); return true; }
            return false;
          }
          if (key === 'UP') {
            selected = (selected - 1 + outbox.length) % outbox.length;
            sound.beep();
            this.renderOutbox();
            return true;
          }
          if (key === 'DOWN') {
            selected = (selected + 1) % outbox.length;
            sound.beep();
            this.renderOutbox();
            return true;
          }
          if (key === 'SOFT_L') {
            const msg = outbox[selected];
            if (msg) {
              app.switchObject('MSG_DETAIL', { message: msg });
            }
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          return false;
        };
      `
    },
    MSG_DETAIL: {
      id: 'MSG_DETAIL',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box direction="ROW" width="128" height="16" padding-left="6" align="CENTER" color="#eaeaea">
            <icon name="USER" size="10" color="active" />
            <text id="from-header" size="small" color="active" weight="bold" margin-left="4">From: Unknown</text>
          </box>
          <box direction="COLUMN" margin="4" width="120" flex="1" color="white" padding="6" border="#dddddd">
            <text id="msg-body" size="normal" color="text" wrap="word" emphasis="italic"></text>
          </box>
        </box>
      `,
      script: `
        app.onEnter = function(extra) {
          app.setSoftKeys('', 'Back');
          const msg = extra && extra.state && extra.state.message;
          if (msg) {
            const h = document.getElementById('from-header');
            if (h) h.text = 'From: ' + (msg.from || 'Me');
            const b = document.getElementById('msg-body');
            if (b) b.text = msg.text;
          }
        };
        app.onKey = function(key) {
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          return false;
        };
      `
    }
  }
});

VirtualAppEngine.registerApp({
  id: 'SETTINGS',
  displayName: 'Settings',
  initialObjectId: 'SET_MENU',
  objects: {
    SET_MENU: {
      id: 'SET_MENU',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">SETTINGS</text>
          </box>
          <box id="it-0" color="active" padding-left="6" padding-top="2" padding-bottom="2"><text color="white" weight="bold">1 Ringtone</text></box>
          <box id="it-1" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">2 SMS Tone</text></box>
          <box id="it-2" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">3 Vibrate</text></box>
          <box id="it-3" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">4 Keypad Beep</text></box>
        </box>
      `,
      script: `
        let idx = 0;
        app.onEnter = function() {
          app.setSoftKeys('Select', 'Back');
        };
        app.onKey = function(key) {
          if (key === 'UP') {
            idx = (idx - 1 + 4) % 4;
            sound.beep();
            this.updateMenu();
            return true;
          }
          if (key === 'DOWN') {
            idx = (idx + 1) % 4;
            sound.beep();
            this.updateMenu();
            return true;
          }
          if (key === 'SOFT_L') {
            if (idx === 0) app.switchObject('TONE_SET');
            if (idx === 1) app.switchObject('SMS_TONE_SET');
            if (idx === 2) app.switchObject('VIBE_SET');
            if (idx === 3) app.switchObject('BEEP_SET');
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          if (key >= '1' && key <= '4') {
            const num = parseInt(key) - 1;
            if (num === 0) app.switchObject('TONE_SET');
            if (num === 1) app.switchObject('SMS_TONE_SET');
            if (num === 2) app.switchObject('VIBE_SET');
            if (num === 3) app.switchObject('BEEP_SET');
            return true;
          }
          return false;
        };
        this.updateMenu = function() {
          for (let i = 0; i < 4; i++) {
            const el = document.getElementById('it-' + i);
            if (el) {
              el.setAttribute('color', i === idx ? 'active' : 'transparent');
            }
          }
        };
      `
    },
    TONE_SET: {
      id: 'TONE_SET',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">RINGTONE</text>
          </box>
          <box id="list-container" direction="COLUMN" width="128">
          </box>
        </box>
      `,
      script: `
        let selected = 0;
        const ringtones = ['Tone 1', 'Tone 2', 'Tone 3', 'Tone 4', 'Tone 5'];
        
        this.renderRingtones = function() {
          selected = settings.get('ringtone_idx') || 0;
          this.drawList();
        };
        
        this.drawList = function() {
          let listMarkup = '';
          ringtones.forEach((tone, idx) => {
            const isSel = idx === selected;
            const bg = isSel ? 'active' : 'transparent';
            const textCol = isSel ? 'white' : 'text';
            const weight = isSel ? 'bold' : 'normal';
            const dot = idx === (settings.get('ringtone_idx') || 0) ? ' \\u25CF' : '';
            listMarkup += \`
              <box color="\${bg}" padding-left="6" padding-top="1" padding-bottom="1">
                <text color="\${textCol}" weight="\${weight}" size="normal">\${tone}\${dot}</text>
              </box>
            \`;
          });
          app.setSML(\`
            <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
              <box height="16" color="active" align="CENTER" justify="CENTER">
                <text color="white" weight="bold">RINGTONE</text>
              </box>
              <box direction="COLUMN" width="128">
                \${listMarkup}
              </box>
            </box>
          \`);
          app.setSoftKeys('Save', 'Back');
        };
        
        app.onEnter = function() {
          this.renderRingtones();
        };
        
        app.onKey = function(key) {
          if (key === 'UP') {
            selected = (selected - 1 + ringtones.length) % ringtones.length;
            sound.beep();
            this.drawList();
            return true;
          }
          if (key === 'DOWN') {
            selected = (selected + 1) % ringtones.length;
            sound.beep();
            this.drawList();
            return true;
          }
          if (key === 'SOFT_L') {
            settings.set('ringtone_idx', selected);
            app.exit();
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          return false;
        };
      `
    },
    SMS_TONE_SET: {
      id: 'SMS_TONE_SET',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">SMS TONE</text>
          </box>
          <box id="list-container" direction="COLUMN" width="128">
          </box>
        </box>
      `,
      script: `
        let selected = 0;
        const tones = ['Tone 1', 'Tone 2', 'Tone 3', 'Tone 4', 'Tone 5'];
        
        this.renderTones = function() {
          selected = settings.get('sms_tone_idx') || 0;
          this.drawList();
        };
        
        this.drawList = function() {
          let listMarkup = '';
          tones.forEach((tone, idx) => {
            const isSel = idx === selected;
            const bg = isSel ? 'active' : 'transparent';
            const textCol = isSel ? 'white' : 'text';
            const weight = isSel ? 'bold' : 'normal';
            const dot = idx === (settings.get('sms_tone_idx') || 0) ? ' \\u25CF' : '';
            listMarkup += \`
              <box color="\${bg}" padding-left="6" padding-top="1" padding-bottom="1">
                <text color="\${textCol}" weight="\${weight}" size="normal">\${tone}\${dot}</text>
              </box>
            \`;
          });
          app.setSML(\`
            <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
              <box height="16" color="active" align="CENTER" justify="CENTER">
                <text color="white" weight="bold">SMS TONE</text>
              </box>
              <box direction="COLUMN" width="128">
                \${listMarkup}
              </box>
            </box>
          \`);
          app.setSoftKeys('Save', 'Back');
        };
        
        app.onEnter = function() {
          this.renderTones();
        };
        
        app.onKey = function(key) {
          if (key === 'UP') {
            selected = (selected - 1 + tones.length) % tones.length;
            sound.beep();
            this.drawList();
            return true;
          }
          if (key === 'DOWN') {
            selected = (selected + 1) % tones.length;
            sound.beep();
            this.drawList();
            return true;
          }
          if (key === 'SOFT_L') {
            settings.set('sms_tone_idx', selected);
            app.exit();
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          return false;
        };
      `
    },
    VIBE_SET: {
      id: 'VIBE_SET',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">VIBRATE</text>
          </box>
          <box id="list-container" direction="COLUMN" width="128">
          </box>
        </box>
      `,
      script: `
        let selected = 0;
        const options = ['Incoming Call', 'New SMS', 'Keypad'];
        
        this.drawList = function() {
          let listMarkup = '';
          const vibrateCall = settings.get('vibrate_call');
          const vibrateSMS = settings.get('vibrate_sms');
          const vibrateKeypad = settings.get('vibrate_keypad');
          
          options.forEach((opt, idx) => {
            const isSel = idx === selected;
            const bg = isSel ? 'active' : 'transparent';
            const textCol = isSel ? 'white' : 'text';
            const weight = isSel ? 'bold' : 'normal';
            
            let checked = false;
            if (idx === 0) checked = vibrateCall;
            if (idx === 1) checked = vibrateSMS;
            if (idx === 2) checked = vibrateKeypad;
            const checkChar = checked ? ' [X]' : ' [ ]';
            
            listMarkup += \`
              <box color="\${bg}" padding-left="6" padding-top="2" padding-bottom="2">
                <text color="\${textCol}" weight="\${weight}" size="normal">\${opt}\${checkChar}</text>
              </box>
            \`;
          });
          app.setSML(\`
            <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
              <box height="16" color="active" align="CENTER" justify="CENTER">
                <text color="white" weight="bold">VIBRATE</text>
              </box>
              <box direction="COLUMN" width="128">
                \${listMarkup}
              </box>
            </box>
          \`);
          app.setSoftKeys('Toggle', 'Back');
        };
        
        app.onEnter = function() {
          selected = 0;
          this.drawList();
        };
        
        app.onKey = function(key) {
          if (key === 'UP') {
            selected = (selected - 1 + options.length) % options.length;
            sound.beep();
            this.drawList();
            return true;
          }
          if (key === 'DOWN') {
            selected = (selected + 1) % options.length;
            sound.beep();
            this.drawList();
            return true;
          }
          if (key === 'SOFT_L') {
            if (selected === 0) settings.set('vibrate_call', !settings.get('vibrate_call'));
            if (selected === 1) settings.set('vibrate_sms', !settings.get('vibrate_sms'));
            if (selected === 2) settings.set('vibrate_keypad', !settings.get('vibrate_keypad'));
            this.drawList();
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          return false;
        };
      `
    },
    BEEP_SET: {
      id: 'BEEP_SET',
      markup: `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">KEYPAD BEEP</text>
          </box>
          <box id="list-container" direction="COLUMN" width="128">
          </box>
        </box>
      `,
      script: `
        let selected = 0;
        const options = ['Off', 'On'];
        
        this.renderBeepSet = function() {
          selected = settings.get('keypad_beep') ? 1 : 0;
          this.drawList();
        };
        
        this.drawList = function() {
          let listMarkup = '';
          const curBeep = settings.get('keypad_beep') ? 1 : 0;
          
          options.forEach((opt, idx) => {
            const isSel = idx === selected;
            const bg = isSel ? 'active' : 'transparent';
            const textCol = isSel ? 'white' : 'text';
            const weight = isSel ? 'bold' : 'normal';
            const dot = idx === curBeep ? ' \\u25CF' : '';
            
            listMarkup += \`
              <box color="\${bg}" padding-left="6" padding-top="2" padding-bottom="2">
                <text color="\${textCol}" weight="\${weight}" size="normal">\text\${opt}\${dot}</text>
              </box>
            \`;
          });
          app.setSML(\`
            <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
              <box height="16" color="active" align="CENTER" justify="CENTER">
                <text color="white" weight="bold">KEYPAD BEEP</text>
              </box>
              <box direction="COLUMN" width="128">
                \${listMarkup}
              </box>
            </box>
          \`);
          app.setSoftKeys('Save', 'Back');
        };
        
        app.onEnter = function() {
          this.renderBeepSet();
        };
        
        app.onKey = function(key) {
          if (key === 'UP') {
            selected = (selected - 1 + 2) % 2;
            sound.beep();
            this.drawList();
            return true;
          }
          if (key === 'DOWN') {
            selected = (selected + 1) % 2;
            sound.beep();
            this.drawList();
            return true;
          }
          if (key === 'SOFT_L') {
            settings.set('keypad_beep', selected === 1);
            app.exit();
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          return false;
        };
      `
    }
  }
});

VirtualAppEngine.registerApp({
  id: 'DIAGNOSTICS',
  displayName: 'Diagnostics',
  initialObjectId: 'DIAG_MENU',
  objects: {
    DIAG_MENU: {
      id: 'DIAG_MENU',
      markup: `
        <box id="panel" direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box height="16" color="active" align="CENTER" justify="CENTER">
            <text color="white" weight="bold">DIAGNOSTICS</text>
          </box>
          <box id="it-0" color="active" padding-left="6" padding-top="2" padding-bottom="2"><text color="white" weight="bold">1 Urgent Alert</text></box>
          <box id="it-1" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">2 Trigger SMS</text></box>
          <box id="it-2" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">3 Reset Settings</text></box>
          <box id="it-3" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">4 Clear Inbox</text></box>
          <box id="it-4" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">5 Clear Outbox</text></box>
          <box id="it-5" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">6 Fill Inbox (5)</text></box>
          <box id="it-6" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">7 Fill Outbox (5)</text></box>
          <box id="it-7" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">8 System Info</text></box>
        </box>
      `,
      script: `
        let idx = 0;
        const total = 8;
        app.onEnter = function() {
          app.setSoftKeys('Select', 'Back');
        };
        app.onKey = function(key) {
          if (key === 'UP') {
            idx = (idx - 1 + total) % total;
            sound.beep();
            this.updateMenu();
            return true;
          }
          if (key === 'DOWN') {
            idx = (idx + 1) % total;
            sound.beep();
            this.updateMenu();
            return true;
          }
          if (key === 'SOFT_L') {
            this.runDiagnosticAction(idx);
            return true;
          }
          if (key === 'SOFT_R') {
            app.exit();
            return true;
          }
          if (key >= '1' && key <= '8') {
            const num = parseInt(key) - 1;
            this.runDiagnosticAction(num);
            return true;
          }
          return false;
        };
        this.updateMenu = function() {
          for (let i = 0; i < total; i++) {
            const el = document.getElementById('it-' + i);
            if (el) {
              el.setAttribute('color', i === idx ? 'active' : 'transparent');
            }
          }
        };
        this.runDiagnosticAction = function(actionIdx) {
          sound.beep();
          if (actionIdx === 0) {
            system.showPromptNotification(
              'SYSTEM ERROR',
              'Urgent crash diagnostic loop simulated. Reboot?',
              'Reboot',
              'Ignore',
              'error',
              'URGENT',
              function(btn) {
                if (btn === 'left') {
                  system.systemReset();
                }
              }
            );
          } else if (actionIdx === 1) {
            system.triggerSMS();
            app.exit();
          } else if (actionIdx === 2) {
            system.resetSettings();
            app.exit();
          } else if (actionIdx === 3) {
            system.clearInbox();
            app.exit();
          } else if (actionIdx === 4) {
            system.clearOutbox();
            app.exit();
          } else if (actionIdx === 5) {
            for (let i = 0; i < 5; i++) {
              system.receiveMessage();
            }
            app.exit();
          } else if (actionIdx === 6) {
            for (let i = 0; i < 5; i++) {
              system.addSentMessage({ to: 'Outbox', text: 'Diagnostic message ' + i, time: 'Now', read: true });
            }
            app.exit();
          } else if (actionIdx === 7) {
            system.showNotification('SYSTEM INFO', 'Samsoft Afterthought A200\\\\nVer: 1.0.4-DEBUG\\\\nSML Engine: Active', 'info');
          }
        };
      `
    }
  }
});
