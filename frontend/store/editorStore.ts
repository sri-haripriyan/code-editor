import { create } from "zustand";

interface EditorState {
  activeFile: string;
  language: string;
  theme: "vs-dark" | "light";
  wordWrap: "on" | "off";
  minimap: boolean;
  fontSize: number;
  readOnly: boolean;

  setActiveFile: (file: string) => void;
  setLanguage: (lang: string) => void;
  setTheme: (theme: "vs-dark" | "light") => void;
  setWordWrap: (wrap: "on" | "off") => void;
  setMinimap: (show: boolean) => void;
  setFontSize: (size: number) => void;
  setReadOnly: (readOnly: boolean) => void;
  resetEditorConfig: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  activeFile: "main.txt",
  language: "plaintext",
  theme: "vs-dark",
  wordWrap: "on",
  minimap: false,
  fontSize: 14,
  readOnly: false,

  setActiveFile: (activeFile) => set({ activeFile }),
  setLanguage: (language) => set({ language }),
  setTheme: (theme) => set({ theme }),
  setWordWrap: (wordWrap) => set({ wordWrap }),
  setMinimap: (minimap) => set({ minimap }),
  setFontSize: (fontSize) => set({ fontSize }),
  setReadOnly: (readOnly) => set({ readOnly }),
  resetEditorConfig: () =>
    set({
      activeFile: "main.txt",
      language: "plaintext",
      theme: "vs-dark",
      wordWrap: "on",
      minimap: false,
      fontSize: 14,
      readOnly: false,
    }),
}));
