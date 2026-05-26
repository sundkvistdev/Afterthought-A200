/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface WorkspaceObject {
  id: string; // Screen name (e.g. main, detail, MSG_MENU)
  markup: string;
  script: string;
}

export interface WorkspaceApp {
  id: string; // App ID (e.g. CLICKER, MESSAGES, SETTINGS)
  displayName: string;
  objects: Record<string, WorkspaceObject>;
  initialObjectId: string;
}

export interface IDETab {
  id: string; // e.g. "MESSAGES:MSG_MENU:markup"
  title: string; // e.g. "MSG_MENU.sml"
  isTransient: boolean; // VSCode transient style
  appId: string;
  objId: string;
  type: 'markup' | 'script' | 'markdown';
}

export const INITIAL_WORKSPACE_APPS: WorkspaceApp[] = [
  {
    id: 'CLICKER',
    displayName: 'My Clicker',
    initialObjectId: 'main',
    objects: {
      main: {
        id: 'main',
        markup: `<box direction="COLUMN" backgroundColor="#0a0a0f" padding="4" align="CENTER">
  <box height="20" width="120" justify="CENTER" align="CENTER" margin-bottom="4">
    <text color="active" weight="bold" size="normal">MY CLICKER</text>
  </box>
  <box flex="1" width="120" backgroundColor="#161b22" border="active" justify="CENTER" align="CENTER" direction="COLUMN" radius="6">
    <text id="counter" color="white" weight="bold" size="large">0</text>
    <text color="rgba(255,255,255,0.4)" size="tiny" margin-top="4">PRESS UP KEY</text>
  </box>
</box>`,
        script: `let clicks = 0;

app.onEnter = function() {
  app.setSoftKeys('Details', 'Exit');
  clicks = 0;
};

app.onKey = function(key) {
  if (key === 'UP') {
    clicks++;
    sound.beep();
    const el = document.getElementById('counter');
    if (el) el.text = String(clicks);
    return true;
  }
  if (key === 'SOFT_L') {
    sound.beep();
    app.switchObject('detail', { count: clicks });
    return true;
  }
  if (key === 'SOFT_R') {
    app.exit();
    return true;
  }
  return false;
};`
      },
      detail: {
        id: 'detail',
        markup: `<box direction="COLUMN" backgroundColor="#0d1117" padding="6" align="CENTER" justify="CENTER">
  <text color="active" weight="bold" size="small">SESSION STATS</text>
  <rect width="100" height="1" color="rgba(255,255,255,0.2)" margin-top="4" margin-bottom="6" />
  <text id="stats-text" color="white" wrap="word" align="CENTER" size="normal">Total clicks: 0</text>
</box>`,
        script: `app.onEnter = function(extra) {
  app.setSoftKeys('', 'Back');
  const clicks = (extra && extra.state && extra.state.count) || 0;
  const statsEl = document.getElementById('stats-text');
  if (statsEl) {
    statsEl.text = 'Total clicks: ' + clicks + '\\nNice score!';
  }
};

app.onKey = function(key) {
  if (key === 'SOFT_R') {
    app.exit();
    return true;
  }
  return false;
};`
      }
    }
  },
  {
    id: 'MESSAGES',
    displayName: 'Messages App',
    initialObjectId: 'MSG_MENU',
    objects: {
      MSG_MENU: {
        id: 'MSG_MENU',
        markup: `<box id="panel" direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box height="16" color="active" align="CENTER" justify="CENTER">
    <text color="white" weight="bold">MESSAGES</text>
  </box>
  <box id="it-0" color="active" padding-left="6" padding-top="2" padding-bottom="2"><text color="white" weight="bold">1 Write New</text></box>
  <box id="it-1" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">2 Inbox</text></box>
  <box id="it-2" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">3 Outbox</text></box>
</box>`,
        script: `let idx = 0;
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
};`
      },
      WRITE_MSG: {
        id: 'WRITE_MSG',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="4">
  <box direction="COLUMN" flex="1" width="120" color="white" border="active" padding="6">
    <text id="msg-text" size="normal" color="black" wrap="word">_</text>
  </box>
</box>`,
        script: `let txt = '';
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
};`
      },
      INBOX_VIEW: {
        id: 'INBOX_VIEW',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box height="16" color="active" align="CENTER" justify="CENTER">
    <text color="white" weight="bold">INBOX</text>
  </box>
  <box id="list-container" direction="COLUMN" width="128" flex="1">
  </box>
</box>`,
        script: `let selected = 0;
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
};`
      },
      OUTBOX_VIEW: {
        id: 'OUTBOX_VIEW',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box height="16" color="active" align="CENTER" justify="CENTER">
    <text color="white" weight="bold">OUTBOX</text>
  </box>
  <box id="list-container" direction="COLUMN" width="128" flex="1">
  </box>
</box>`,
        script: `let selected = 0;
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
  \ animate-pulse\`);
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
};`
      },
      MSG_DETAIL: {
        id: 'MSG_DETAIL',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box direction="ROW" width="128" height="16" padding-left="6" align="CENTER" color="#eaeaea">
    <icon name="USER" size="10" color="active" />
    <text id="from-header" size="small" color="active" weight="bold" margin-left="4">From: Unknown</text>
  </box>
  <box direction="COLUMN" margin="4" width="120" flex="1" color="white" padding="6" border="#dddddd">
    <text id="msg-body" size="normal" color="text" wrap="word" emphasis="italic"></text>
  </box>
</box>`,
        script: `app.onEnter = function(extra) {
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
};`
      }
    }
  },
  {
    id: 'SETTINGS',
    displayName: 'Settings App',
    initialObjectId: 'SET_MENU',
    objects: {
      SET_MENU: {
        id: 'SET_MENU',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box height="16" color="active" align="CENTER" justify="CENTER">
    <text color="white" weight="bold">SETTINGS</text>
  </box>
  <box id="it-0" color="active" padding-left="6" padding-top="2" padding-bottom="2"><text color="white" weight="bold">1 Ringtone</text></box>
  <box id="it-1" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">2 SMS Tone</text></box>
  <box id="it-2" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">3 Vibrate</text></box>
  <box id="it-3" padding-left="6" padding-top="2" padding-bottom="2"><text color="text">4 Keypad Beep</text></box>
</box>`,
        script: `let idx = 0;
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
};`
      },
      TONE_SET: {
        id: 'TONE_SET',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box height="16" color="active" align="CENTER" justify="CENTER">
    <text color="white" weight="bold">RINGTONE</text>
  </box>
  <box id="list-container" direction="COLUMN" width="128">
  </box>
</box>`,
        script: `let selected = 0;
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
};`
      },
      SMS_TONE_SET: {
        id: 'SMS_TONE_SET',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box height="16" color="active" align="CENTER" justify="CENTER">
    <text color="white" weight="bold">SMS TONE</text>
  </box>
  <box id="list-container" direction="COLUMN" width="128">
  </box>
</box>`,
        script: `let selected = 0;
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
};`
      },
      VIBE_SET: {
        id: 'VIBE_SET',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box height="16" color="active" align="CENTER" justify="CENTER">
    <text color="white" weight="bold">VIBRATE</text>
  </box>
  <box id="list-container" direction="COLUMN" width="128">
  </box>
</box>`,
        script: `let selected = 0;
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
};`
      },
      BEEP_SET: {
        id: 'BEEP_SET',
        markup: `<box direction="COLUMN" width="128" height="128" color="bg" padding="0">
  <box height="16" color="active" align="CENTER" justify="CENTER">
    <text color="white" weight="bold">KEYPAD BEEP</text>
  </box>
  <box id="list-container" direction="COLUMN" width="128">
  </box>
</box>`,
        script: `let selected = 0;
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
        <text color="\${textCol}" weight="\${weight}" size="normal">\${opt}\${dot}</text>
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
};`
      }
    }
  },
  {
    id: 'DIAGNOSTICS',
    displayName: 'Diagnostics App',
    initialObjectId: 'DIAG_MENU',
    objects: {
      DIAG_MENU: {
        id: 'DIAG_MENU',
        markup: `<box id="panel" direction="COLUMN" width="128" height="128" color="bg" padding="0">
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
</box>`,
        script: `let idx = 0;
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
    system.showNotification('SYSTEM INFO', 'Samsoft Afterthought A200\\nVer: 1.0.4-DEBUG\\nSML Engine: Active', 'info');
  }
};`
      }
    }
  },
  {
    id: 'SYSTEM_CORE',
    displayName: 'System Core',
    initialObjectId: 'HOME',
    objects: {
      HOME: {
        id: 'HOME',
        markup: `<box direction="COLUMN" width="128" height="128" color="#87ceeb" padding="0">
  <box direction="COLUMN" align="CENTER" gap="2" margin-top="20" width="128">
    <text size="tiny" color="rgba(0,0,0,0.5)">Samsoft</text>
    <text id="clk" size="xxlarge" color="black" weight="bold">12:00 PM</text>
  </box>
  <box id="sms-msg" direction="COLUMN" x="0" y="104" width="128" align="CENTER" visibility="GONE">
    <text id="sms-txt" size="small" color="white" weight="bold">SMS IN</text>
  </box>
</box>`,
        script: `app.onEnter = function() {
  app.setSoftKeys('Menu', 'Names');
  this.updateClock();
};
app.onRender = function() {
  this.updateClock();
};
this.updateClock = function() {
  const clkEl = document.getElementById('clk');
  if (clkEl) {
    clkEl.text = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const count = system.smsCountdown;
  const smsEl = document.getElementById('sms-msg');
  const smsTxtEl = document.getElementById('sms-txt');
  if (smsEl && smsTxtEl) {
    if (count > 0) {
      smsTxtEl.text = 'SMS IN: ' + count + 's';
      smsEl.setAttribute('visibility', 'VISIBLE');
    } else {
      smsEl.setAttribute('visibility', 'GONE');
    }
  }
};
app.onKey = function(key) {
  if (key === 'SOFT_L') {
    system.openMainMenu();
    return true;
  }
  if (key === 'SOFT_R') {
    system.showNotification('CONTACTS', 'Names storage is empty in Sim directory.', 'info');
    return true;
  }
  if (key === '1') {
    system.triggerSMS();
    return true;
  }
  if (!isNaN(Number(key))) {
    system.dialedNumber = key;
    app.switchObject('DIALER');
    return true;
  }
  return false;
};`
      },
      DIALER: {
        id: 'DIALER',
        markup: `<box direction="COLUMN" width="128" height="128" color="#87ceeb" padding="0">
  <box direction="COLUMN" x="6" y="14" width="116" height="60" color="white" padding="4" justify="CENTER" align="CENTER" border="active">
    <text id="dial-digits" size="xlarge" color="black" weight="bold" wrap="ellipsis"></text>
  </box>
  <box id="sms-msg2" direction="COLUMN" x="0" y="104" width="128" align="CENTER" visibility="GONE">
    <text id="sms-txt2" size="small" color="white" weight="bold">SMS IN</text>
  </box>
</box>`,
        script: `app.onEnter = function() {
  app.setSoftKeys('Options', 'Clear');
  this.updateDisplay();
};
app.onRender = function() {
  this.updateDisplay();
};
this.updateDisplay = function() {
  const digitsEl = document.getElementById('dial-digits');
  if (digitsEl) {
    digitsEl.text = system.dialedNumber || '';
  }
  if (!system.dialedNumber) {
    app.switchObject('HOME');
    return;
  }
  const count = system.smsCountdown;
  const smsEl = document.getElementById('sms-msg2');
  const smsTxtEl = document.getElementById('sms-txt2');
  if (smsEl && smsTxtEl) {
    if (count > 0) {
      smsTxtEl.text = 'SMS IN: ' + count + 's';
      smsEl.setAttribute('visibility', 'VISIBLE');
    } else {
      smsEl.setAttribute('visibility', 'GONE');
    }
  }
};
app.onKey = function(key) {
  sound.beep();
  if (key === 'SOFT_R') {
    const cur = system.dialedNumber;
    if (cur) {
      system.dialedNumber = cur.slice(0, -1);
      this.updateDisplay();
    }
    return true;
  }
  if (key === 'SOFT_L') {
    system.showPromptNotification(
      'CALL NUMBER',
      'Initiating voice call connection to: ' + system.dialedNumber,
      'Call',
      'Back',
      'call',
      'NORMAL',
      function(btn) {
        if (btn === 'left') {
          sound.playSequence([440, 100, 0, 50, 440, 100]);
        }
      }
    );
    return true;
  }
  if (!isNaN(Number(key)) || key === '*' || key === '#') {
    system.dialedNumber = (system.dialedNumber || '') + key;
    this.updateDisplay();
    return true;
  }
  return false;
};`
      },
      NOTIFICATION: {
        id: 'NOTIFICATION',
        markup: `<box x="6" y="20" width="116" height="100" color="white" border="active" padding="6" direction="COLUMN" gap="4">
  <box direction="ROW" align="CENTER" gap="6" width="104">
    <icon id="note-icon" name="SETTINGS" color="active" size="14" />
    <text id="note-header" size="normal" color="black" weight="bold" wrap="ellipsis">Header</text>
  </box>
  <rect width="104" height="1" color="#e0e0e0" />
  <box margin-top="2" width="104">
    <text id="note-body" size="small" color="text" wrap="word">Body text...</text>
  </box>
</box>`,
        script: `app.onEnter = function(note) {
  if (note) {
    const icon = note.icon || (note.type === 'call' ? 'PHONE' : note.type === 'error' ? 'BUG' : note.type === 'message' ? 'ENVELOPE' : 'SETTINGS');
    const icEl = document.getElementById('note-icon');
    if (icEl) icEl.setAttribute('name', icon);
    const hdEl = document.getElementById('note-header');
    if (hdEl) hdEl.text = note.header || '';
    const bdEl = document.getElementById('note-body');
    if (bdEl) bdEl.text = note.body || '';
    app.setSoftKeys(note.softKeys ? note.softKeys.left || '' : '', note.softKeys ? note.softKeys.right || '' : '');
  }
};
app.onKey = function(key) {
  if (key === 'SOFT_L') {
    if (app.state && app.state.onAction) {
      app.state.onAction('left');
    }
    app.exit();
    return true;
  }
  if (key === 'SOFT_R') {
    if (app.state && app.state.onAction) {
      app.state.onAction('right');
    }
    app.exit();
    return true;
  }
  return false;
};`
      }
    }
  }
];
