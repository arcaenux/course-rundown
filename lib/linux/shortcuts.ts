/**
 * Keyboard shortcuts for the CSM 255 shortcut trainer: Ubuntu 24.04 (GNOME) defaults, GNOME
 * Terminal, Bash (readline) and the nano and less keys the course uses. Only standard default
 * bindings are listed; the lecturer's own "Keyboard Shortcuts" deck was not available, so anything
 * it adds is not here yet.
 *
 * A combo is written as modifiers in the order Ctrl, Shift, Alt, Super, then the key: "Ctrl+Alt+T".
 */

export type ShortcutArea = "desktop" | "terminal" | "bash" | "nano" | "less";

export const SHORTCUT_AREAS: { id: ShortcutArea; label: string; note: string }[] = [
  { id: "desktop", label: "Ubuntu desktop", note: "GNOME on Ubuntu 24.04. Super is the key with the Windows logo." },
  { id: "terminal", label: "Terminal window", note: "GNOME Terminal (the app Ctrl+Alt+T opens)." },
  { id: "bash", label: "Bash command line", note: "Work at the prompt in any terminal." },
  { id: "nano", label: "nano editor", note: "nano writes Ctrl as ^, so ^O means Ctrl+O." },
  { id: "less", label: "less and man pages", note: "Single keys while reading a page." },
];

export type Shortcut = { combo: string; action: string; area: ShortcutArea; concept: string };

const s = (area: ShortcutArea, concept: string, combo: string, action: string): Shortcut => ({ combo, action, area, concept });

export const SHORTCUTS: Shortcut[] = [
  s("desktop", "key-terminal-open", "Ctrl+Alt+T", "Open a new terminal window"),
  s("desktop", "key-desktop", "Super", "Open the Activities overview (search apps and windows)"),
  s("desktop", "key-desktop", "Super+A", "Show all applications"),
  s("desktop", "key-desktop", "Alt+Tab", "Switch between applications"),
  s("desktop", "key-desktop", "Alt+F2", "Run a command from a quick prompt"),
  s("desktop", "key-desktop", "Super+L", "Lock the screen"),
  s("desktop", "key-desktop", "Super+D", "Hide all windows (show the desktop)"),
  s("desktop", "key-desktop", "Super+V", "Show notifications and the calendar"),
  s("desktop", "key-desktop", "Print", "Open the screenshot tool"),
  s("desktop", "key-desktop", "Super+Space", "Switch keyboard layout (input source)"),
  s("desktop", "key-desktop", "Ctrl+Alt+Delete", "Open the log out dialog"),
  s("desktop", "key-desktop", "Ctrl+Alt+F3", "Switch to a text console (Ctrl+Alt+F2 or F1 returns to the desktop)"),
  s("desktop", "key-windows", "Alt+F4", "Close the current window"),
  s("desktop", "key-windows", "Super+Up", "Maximise the window"),
  s("desktop", "key-windows", "Super+Down", "Restore (un-maximise) the window"),
  s("desktop", "key-windows", "Super+Left", "Tile the window on the left half"),
  s("desktop", "key-windows", "Super+Right", "Tile the window on the right half"),
  s("desktop", "key-windows", "Super+PageDown", "Move to the next workspace"),
  s("desktop", "key-windows", "Super+PageUp", "Move to the previous workspace"),

  s("terminal", "key-copy-paste", "Ctrl+Shift+C", "Copy selected text in the terminal"),
  s("terminal", "key-copy-paste", "Ctrl+Shift+V", "Paste into the terminal"),
  s("terminal", "key-terminal-tabs", "Ctrl+Shift+T", "Open a new terminal tab"),
  s("terminal", "key-terminal-tabs", "Ctrl+Shift+N", "Open a new terminal window"),
  s("terminal", "key-terminal-tabs", "Ctrl+Shift+W", "Close the terminal tab"),
  s("terminal", "key-terminal-tabs", "Ctrl+Shift+Q", "Close the terminal window"),
  s("terminal", "key-terminal-tabs", "Ctrl+PageDown", "Switch to the next tab"),
  s("terminal", "key-terminal-tabs", "Ctrl+Shift+F", "Find text in the terminal output"),
  s("terminal", "key-terminal-tabs", "F11", "Toggle full screen"),

  s("bash", "key-tab", "Tab", "Complete a command or file name (twice: list the choices)"),
  s("bash", "key-history", "Up", "Recall the previous command"),
  s("bash", "key-ctrl-r", "Ctrl+R", "Search the command history backwards"),
  s("bash", "job-ctrl-c", "Ctrl+C", "Interrupt (stop) the running command, or abandon the line"),
  s("bash", "job-ctrl-z", "Ctrl+Z", "Suspend the running command (resume with fg or bg)"),
  s("bash", "key-ctrl-d", "Ctrl+D", "End of input (on an empty prompt: log out)"),
  s("bash", "key-ctrl-l", "Ctrl+L", "Clear the screen"),
  s("bash", "key-line-edit", "Ctrl+A", "Move to the start of the line"),
  s("bash", "key-line-edit", "Ctrl+E", "Move to the end of the line"),
  s("bash", "key-line-edit", "Ctrl+U", "Cut from the cursor to the start of the line"),
  s("bash", "key-line-edit", "Ctrl+K", "Cut from the cursor to the end of the line"),
  s("bash", "key-line-edit", "Ctrl+W", "Cut the word before the cursor"),

  s("nano", "key-nano", "Ctrl+O", "Save the file (Write Out)"),
  s("nano", "key-nano", "Ctrl+X", "Exit nano"),
  s("nano", "key-nano", "Ctrl+K", "Cut the current line"),
  s("nano", "key-nano", "Ctrl+U", "Paste the cut text"),
  s("nano", "key-nano", "Ctrl+W", "Search (Where Is)"),
  s("nano", "key-nano", "Ctrl+G", "Show nano's help"),

  s("less", "key-less", "Q", "Quit the page"),
  s("less", "key-less", "/", "Search forward for a word"),
  s("less", "key-less", "N", "Jump to the next search match"),
  s("less", "key-less", "Space", "Scroll down one page"),
  s("less", "key-less", "B", "Scroll back one page"),
];

const ORDER = ["Ctrl", "Shift", "Alt", "Super"];
const ALIAS: Record<string, string> = {
  control: "Ctrl",
  ctl: "Ctrl",
  win: "Super",
  windows: "Super",
  meta: "Super",
  cmd: "Super",
  option: "Alt",
  arrowup: "Up",
  arrowdown: "Down",
  arrowleft: "Left",
  arrowright: "Right",
  pgup: "PageUp",
  pgdn: "PageDown",
  del: "Delete",
  printscreen: "Print",
  prtsc: "Print",
  " ": "Space",
  esc: "Escape",
};

function keyName(raw: string): string {
  const low = raw.toLowerCase();
  if (ALIAS[low]) return ALIAS[low];
  if (raw.length === 1 || /^f\d+$/.test(low)) return raw.toUpperCase();
  if (low === "pageup") return "PageUp";
  if (low === "pagedown") return "PageDown";
  return raw[0].toUpperCase() + raw.slice(1).toLowerCase();
}

/** Puts a combo in the canonical form: "shift + ctrl + t" → "Ctrl+Shift+T". */
export function normaliseCombo(combo: string): string {
  const mods = new Set<string>();
  let key = "";
  for (const part of combo.split("+").map((p) => p.trim()).filter(Boolean)) {
    const low = part.toLowerCase();
    const mod = ORDER.find((m) => m.toLowerCase() === low) ?? (ORDER.includes(ALIAS[low]) ? ALIAS[low] : undefined);
    if (mod) mods.add(mod);
    else key = keyName(part);
  }
  return [...ORDER.filter((m) => mods.has(m)), key].filter(Boolean).join("+");
}

/** A keydown as a combo, or null while only modifiers are held. */
export function comboFromEvent(e: { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }): string | null {
  if (["Control", "Shift", "Alt", "Meta", "OS", "Super"].includes(e.key)) return null;
  const mods = [e.ctrlKey && "Ctrl", e.shiftKey && "Shift", e.altKey && "Alt", e.metaKey && "Super"].filter(Boolean);
  const key = e.key === " " ? "Space" : e.key === "+" ? "Plus" : e.key;
  return normaliseCombo([...mods, key].join("+"));
}
