/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Renderer, COLORS } from './Renderer';
import { LAYOUT, FONTS } from './Theme';
import { SVG_ICONS } from './IconManager';
import { TextLayout } from './TextEngine';

export interface MarkupNode {
  tag: string;
  attrs: Record<string, string>;
  text: string;
  children: MarkupNode[];
  textLayout?: TextLayout;
  
  // Layout computations
  computedX: number;
  computedY: number;
  computedWidth: number;
  computedHeight: number;
  
  // Measured content sizes
  measuredWidth: number;
  measuredHeight: number;
  
  // Styling properties
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
}

interface Token {
  type: 'OPEN' | 'CLOSE' | 'TEXT' | 'SELF_CLOSE';
  tag?: string;
  attrs?: Record<string, string>;
  text?: string;
}

export class MarkupEngine {
  /**
   * Tokenize a markup string into structural tokens
   */
  private static tokenize(markup: string): Token[] {
    const tokens: Token[] = [];
    let index = 0;
    
    while (index < markup.length) {
      const nextStart = markup.indexOf('<', index);
      
      if (nextStart === -1) {
        const text = markup.slice(index).trim();
        if (text) {
          tokens.push({ type: 'TEXT', text });
        }
        break;
      }
      
      if (nextStart > index) {
        const text = markup.slice(index, nextStart).trim();
        if (text) {
          tokens.push({ type: 'TEXT', text });
        }
      }
      
      const nextEnd = markup.indexOf('>', nextStart);
      if (nextEnd === -1) {
        break; // Malformed tag
      }
      
      const tagContent = markup.slice(nextStart + 1, nextEnd).trim();
      index = nextEnd + 1;
      
      // Handle HTML comment tags
      if (tagContent.startsWith('!--')) {
        const realCommentEnd = markup.indexOf('-->', nextStart);
        if (realCommentEnd !== -1) {
          index = realCommentEnd + 3;
        }
        continue;
      }
      
      if (tagContent.startsWith('/')) {
        const tag = tagContent.slice(1).trim().toUpperCase();
        tokens.push({ type: 'CLOSE', tag });
      } else {
        const isSelfClose = tagContent.endsWith('/');
        const cleanContent = isSelfClose ? tagContent.slice(0, tagContent.length - 1).trim() : tagContent;
        
        const spaceIndex = cleanContent.search(/\s/);
        const tag = (spaceIndex === -1 ? cleanContent : cleanContent.slice(0, spaceIndex)).toUpperCase();
        
        const attrsStr = spaceIndex === -1 ? '' : cleanContent.slice(spaceIndex).trim();
        const attrs: Record<string, string> = {};
        
        // Match attribute patterns like key="val" or key='val'
        const attrRegex = /([a-zA-Z0-9-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        let match;
        while ((match = attrRegex.exec(attrsStr)) !== null) {
          const key = match[1].toLowerCase();
          const val = match[2] !== undefined ? match[2] : match[3];
          attrs[key] = val;
        }
        
        tokens.push({
          type: isSelfClose ? 'SELF_CLOSE' : 'OPEN',
          tag,
          attrs
        });
      }
    }
    
    return tokens;
  }

  /**
   * Parse tokens into a custom AST
   */
  private static buildTree(tokens: Token[]): MarkupNode {
    const root: MarkupNode = {
      tag: 'VIEW',
      attrs: { width: '128', height: '128' },
      text: '',
      children: [],
      computedX: 0,
      computedY: 0,
      computedWidth: 128,
      computedHeight: 128,
      measuredWidth: 128,
      measuredHeight: 128,
      paddingTop: 0,
      paddingRight: 0,
      paddingBottom: 0,
      paddingLeft: 0,
      marginTop: 0,
      marginRight: 0,
      marginBottom: 0,
      marginLeft: 0
    };
    
    const stack: MarkupNode[] = [root];
    
    for (const token of tokens) {
      if (token.type === 'OPEN') {
        const node: MarkupNode = {
          tag: token.tag!,
          attrs: token.attrs!,
          text: '',
          children: [],
          computedX: 0,
          computedY: 0,
          computedWidth: 0,
          computedHeight: 0,
          measuredWidth: 0,
          measuredHeight: 0,
          paddingTop: 0,
          paddingRight: 0,
          paddingBottom: 0,
          paddingLeft: 0,
          marginTop: 0,
          marginRight: 0,
          marginBottom: 0,
          marginLeft: 0
        };
        
        const parent = stack[stack.length - 1];
        if (parent) {
          parent.children.push(node);
        }
        stack.push(node);
      } else if (token.type === 'CLOSE') {
        let foundIndex = -1;
        for (let i = stack.length - 1; i >= 1; i--) {
          if (stack[i].tag === token.tag) {
            foundIndex = i;
            break;
          }
        }
        if (foundIndex !== -1) {
          stack.splice(foundIndex);
        }
      } else if (token.type === 'SELF_CLOSE') {
        const node: MarkupNode = {
          tag: token.tag!,
          attrs: token.attrs!,
          text: '',
          children: [],
          computedX: 0,
          computedY: 0,
          computedWidth: 0,
          computedHeight: 0,
          measuredWidth: 0,
          measuredHeight: 0,
          paddingTop: 0,
          paddingRight: 0,
          paddingBottom: 0,
          paddingLeft: 0,
          marginTop: 0,
          marginRight: 0,
          marginBottom: 0,
          marginLeft: 0
        };
        const parent = stack[stack.length - 1];
        if (parent) {
          parent.children.push(node);
        }
      } else if (token.type === 'TEXT') {
        const parent = stack[stack.length - 1];
        if (parent) {
          parent.text += (parent.text ? ' ' : '') + token.text!;
        }
      }
    }
    
    // If the root's first child is a VIEW or large container, use it as real visual tree wrapper
    if (root.children.length === 1 && (root.children[0].tag === 'VIEW' || root.children[0].tag === 'BOX' || root.children[0].tag === 'CONTAINER')) {
      const topNode = root.children[0];
      if (!topNode.attrs['width']) topNode.attrs['width'] = '128';
      if (!topNode.attrs['height']) topNode.attrs['height'] = '128';
      return topNode;
    }
    
    return root;
  }

  /**
   * Helper to fetch and map size constants
   */
  private static parseFontSize(sizeStr?: string): { value: string; height: number } {
    if (!sizeStr) return { value: FONTS.SIZE_NORMAL, height: 12 };
    
    switch (sizeStr.toLowerCase()) {
      case 'tiny': return { value: FONTS.SIZE_TINY, height: 10 };
      case 'small': return { value: FONTS.SIZE_SMALL, height: 11 };
      case 'normal': return { value: FONTS.SIZE_NORMAL, height: 12 };
      case 'medium': return { value: FONTS.SIZE_MEDIUM, height: 13 };
      case 'large': return { value: FONTS.SIZE_LARGE, height: 14 };
      case 'xlarge': return { value: FONTS.SIZE_XLARGE, height: 24 };
      case 'xxlarge': return { value: FONTS.SIZE_XXLARGE, height: 36 };
      default:
        const parsed = parseInt(sizeStr);
        if (!isNaN(parsed)) {
          return { value: `${parsed}px`, height: parsed + 2 };
        }
        return { value: FONTS.SIZE_NORMAL, height: 12 };
    }
  }

  /**
   * Parse Margin and Paddings for a node
   */
  private static parseMarginsAndPaddings(node: MarkupNode) {
    let marginAll = 0;
    if (node.attrs['margin']) {
      marginAll = parseInt(node.attrs['margin']) || 0;
    }
    node.marginTop = node.attrs['margin-top'] !== undefined ? parseInt(node.attrs['margin-top']) || 0 : marginAll;
    node.marginRight = node.attrs['margin-right'] !== undefined ? parseInt(node.attrs['margin-right']) || 0 : marginAll;
    node.marginBottom = node.attrs['margin-bottom'] !== undefined ? parseInt(node.attrs['margin-bottom']) || 0 : marginAll;
    node.marginLeft = node.attrs['margin-left'] !== undefined ? parseInt(node.attrs['margin-left']) || 0 : marginAll;

    let paddingAll = 0;
    if (node.attrs['padding']) {
      paddingAll = parseInt(node.attrs['padding']) || 0;
    }
    node.paddingTop = node.attrs['padding-top'] !== undefined ? parseInt(node.attrs['padding-top']) || 0 : paddingAll;
    node.paddingRight = node.attrs['padding-right'] !== undefined ? parseInt(node.attrs['padding-right']) || 0 : paddingAll;
    node.paddingBottom = node.attrs['padding-bottom'] !== undefined ? parseInt(node.attrs['padding-bottom']) || 0 : paddingAll;
    node.paddingLeft = node.attrs['padding-left'] !== undefined ? parseInt(node.attrs['padding-left']) || 0 : paddingAll;
  }

  /**
   * Helper to map theme and direct colors
   */
  private static resolveColor(colorStr?: string): string {
    if (!colorStr) return COLORS.text;
    if (colorStr in COLORS) {
      return (COLORS as any)[colorStr];
    }
    return colorStr;
  }

  /**
   * Measure Pass: DFS content measurement from leaf to root
   */
  private static measureNode(node: MarkupNode, renderer: Renderer, maxParentContentWidth: number) {
    this.parseMarginsAndPaddings(node);
    
    // Calculate width & height constraints if specified
    let fixedWidth: number | undefined;
    let fixedHeight: number | undefined;
    
    if (node.attrs['width'] && node.attrs['width'] !== 'auto' && !node.attrs['width'].endsWith('%')) {
      fixedWidth = parseInt(node.attrs['width']) || 0;
    }
    if (node.attrs['height'] && node.attrs['height'] !== 'auto' && !node.attrs['height'].endsWith('%')) {
      fixedHeight = parseInt(node.attrs['height']) || 0;
    }
    
    const paddingX = node.paddingLeft + node.paddingRight;
    const paddingY = node.paddingTop + node.paddingBottom;
    
    // 1. Terminals (TEXT, ICON, RECT)
    if (node.tag === 'TEXT') {
      // Apply text transform if present before computing layout
      const textTransform = node.attrs['transform'] || node.attrs['text-transform'] || '';
      if (textTransform) {
        if (textTransform.toLowerCase() === 'uppercase') {
          node.text = node.text.toUpperCase();
        } else if (textTransform.toLowerCase() === 'lowercase') {
          node.text = node.text.toLowerCase();
        } else if (textTransform.toLowerCase() === 'capitalize') {
          node.text = node.text.replace(/\b\w/g, c => c.toUpperCase());
        }
      }
      const { value: fsValue, height: lHeight } = this.parseFontSize(node.attrs['size']);
      const isBold = node.attrs['weight'] === 'bold';
      const wrapMode = node.attrs['wrap'] || 'word';
      
      const isEllipsis = wrapMode === 'ellipsis';
      const isNoWrap = wrapMode === 'none';
      
      let maxTextWidth = maxParentContentWidth - paddingX - node.marginLeft - node.marginRight;
      if (fixedWidth !== undefined) {
        maxTextWidth = fixedWidth - paddingX;
      }
      
      if (maxTextWidth <= 0) {
        maxTextWidth = 120; // fallback standard
      }
      
      // Calculate text layout with text engine
      const layoutMaxWidth = isNoWrap ? 1000 : maxTextWidth;
      const computedLayout = renderer.computeTextLayout(
        node.text,
        layoutMaxWidth,
        fsValue,
        FONTS.SANS,
        lHeight,
        isBold,
        wrapMode === 'ellipsis' || wrapMode === 'word',
        isEllipsis
      );
      
      node.textLayout = computedLayout;
      node.measuredWidth = (fixedWidth !== undefined ? fixedWidth : computedLayout.maxWidth + paddingX);
      node.measuredHeight = (fixedHeight !== undefined ? fixedHeight : computedLayout.totalHeight + paddingY);
      return;
    }
    
    if (node.tag === 'ICON') {
      const rawSize = parseInt(node.attrs['size']) || LAYOUT.ICON_SIZE_SMALL;
      node.measuredWidth = fixedWidth !== undefined ? fixedWidth : rawSize + paddingX;
      node.measuredHeight = fixedHeight !== undefined ? fixedHeight : rawSize + paddingY;
      return;
    }
    
    if (node.tag === 'RECT') {
      node.measuredWidth = fixedWidth !== undefined ? fixedWidth : (parseInt(node.attrs['width']) || 10) + paddingX;
      node.measuredHeight = fixedHeight !== undefined ? fixedHeight : (parseInt(node.attrs['height']) || 10) + paddingY;
      return;
    }

    if (node.tag === 'CHECKBOX' || node.tag === 'RADIO') {
      const rawSize = node.attrs['size'] ? parseInt(node.attrs['size']) || 10 : 10;
      node.measuredWidth = fixedWidth !== undefined ? fixedWidth : rawSize + paddingX;
      node.measuredHeight = fixedHeight !== undefined ? fixedHeight : rawSize + paddingY;
      return;
    }

    if (node.tag === 'HR' || node.tag === 'RULE') {
      const hStr = node.attrs['height'] || node.attrs['thickness'] || node.attrs['weight'];
      const fixedH = hStr ? parseInt(hStr) || 1 : 1;
      node.measuredWidth = maxParentContentWidth - node.marginLeft - node.marginRight;
      node.measuredHeight = fixedH + paddingY;
      return;
    }
    
    // 2. Structural containers
    // First recursively measure components
    const isCol = node.tag === 'COL' || node.tag === 'COLUMN' || (node.attrs['direction'] || '').toUpperCase() === 'COLUMN';
    const gap = parseInt(node.attrs['gap']) || 0;
    
    let contentWidth = 0;
    let contentHeight = 0;
    let flowChildrenCount = 0;
    
    for (const child of node.children) {
      // Skip absolutely positioned kids from parent flow footprint sizing
      const isAbsolute = child.attrs['x'] !== undefined || child.attrs['y'] !== undefined;
      
      this.measureNode(child, renderer, fixedWidth !== undefined ? (fixedWidth - paddingX) : maxParentContentWidth - paddingX);
      
      if (!isAbsolute) {
        flowChildrenCount++;
        const totalChildX = child.measuredWidth + child.marginLeft + child.marginRight;
        const totalChildY = child.measuredHeight + child.marginTop + child.marginBottom;
        
        if (isCol) {
          contentWidth = Math.max(contentWidth, totalChildX);
          contentHeight += totalChildY;
        } else {
          // ROW layout
          contentWidth += totalChildX;
          contentHeight = Math.max(contentHeight, totalChildY);
        }
      }
    }
    
    // Add gap spaces
    if (flowChildrenCount > 1) {
      if (isCol) {
        contentHeight += (flowChildrenCount - 1) * gap;
      } else {
        contentWidth += (flowChildrenCount - 1) * gap;
      }
    }
    
    node.measuredWidth = fixedWidth !== undefined ? fixedWidth : contentWidth + paddingX;
    node.measuredHeight = fixedHeight !== undefined ? fixedHeight : contentHeight + paddingY;
  }

  /**
   * Layout Pass: Top-down size application and coordinates assignment
   */
  private static layoutNode(node: MarkupNode, parentX: number, parentY: number, parentW: number, parentH: number) {
    const parentPaddingLeft = node.paddingLeft;
    const parentPaddingTop = node.paddingTop;
    const parentPaddingRight = node.paddingRight;
    const parentPaddingBottom = node.paddingBottom;
    
    const wContent = parentW - parentPaddingLeft - parentPaddingRight;
    const hContent = parentH - parentPaddingTop - parentPaddingBottom;
    
    // Sort into absolute vs sequence flow children
    const absoluteKids: MarkupNode[] = [];
    const flowKids: MarkupNode[] = [];
    
    for (const child of node.children) {
      const isAbs = child.attrs['x'] !== undefined || child.attrs['y'] !== undefined;
      if (isAbs) {
        absoluteKids.push(child);
      } else {
        flowKids.push(child);
      }
    }
    
    // 1. Arrange Absolute Children
    for (const child of absoluteKids) {
      // Width calculation for absolute elements
      if (child.attrs['width'] && child.attrs['width'].endsWith('%')) {
        const pct = parseFloat(child.attrs['width']) / 100;
        child.computedWidth = Math.round(pct * wContent);
      } else if (child.attrs['width']) {
        child.computedWidth = parseInt(child.attrs['width']) || 0;
      } else {
        child.computedWidth = child.measuredWidth;
      }
      
      // Height calculation for absolute elements
      if (child.attrs['height'] && child.attrs['height'].endsWith('%')) {
        const pct = parseFloat(child.attrs['height']) / 100;
        child.computedHeight = Math.round(pct * hContent);
      } else if (child.attrs['height']) {
        child.computedHeight = parseInt(child.attrs['height']) || 0;
      } else {
        child.computedHeight = child.measuredHeight;
      }
      
      // Absolute positions
      const absoluteX = parseInt(child.attrs['x']) || 0;
      const absoluteY = parseInt(child.attrs['y']) || 0;
      child.computedX = parentX + absoluteX;
      child.computedY = parentY + absoluteY;
      
      this.layoutNode(child, child.computedX, child.computedY, child.computedWidth, child.computedHeight);
    }
    
    // 2. Flow Layout Calculations (ROW vs COLUMN)
    if (flowKids.length === 0) return;
    
    const isCol = node.tag === 'COL' || node.tag === 'COLUMN' || (node.attrs['direction'] || '').toUpperCase() === 'COLUMN';
    const gap = parseInt(node.attrs['gap']) || 0;
    const justify = (node.attrs['justify'] || 'START').toUpperCase();
    const alignStyle = (node.attrs['align'] || 'START').toUpperCase();
    
    if (isCol) {
      // COLUMN dynamic sequence flow
      let totalStaticHeight = 0;
      let totalFlexGrow = 0;
      
      for (const child of flowKids) {
        const flexGrowVal = parseFloat(child.attrs['flex']) || 0;
        totalFlexGrow += flexGrowVal;
        
        if (flexGrowVal === 0) {
          totalStaticHeight += child.measuredHeight + child.marginTop + child.marginBottom;
        } else {
          totalStaticHeight += child.marginTop + child.marginBottom;
        }
      }
      totalStaticHeight += (flowKids.length - 1) * gap;
      
      const remainingHeight = Math.max(0, hContent - totalStaticHeight);
      
      // Allocating computed heights
      for (const child of flowKids) {
        const flexGrowVal = parseFloat(child.attrs['flex']) || 0;
        if (flexGrowVal > 0 && totalFlexGrow > 0) {
          const allocation = (flexGrowVal / totalFlexGrow) * remainingHeight;
          child.computedHeight = Math.round(child.measuredHeight + allocation);
        } else {
          child.computedHeight = child.measuredHeight;
        }
        
        // Compute layout widths based on alignment/margins
        if (child.attrs['width'] && child.attrs['width'].endsWith('%')) {
          const pct = parseFloat(child.attrs['width']) / 100;
          child.computedWidth = Math.round(pct * wContent);
        } else if (child.attrs['width']) {
          child.computedWidth = parseInt(child.attrs['width']) || 0;
        } else if (child.tag === 'HR' || child.tag === 'RULE' || alignStyle === 'STRETCH' || child.attrs['align']?.toUpperCase() === 'STRETCH') {
          child.computedWidth = wContent - child.marginLeft - child.marginRight;
        } else {
          child.computedWidth = child.measuredWidth;
        }
      }
      
      // Lay them out y-sequentially
      let startY = parentY + parentPaddingTop;
      let extraSpacePerGap = 0;
      if (totalFlexGrow === 0 && remainingHeight > 0) {
        if (justify === 'CENTER') {
          startY += remainingHeight / 2;
        } else if (justify === 'END') {
          startY += remainingHeight;
        } else if ((justify === 'INBETWEEN' || justify === 'SPACE_BETWEEN') && flowKids.length > 1) {
          extraSpacePerGap = remainingHeight / (flowKids.length - 1);
        }
      }
      
      for (const child of flowKids) {
        startY += child.marginTop;
        child.computedY = Math.round(startY);
        
        // Define flow cross axis alignment (X)
        const childAlign = (child.attrs['align'] || alignStyle).toUpperCase();
        const availableX = wContent - child.marginLeft - child.marginRight;
        const flexRoom = availableX - child.computedWidth;
        
        if (childAlign === 'CENTER') {
          child.computedX = Math.round(parentX + parentPaddingLeft + child.marginLeft + flexRoom / 2);
        } else if (childAlign === 'END') {
          child.computedX = Math.round(parentX + parentPaddingLeft + child.marginLeft + flexRoom);
        } else {
          // START / STRETCH
          child.computedX = Math.round(parentX + parentPaddingLeft + child.marginLeft);
        }
        
        this.layoutNode(child, child.computedX, child.computedY, child.computedWidth, child.computedHeight);
        startY += child.computedHeight + child.marginBottom + gap + extraSpacePerGap;
      }
      
    } else {
      // ROW dynamic sequence flow
      let totalStaticWidth = 0;
      let totalFlexGrow = 0;
      
      for (const child of flowKids) {
        const flexGrowVal = parseFloat(child.attrs['flex']) || 0;
        totalFlexGrow += flexGrowVal;
        
        if (flexGrowVal === 0) {
          totalStaticWidth += child.measuredWidth + child.marginLeft + child.marginRight;
        } else {
          totalStaticWidth += child.marginLeft + child.marginRight;
        }
      }
      totalStaticWidth += (flowKids.length - 1) * gap;
      
      const remainingWidth = Math.max(0, wContent - totalStaticWidth);
      
      // Allocating computed widths
      for (const child of flowKids) {
        const flexGrowVal = parseFloat(child.attrs['flex']) || 0;
        if (flexGrowVal > 0 && totalFlexGrow > 0) {
          const allocation = (flexGrowVal / totalFlexGrow) * remainingWidth;
          child.computedWidth = Math.round(child.measuredWidth + allocation);
        } else {
          child.computedWidth = child.measuredWidth;
        }
        
        // Compute heights
        if (child.attrs['height'] && child.attrs['height'].endsWith('%')) {
          const pct = parseFloat(child.attrs['height']) / 100;
          child.computedHeight = Math.round(pct * hContent);
        } else if (child.attrs['height']) {
          child.computedHeight = parseInt(child.attrs['height']) || 0;
        } else if (child.tag === 'HR' || child.tag === 'RULE') {
          child.computedHeight = child.measuredHeight;
        } else if (alignStyle === 'STRETCH' || child.attrs['align']?.toUpperCase() === 'STRETCH') {
          child.computedHeight = hContent - child.marginTop - child.marginBottom;
        } else {
          child.computedHeight = child.measuredHeight;
        }
      }
      
      // Lay them out x-sequentially
      let startX = parentX + parentPaddingLeft;
      let extraSpacePerGap = 0;
      if (totalFlexGrow === 0 && remainingWidth > 0) {
        if (justify === 'CENTER') {
          startX += remainingWidth / 2;
        } else if (justify === 'END') {
          startX += remainingWidth;
        } else if ((justify === 'INBETWEEN' || justify === 'SPACE_BETWEEN') && flowKids.length > 1) {
          extraSpacePerGap = remainingWidth / (flowKids.length - 1);
        }
      }
      
      for (const child of flowKids) {
        startX += child.marginLeft;
        child.computedX = Math.round(startX);
        
        // Cross axis alignment (Y Alignment)
        const childAlign = (child.attrs['align'] || alignStyle).toUpperCase();
        const availableY = hContent - child.marginTop - child.marginBottom;
        const flexRoom = availableY - child.computedHeight;
        
        if (childAlign === 'CENTER') {
          child.computedY = Math.round(parentY + parentPaddingTop + child.marginTop + flexRoom / 2);
        } else if (childAlign === 'END') {
          child.computedY = Math.round(parentY + parentPaddingTop + child.marginTop + flexRoom);
        } else {
          // START / STRETCH
          child.computedY = Math.round(parentY + parentPaddingTop + child.marginTop);
        }
        
        this.layoutNode(child, child.computedX, child.computedY, child.computedWidth, child.computedHeight);
        startX += child.computedWidth + child.marginRight + gap + extraSpacePerGap;
      }
    }
  }

  /**
   * Render Pass: Recursively draw nodes onto the canvas with complete styles
   */
  private static renderTree(node: MarkupNode, renderer: Renderer, ctx: CanvasRenderingContext2D) {
    const opacityStr = node.attrs['opacity'];
    let savedAlpha: number | null = null;
    if (opacityStr !== undefined) {
      let opacityVal = parseFloat(opacityStr);
      if (!isNaN(opacityVal)) {
        if (opacityVal > 1) opacityVal = opacityVal / 100;
        savedAlpha = ctx.globalAlpha;
        ctx.globalAlpha = ctx.globalAlpha * opacityVal;
      }
    }

    this.renderNodeContent(node, renderer, ctx);

    if (savedAlpha !== null) {
      ctx.globalAlpha = savedAlpha;
    }
  }

  /**
   * Render the visual content and borders for the node
   */
  private static renderNodeContent(node: MarkupNode, renderer: Renderer, ctx: CanvasRenderingContext2D) {
    if (node.tag === 'TEXT') {
      if (!node.textLayout) return;
      
      const textColor = this.resolveColor(node.attrs['color']);
      const { value: fsValue } = this.parseFontSize(node.attrs['size']);
      const isBold = node.attrs['weight'] === 'bold';
      const isItalic = node.attrs['emphasis'] === 'italic';
      
      if (isItalic) {
        // Advanced high-fidelity slanting in coordinates
        ctx.save();
        ctx.translate(node.computedX, node.computedY);
        ctx.transform(1, 0, 0.15, 1, 0, 0); // Subtle elegant slant skew
        ctx.translate(-node.computedX, -node.computedY);
        renderer.drawTextLayout(node.textLayout, node.computedX, node.computedY, textColor, fsValue, FONTS.SANS, isBold);
        ctx.restore();
      } else {
        renderer.drawTextLayout(node.textLayout, node.computedX, node.computedY, textColor, fsValue, FONTS.SANS, isBold);
      }
      return;
    }
    
    if (node.tag === 'ICON') {
      const name = node.attrs['name'] as any;
      if (name) {
        const col = this.resolveColor(node.attrs['color']) || COLORS.active;
        const sz = parseInt(node.attrs['size']) || LAYOUT.ICON_SIZE_SMALL;
        renderer.drawIcon(name, node.computedX, node.computedY, col, sz);
      }
      return;
    }

    if (node.tag === 'CHECKBOX') {
      const state = (node.attrs['state'] || 'OFF').toUpperCase();
      const col = this.resolveColor(node.attrs['color']) || COLORS.text;
      const sz = node.attrs['size'] ? parseInt(node.attrs['size']) || 10 : 10;
      
      const x = node.computedX;
      const y = node.computedY;
      
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, sz - 1, sz - 1);
      
      if (state === 'ON') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x + sz * 0.2, y + sz * 0.5);
        ctx.lineTo(x + sz * 0.45, y + sz * 0.75);
        ctx.lineTo(x + sz * 0.8, y + sz * 0.25);
        ctx.lineTo(x + sz * 0.8, y + sz * 0.4);
        ctx.lineTo(x + sz * 0.45, y + sz * 0.9);
        ctx.lineTo(x + sz * 0.2, y + sz * 0.65);
        ctx.closePath();
        ctx.fill();
      } else if (state === 'PARTIAL') {
        ctx.fillStyle = col;
        const inset = Math.max(2, Math.floor(sz * 0.25));
        ctx.fillRect(x + inset, y + inset, sz - inset * 2, sz - inset * 2);
      }
      ctx.restore();
      return;
    }

    if (node.tag === 'RADIO') {
      const state = (node.attrs['state'] || 'OFF').toUpperCase();
      const col = this.resolveColor(node.attrs['color']) || COLORS.text;
      const sz = node.attrs['size'] ? parseInt(node.attrs['size']) || 10 : 10;
      
      const x = node.computedX;
      const y = node.computedY;
      const r = sz / 2;
      
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x + r, y + r, r - 0.5, 0, Math.PI * 2);
      ctx.stroke();
      
      if (state === 'ON') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x + r, y + r, Math.max(1.5, r - 2.5), 0, Math.PI * 2);
        ctx.fill();
      } else if (state === 'PARTIAL') {
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.arc(x + r, y + r, Math.max(1.5, r - 3), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const radius = node.attrs['radius'] ? parseInt(node.attrs['radius']) || 0 : 0;
    
    if (node.tag === 'RECT') {
      const fillCol = this.resolveColor(node.attrs['color']) || COLORS.black;
      if (radius > 0) {
        ctx.beginPath();
        if (typeof (ctx as any).roundRect === 'function') {
          (ctx as any).roundRect(node.computedX, node.computedY, node.computedWidth, node.computedHeight, radius);
        } else {
          ctx.rect(node.computedX, node.computedY, node.computedWidth, node.computedHeight);
        }
        ctx.fillStyle = fillCol;
        ctx.fill();
      } else {
        renderer.drawRect(node.computedX, node.computedY, node.computedWidth, node.computedHeight, fillCol);
      }
      return;
    }

    if (node.tag === 'HR' || node.tag === 'RULE') {
      const fillCol = this.resolveColor(node.attrs['color']) || '#dddddd';
      const hStr = node.attrs['height'] || node.attrs['thickness'] || node.attrs['weight'];
      const weight = hStr ? parseInt(hStr) || 1 : 1;
      const lineY = node.computedY + Math.floor((node.computedHeight - weight) / 2);
      
      renderer.drawRect(node.computedX || 0, lineY, node.computedWidth || 128, weight, fillCol);
      return;
    }
    
    // Default structural node background
    const bgColAttr = node.attrs['background-color'] || node.attrs['backgroundcolor'] || node.attrs['background'] || node.attrs['bg'] || node.attrs['color'];
    if (bgColAttr) {
      const fillCol = this.resolveColor(bgColAttr);
      if (radius > 0) {
        ctx.beginPath();
        if (typeof (ctx as any).roundRect === 'function') {
          (ctx as any).roundRect(node.computedX, node.computedY, node.computedWidth, node.computedHeight, radius);
        } else {
          ctx.rect(node.computedX, node.computedY, node.computedWidth, node.computedHeight);
        }
        ctx.fillStyle = fillCol;
        ctx.fill();
      } else {
        renderer.drawRect(node.computedX, node.computedY, node.computedWidth, node.computedHeight, fillCol);
      }
    }
    
    // Border calculations (including fine-grained options)
    const borderThickness = node.attrs['border-width'] || node.attrs['border-thickness'] ? parseInt(node.attrs['border-width'] || node.attrs['border-thickness']) || 1 : 1;
    const borderTop = node.attrs['border-top'];
    const borderBottom = node.attrs['border-bottom'];
    const borderLeft = node.attrs['border-left'];
    const borderRight = node.attrs['border-right'];
    const borderAll = node.attrs['border'];
    
    if (borderAll) {
      const borderCol = this.resolveColor(borderAll);
      renderer.drawRect(node.computedX, node.computedY, node.computedWidth, borderThickness, borderCol);
      renderer.drawRect(node.computedX, node.computedY + node.computedHeight - borderThickness, node.computedWidth, borderThickness, borderCol);
      renderer.drawRect(node.computedX, node.computedY, borderThickness, node.computedHeight, borderCol);
      renderer.drawRect(node.computedX + node.computedWidth - borderThickness, node.computedY, borderThickness, node.computedHeight, borderCol);
    }
    if (borderTop) {
      renderer.drawRect(node.computedX, node.computedY, node.computedWidth, borderThickness, this.resolveColor(borderTop));
    }
    if (borderBottom) {
      renderer.drawRect(node.computedX, node.computedY + node.computedHeight - borderThickness, node.computedWidth, borderThickness, this.resolveColor(borderBottom));
    }
    if (borderLeft) {
      renderer.drawRect(node.computedX, node.computedY, borderThickness, node.computedHeight, this.resolveColor(borderLeft));
    }
    if (borderRight) {
      renderer.drawRect(node.computedX + node.computedWidth - borderThickness, node.computedY, borderThickness, node.computedHeight, this.resolveColor(borderRight));
    }
    
    // Render kids recursively
    for (const child of node.children) {
      this.renderTree(child, renderer, ctx);
    }
  }

  /**
   * Variable Interpolation: interpolates state/props keys into `${property}` templates
   */
  private static interpolate(markup: string, state: Record<string, any>): string {
    return markup.replace(/\$\{(.+?)\}/g, (match, path) => {
      const trimmed = path.trim();
      // Handle nested properties e.g. state.unreadMessages
      const parts = trimmed.split('.');
      let currentVal: any = state;
      for (const part of parts) {
        if (currentVal && typeof currentVal === 'object') {
          currentVal = currentVal[part];
        } else {
          currentVal = undefined;
          break;
        }
      }
      
      if (currentVal !== undefined && currentVal !== null) {
        return String(currentVal);
      }
      return '';
    });
  }

  /**
   * Parse markup into AST node tree
   */
  public static parseMarkup(markupText: string, state: Record<string, any> = {}): MarkupNode {
    const interpolatedMarkup = this.interpolate(markupText, state);
    const tokens = this.tokenize(interpolatedMarkup);
    return this.buildTree(tokens);
  }

  /**
   * Render pre-processed live dynamic virtual AST node tree
   */
  public static renderAST(astRoot: MarkupNode, renderer: Renderer) {
    const viewWidth = LAYOUT.SCREEN_WIDTH;
    const viewHeight = LAYOUT.SCREEN_HEIGHT - LAYOUT.HEADER_HEIGHT - LAYOUT.FOOTER_HEIGHT;
    const rootY = LAYOUT.HEADER_HEIGHT;

    this.measureNode(astRoot, renderer, viewWidth);
    this.layoutNode(astRoot, 0, rootY, viewWidth, viewHeight);

    const ctx = (renderer as any).ctx as CanvasRenderingContext2D;
    if (ctx) {
      this.renderTree(astRoot, renderer, ctx);
    }
  }

  /**
   * Main entrypoint to parse and render declarative markup layouts onto the screen
   */
  public static renderMarkup(markupText: string, renderer: Renderer, state: Record<string, any> = {}) {
    // 1. String variable substitution / interpolation
    const interpolatedMarkup = this.interpolate(markupText, state);
    
    // 2. Tokenize and Parse
    const tokens = this.tokenize(interpolatedMarkup);
    const astRoot = this.buildTree(tokens);
    
    // 3. Measure layout bounds
    // Maximum screen constraints (the screen size without status bar/footer is typically 128x128)
    const viewWidth = LAYOUT.SCREEN_WIDTH;
    const viewHeight = LAYOUT.SCREEN_HEIGHT - LAYOUT.HEADER_HEIGHT - LAYOUT.FOOTER_HEIGHT; // 128
    
    this.measureNode(astRoot, renderer, viewWidth);
    
    // 4. Apply Position and constraints layout pass
    // Offset standard root layout by LAYOUT.HEADER_HEIGHT for screen drawings
    const rootY = LAYOUT.HEADER_HEIGHT;
    this.layoutNode(astRoot, 0, rootY, viewWidth, viewHeight);
    
    // Retrieve reference to HTML5 canvas context to allow advanced tilts and matrix transforms for italic emphasis
    const canvas = (renderer as any).ctx?.canvas;
    const ctx = (renderer as any).ctx as CanvasRenderingContext2D;
    
    if (ctx) {
      this.renderTree(astRoot, renderer, ctx);
    }
  }
}
