/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Frame, Message } from '../system/types';
import { FrameBuilder } from '../system/FrameBuilder';
import { LAYOUT, FONTS, COLORS } from '../system/Theme';
import { MarkupEngine } from '../system/MarkupEngine';

export const MessagesApp: Record<string, Frame> = {
  MSG_MENU: FrameBuilder.createList('MSG_MENU', 'MESSAGES', ['1 Write New', '2 Inbox', '3 Outbox'], (idx, os) => {
    if (idx === 0) os.pushFrame('WRITE_MSG');
    if (idx === 1) os.pushFrame('INBOX_VIEW');
    if (idx === 2) os.pushFrame('OUTBOX_VIEW');
  }),

  INBOX_VIEW: {
    id: 'INBOX_VIEW',
    displayName: 'INBOX',
    softKeys: { left: 'Read', right: 'Back' },
    onKey: (key, os) => {
      const state = os.getFrameState('INBOX_VIEW');
      const inbox = os.getInbox();
      if (key === 'UP') {
        state.selectedIndex = (state.selectedIndex - 1 + inbox.length) % Math.max(1, inbox.length);
        os.sound.beep();
        return true;
      }
      if (key === 'DOWN') {
        state.selectedIndex = (state.selectedIndex + 1) % Math.max(1, inbox.length);
        os.sound.beep();
        return true;
      }
      if (key === 'SOFT_L' && inbox.length > 0) {
        const msg = inbox[state.selectedIndex];
        if (!msg.read) {
          msg.read = true;
          os.decrementUnread();
        }
        os.pushFrame('MSG_DETAIL', { message: msg });
        return true;
      }
      return false;
    },
    render: (renderer, state, os) => {
      const inbox = os.getInbox();
      if (inbox.length === 0) {
        const layout = renderer.computeTextLayout("Empty", 100, FONTS.SIZE_NORMAL, FONTS.SANS, 14, false);
        renderer.drawTextLayout(layout, 50, 80);
      } else {
        os.renderList(renderer, inbox.map((m: Message) => `${m.read ? '' : '* '}${m.from}`), state.selectedIndex);
      }
    }
  },

  WRITE_MSG: {
    id: 'WRITE_MSG',
    displayName: 'NEW SMS',
    softKeys: { left: 'Send', right: 'Clear' },
    onKey: (key, os) => {
      if (key === 'SOFT_R') {
        os.currentComposerText = os.currentComposerText.slice(0, -1);
        return true;
      }
      if (key === 'SOFT_L' && os.currentComposerText) {
        os.addSentMessage({ to: "Sent", text: os.currentComposerText, time: "Now", read: true });
        os.popFrame();
        os.currentComposerText = "";
        return true;
      }
      if (!isNaN(Number(key)) || key === '0' || key === '*' || key === '#') {
        os.currentComposerText += key;
        os.sound.beep();
        return true;
      }
      return false;
    },
    render: (renderer, state, os) => {
      const text = os.currentComposerText + "_";
      const markup = `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="4">
          <box direction="COLUMN" flex="1" width="120" color="white" border="active" padding="6">
            <text size="normal" color="black" wrap="word">${text}</text>
          </box>
        </box>
      `;
      MarkupEngine.renderMarkup(markup, renderer);
    }
  },

  MSG_DETAIL: {
    id: 'MSG_DETAIL',
    displayName: 'VIEW',
    softKeys: { left: 'Delete', right: 'Back' },
    render: (renderer, state, os) => {
      const msg = state.data?.message as Message;
      if (!msg) return;
      
      const fromText = `From: ${msg.from || msg.to}`;
      
      const markup = `
        <box direction="COLUMN" width="128" height="128" color="bg" padding="0">
          <box direction="ROW" width="128" height="16" padding-left="6" align="CENTER" color="#eaeaea">
            <icon name="USER" size="10" color="active" />
            <text size="small" color="active" weight="bold" margin-left="4">${fromText}</text>
          </box>
          <box direction="COLUMN" margin="4" width="120" flex="1" color="white" padding="6" border="#dddddd">
            <text size="normal" color="text" wrap="word" emphasis="italic">${msg.text}</text>
          </box>
        </box>
      `;
      MarkupEngine.renderMarkup(markup, renderer);
    },
    onKey: (key, os) => {
      const state = os.getFrameState('MSG_DETAIL');
      if (key === 'UP') {
        state.scrollY = Math.max(0, state.scrollY - 10);
        return true;
      }
      if (key === 'DOWN') {
        state.scrollY += 10;
        return true;
      }
      return false;
    }
  }
};

