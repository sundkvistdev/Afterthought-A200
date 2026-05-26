# Samsoft OS & SML Engine Documentation

Welcome to the Samsoft Developer Environment. This guide explains the SML (Samsoft Markup Language) declarative UI syntax and the corresponding JavaScript Controller API.

---

## 🚀 SML UI Reference

SML is an XML-like syntax parsed at runtime and rendered pixel-perfectly on the 128x128 screen canvas.

### 1. `<box>` Container
The workhorse element for absolute and flow layout alignment.
* **Attributes**:
  * `direction`: `"ROW"` (default) or `"COLUMN"` sequence layout direction.
  * `width`: Element width in pixels (e.g. `"120"`) or percentage (e.g. `"100%"`).
  * `height`: Element height in pixels (e.g. `"20"`) or percentage (e.g. `"100%"`).
  * `backgroundColor` / `bg` / `background-color`: Fills the box background (supports standard colors or hex codes). Fallback: `color`.
  * `gap`: Integer value specifying spacing between consecutive child elements.
  * `padding` / `padding-top` / `padding-bottom` / `padding-left` / `padding-right`: Internal spacing bounds in pixels.
  * `margin` / `margin-top` / `margin-bottom` / `margin-left` / `margin-right`: External layout offsets in pixels.
  * `align`: Cross-axis layout alignment. Options: `"START"`, `"CENTER"`, `"END"`, `"STRETCH"`.
  * `justify`: Main-axis layout alignment. Options: `"START"`, `"CENTER"`, `"END"`.
  * `radius`: Integer to draw rounded corners.
  * `border`: Standard color or hex code to draw a outer border on all sides.
  * `border-top` / `border-bottom` / `border-left` / `border-right`: Draw border selectively on specific edges.

> **Tip**: If you wrap your markup in `<box backgroundColor="#0d1117"> ... </box>`, it automatically scales to standard `128x128` viewport acting exactly like a `<body>` tag.

### 2. `<text>` Label
Renders text with Inter or Mono typography styles.
* **Attributes**:
  * `color`: Hex color (e.g. `"#ffffff"`) or named theme color (`"active"`, `"error"`, `"signal"`, `"text"`).
  * `size`: FontSize choice. Options: `"tiny"` (8px), `"small"` (9px), `"normal"` (10px), `"medium"` (11px), `"large"` (12px), `"xlarge"` (20px), `"xxlarge"` (32px), or custom integer value.
  * `weight`: `"bold"` for heavy display weights.
  * `emphasis`: `"italic"` to apply an elegant skewed canvas angle.
  * `wrap`: Wrap pattern. Options: `"word"` (break on space), `"ellipsis"` (cut with `...`), `"none"` (clip).

### 3. `<icon>` Graphics
Draws high-quality monochrome SVG outlines.
* **Attributes**:
  * `name`: Supported key from icons. E.g. `"MESSAGE_SQUARE"`, `"PHONE"`, `"SETTINGS"`, `"BATTERY"`, `"LOCK"`, `"LOCK_OPEN"`, `"VOLUME_2"`, `"VOLUME_X"`.
  * `size`: Dimensions in pixels (defaults to `10`).
  * `color`: Fill color.

### 4. `<rect>` Component
Draws a solid visual region or accent box.
* **Attributes**:
  * `width`, `height`: Visual coordinates size.
  * `color`: Paint color.
  * `radius`: Corner rounding curve.

---

## ⚡ JavaScript API Reference

Every screen/object has its own isolated controller. The runtime injects five global handlers: `app`, `document`, `system`, `sound`, and `settings`.

### 1. `app` (Active Context)
Manages lifecycle states, keys, transitions, and soft-keys.
* **`app.state`**: Key-value store (persists across screens while running).
* **`app.switchObject(targetObjId, extraData)`**: Navigates to screen `targetObjId`, passing custom values in `extraData`.
* **`app.setSML(markupText)`**: Reparses XML mockup dynamically, flushing changes instantly to screen.
* **`app.setSoftKeys(leftLabel, rightLabel)`**: Configures screen's Soft-L (Select) and Soft-R (Back) bottom button layout.
* **`app.exit()`**: Exits active custom application, popping back to Main Launcher Menu.
* **Callbacks (Hook functions you assign)**:
  * `app.onEnter = function(extra) { ... }` runs when entering screen. `extra` contains parent payload.
  * `app.onLeave = function() { ... }` runs when screen leaves stack.
  * `app.onKey = function(key) { ... }`: Intercepts keypad presses. Key values are: `"UP"`, `"DOWN"`, `"SOFT_L"`, `"SOFT_R"`, `"CALL"`, `"END"`, `"0"` - `"9"`, `*`, `#`. Return `true` to block bubble, `false` otherwise.
  * `app.onRender = function() { ... }`: Executes once on every frame paint. Perfect for animations or real-time clock tickers.

### 2. `document` (DOM Manipulator)
* **`document.getElementById(id)`**: Fetches elements with specified `id` attribute. Returns reference with:
  * `.text`: Getter/Setter for text contents (e.g., `el.text = "Hello"`).
  * `.setAttribute(name, value)`: Modifies attributes dynamically (e.g. `el.setAttribute('color', 'error')`).

### 3. `system` (OS Integration)
Integrate with underlying phone network state.
* `system.dialedNumber` : The active number dialed in basic state.
* `system.getInbox() / system.getOutbox()`: Retrieves system messages list.
* `system.addSentMessage({ to, text })`: Adds message to SMS Outbox.
* `system.showNotification(header, body, type)`: Pops a full status alert banner on device. Types: `"info"`, `"error"`, `"call"`, `"message"`.

### 4. `sound` (Haptic Engine)
* `sound.beep()`: Generates signature Samsoft high beep sound.
* `sound.error()`: Produces flat error buzzer signal.
* `sound.playSequence(ticksList)`: Executes sequenced acoustic waveforms.

### 5. `settings` (Persistent Key-Value Store)
* `settings.get(key)`: Gets persistent configuration.
* `settings.set(key, val)`: Sets persistent configuration.
