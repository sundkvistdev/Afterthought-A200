/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Frame, Notification } from '../system/types';
import { FrameBuilder } from '../system/FrameBuilder';
import { LAYOUT, FONTS, COLORS } from '../system/Theme';
import { TONES } from '../system/SoundEngine';
import { MarkupEngine } from '../system/MarkupEngine';
import { VirtualAppEngine } from '../system/VirtualAppEngine';

export const SystemApp: Record<string, Frame> = {
  IDLE: {
    id: 'IDLE',
    displayName: 'SAMSOFT',
    softKeys: { left: 'Menu', right: 'Names' },
    onEnter: (state, os) => {
      os.checkNotifications();
      const currentFrameId = os.dialedNumber ? 'VIRT__SYSTEM_CORE__DIALER' : 'VIRT__SYSTEM_CORE__HOME';
      VirtualAppEngine.enterFrame(currentFrameId, state, os);
    },
    onLeave: (state, os) => {
      const currentFrameId = os.dialedNumber ? 'VIRT__SYSTEM_CORE__DIALER' : 'VIRT__SYSTEM_CORE__HOME';
      VirtualAppEngine.leaveFrame(currentFrameId, state, os);
    },
    onKey: (key, os) => {
      const currentFrameId = os.dialedNumber ? 'VIRT__SYSTEM_CORE__DIALER' : 'VIRT__SYSTEM_CORE__HOME';
      const state = os.getFrameState('IDLE');
      
      const session = VirtualAppEngine.activeSessions[currentFrameId];
      if (!session) {
        VirtualAppEngine.enterFrame(currentFrameId, state, os);
      }
      
      const handled = VirtualAppEngine.handleFrameKey(currentFrameId, key, os);
      
      const updatedSession = VirtualAppEngine.activeSessions[currentFrameId];
      if (updatedSession) {
        os.frames.IDLE.softKeys = updatedSession.appBridge.softKeys || { left: '', right: '' };
      }
      return handled;
    },
    render: (renderer, state, os) => {
      const currentFrameId = os.dialedNumber ? 'VIRT__SYSTEM_CORE__DIALER' : 'VIRT__SYSTEM_CORE__HOME';
      
      const session = VirtualAppEngine.activeSessions[currentFrameId];
      if (!session) {
        VirtualAppEngine.enterFrame(currentFrameId, state, os);
      }
      
      VirtualAppEngine.renderFrame(currentFrameId, renderer, state, os);
      
      const updatedSession = VirtualAppEngine.activeSessions[currentFrameId];
      if (updatedSession) {
        os.frames.IDLE.softKeys = updatedSession.appBridge.softKeys || { left: '', right: '' };
      }
    }
  },

  NOTIFICATION: {
    id: 'NOTIFICATION',
    displayName: 'ALERT',
    softKeys: { left: '', right: '' },
    onEnter: (state, os) => {
      const note = state.data as Notification;
      os.currentNotification = note;
      os.frames.NOTIFICATION.softKeys = note.softKeys;
      if (note.type === 'call') {
        os.sound.playSequence(TONES.RINGTONES[os.settings.get('ringtone_idx') as number], true);
      } else if (note.type === 'error') {
        os.sound.error();
      } else {
        os.sound.playSequence(TONES.SMS_TONES[os.settings.get('sms_tone_idx') as number]);
      }

      if (note.timeout) {
        os.notificationTimeout = window.setTimeout(() => {
          os.popFrame();
        }, note.timeout);
      }

      VirtualAppEngine.enterFrame('VIRT__SYSTEM_CORE__NOTIFICATION', state, os);
      
      const session = VirtualAppEngine.activeSessions['VIRT__SYSTEM_CORE__NOTIFICATION'];
      if (session) {
        session.appBridge.state = {
          onAction: (btn: 'left' | 'right') => {
            if (note.onAction) note.onAction(btn);
          }
        };
      }
    },
    onLeave: (state, os) => {
      os.sound.stop();
      os.currentNotification = null;
      if (os.notificationTimeout) {
        clearTimeout(os.notificationTimeout);
        os.notificationTimeout = null;
      }
      VirtualAppEngine.leaveFrame('VIRT__SYSTEM_CORE__NOTIFICATION', state, os);
    },
    onKey: (key, os) => {
      const handled = VirtualAppEngine.handleFrameKey('VIRT__SYSTEM_CORE__NOTIFICATION', key, os);
      return handled;
    },
    render: (renderer, state, os) => {
      const session = VirtualAppEngine.activeSessions['VIRT__SYSTEM_CORE__NOTIFICATION'];
      if (!session) {
        VirtualAppEngine.enterFrame('VIRT__SYSTEM_CORE__NOTIFICATION', state, os);
        const note = state.data as Notification;
        if (note) {
          const s = VirtualAppEngine.activeSessions['VIRT__SYSTEM_CORE__NOTIFICATION'];
          if (s) {
            s.appBridge.state = {
              onAction: (btn: 'left' | 'right') => {
                if (note.onAction) note.onAction(btn);
              }
            };
          }
        }
      }
      
      VirtualAppEngine.renderFrame('VIRT__SYSTEM_CORE__NOTIFICATION', renderer, state, os);
    }
  },

  MAIN_MENU: {
    id: 'MAIN_MENU',
    displayName: 'MENU',
    softKeys: { left: 'Select', right: 'Back' },
    onKey: (key, os) => {
      const state = os.getFrameState('MAIN_MENU');
      const apps = os.getAppsList();
      if (key === 'UP') {
        state.selectedIndex = (state.selectedIndex - 1 + apps.length) % apps.length;
        os.updateScroll('MAIN_MENU', apps.length);
        os.sound.beep();
        return true;
      }
      if (key === 'DOWN') {
        state.selectedIndex = (state.selectedIndex + 1) % apps.length;
        os.updateScroll('MAIN_MENU', apps.length);
        os.sound.beep();
        return true;
      }
      if (key === 'SOFT_L') {
        const name = apps[state.selectedIndex];
        os.launchAppByName(name);
        return true;
      }
      if (key === 'SOFT_R') {
        os.popFrame();
        return true;
      }
      const num = parseInt(key);
      if (!isNaN(num) && num >= 1 && num <= apps.length) {
        const name = apps[num - 1];
        os.launchAppByName(name);
        return true;
      }
      return false;
    },
    render: (renderer, state, os) => {
      const apps = os.getAppsList();
      os.renderList(renderer, apps.map((app, i) => `${i+1} ${app}`), state.selectedIndex, state.scrollY);
    }
  },

  SAVE_CONFIRM: {
    id: 'SAVE_CONFIRM',
    displayName: 'SAVE?',
    softKeys: { left: 'Select', right: 'Back' },
    onKey: (key, os) => {
      const state = os.getFrameState('SAVE_CONFIRM');
      const { onSave, onDiscard, onCancel } = state.data;
      if (key === 'UP') {
        state.selectedIndex = (state.selectedIndex - 1 + 3) % 3;
        return true;
      }
      if (key === 'DOWN') {
        state.selectedIndex = (state.selectedIndex + 1) % 3;
        return true;
      }
      if (key === 'SOFT_L') {
        os.popFrame(); // Pop SAVE_CONFIRM first
        if (state.selectedIndex === 0) {
          onSave();
        } else if (state.selectedIndex === 1) {
          onDiscard();
        } else {
          onCancel();
        }
        return true;
      }
      if (key === 'SOFT_R') {
        os.popFrame();
        return true;
      }
      return false;
    },
    render: (renderer, state, os) => {
      os.renderList(renderer, ['Save', 'Don\'t Save', 'Cancel'], state.selectedIndex);
    }
  },

  DEBUG_MENU: FrameBuilder.createList('DEBUG_MENU', 'DEBUG MODE', [
    '1 Urgent Alert', 
    '2 Trigger SMS', 
    '3 Reset Settings', 
    '4 Toggle Vibrate', 
    '5 Toggle Beep', 
    '6 Clear Inbox', 
    '7 Clear Outbox', 
    '8 Fill Inbox (5)', 
    '9 Fill Outbox (5)', 
    '10 System Info', 
    '11 Battery Low', 
    '12 Signal Lost', 
    '13 New Voicemail', 
    '14 Network Busy', 
    '15 SIM Error', 
    '16 Memory Full', 
    '17 Software Update', 
    '18 Factory Reset', 
    '19 Test Ring 1', 
    '20 Test Ring 2', 
    '21 Test SMS 1', 
    '22 Test SMS 2'
  ], (idx, os) => {
    const debugActions: (() => void)[] = [
      () => os.showNotification({
        id: 'urgent_' + Date.now(),
        header: 'SYSTEM ERROR',
        body: 'A critical system error has occurred. Please restart the device immediately.',
        softKeys: { left: 'Restart', right: 'Ignore' },
        type: 'error',
        priority: 'URGENT',
        timeout: 5000,
        onAction: (action: string) => {
          if (action === 'left') os.debugSystemReset();
        }
      }),
      () => os.triggerSMS(),
      () => { os.settings.reset(); os.popFrame(); },
      () => { os.settings.set('vibrate_call', !os.settings.get('vibrate_call')); os.popFrame(); },
      () => { os.settings.set('keypad_beep', !os.settings.get('keypad_beep')); os.popFrame(); },
      () => { os.clearInbox(); os.popFrame(); },
      () => { os.clearOutbox(); os.popFrame(); },
      () => { for(let i=0; i<5; i++) os.receiveMessage(); os.popFrame(); },
      () => { for(let i=0; i<5; i++) os.addSentMessage({ to: "Sent", text: "Debug message " + i, time: "Now", read: true }); os.popFrame(); },
      () => os.showNotification({ id: 'info', header: 'SYSTEM INFO', body: 'Samsoft Afterthought A200\nVer: 1.0.4-DEBUG\nRAM: 128KB', softKeys: { left: 'OK', right: 'Back' }, type: 'info', priority: 'NORMAL', timeout: 5000, onAction: () => {} }),
      () => os.showNotification({ id: 'batt', header: 'BATTERY LOW', body: 'Connect charger now.', softKeys: { left: 'OK', right: 'Dismiss' }, type: 'error', priority: 'HIGH', timeout: 5000, onAction: () => {} }),
      () => os.showNotification({ id: 'sig', header: 'NO SIGNAL', body: 'Searching for network...', softKeys: { left: 'OK', right: 'Retry' }, type: 'error', priority: 'HIGH', timeout: 5000, onAction: () => {} }),
      () => os.showNotification({ id: 'vm', header: 'VOICEMAIL', body: 'You have 1 new voicemail.', softKeys: { left: 'Listen', right: 'Later' }, type: 'info', priority: 'NORMAL', timeout: 5000, onAction: () => {} }),
      () => os.showNotification({ id: 'busy', header: 'NETWORK BUSY', body: 'Please try again later.', softKeys: { left: 'OK', right: 'Retry' }, type: 'error', priority: 'HIGH', timeout: 5000, onAction: () => {} }),
      () => os.showNotification({ id: 'sim', header: 'SIM ERROR', body: 'Invalid SIM card detected.', softKeys: { left: 'OK', right: 'Restart' }, type: 'error', priority: 'URGENT', timeout: 5000, onAction: () => {} }),
      () => os.showNotification({ id: 'mem', header: 'MEMORY FULL', body: 'Delete some messages.', softKeys: { left: 'OK', right: 'Manage' }, type: 'error', priority: 'NORMAL', timeout: 5000, onAction: () => {} }),
      () => os.showNotification({ id: 'upd', header: 'UPDATE', body: 'Software update available.', softKeys: { left: 'Install', right: 'Later' }, type: 'info', priority: 'NORMAL', timeout: 5000, onAction: () => {} }),
      () => os.showNotification({ id: 'fac', header: 'RESET', body: 'Delete all data?', softKeys: { left: 'Yes', right: 'No' }, type: 'error', priority: 'URGENT', timeout: 5000, onAction: (a: string) => { if(a==='left') os.debugSystemReset(); } }),
      () => os.sound.playSequence(TONES.RINGTONES[0]),
      () => os.sound.playSequence(TONES.RINGTONES[1]),
      () => os.sound.playSequence(TONES.SMS_TONES[0]),
      () => os.sound.playSequence(TONES.SMS_TONES[1]),
    ];
    if (debugActions[idx]) debugActions[idx]();
  })
};
