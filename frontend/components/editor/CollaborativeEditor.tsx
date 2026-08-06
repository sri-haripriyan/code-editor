import React, { useEffect, useRef, useState } from "react";
import Editor, { Monaco } from "@monaco-editor/react";
import * as Y from "yjs";
import { MonacoBinding } from "y-monaco";
import { getOrCreateCollaborationProvider, releaseCollaborationProvider } from "@/editor/providers/websocketProvider";
import { useEditorStore } from "@/store/editorStore";
import { useConnectionStore } from "@/store/connectionStore";
import { useAuthStore } from "@/store/authStore";
import { useRoomStore } from "@/store/roomStore";
import {
  ToggleLeft,
  ToggleRight,
  Type,
  Wifi,
  WifiOff,
  Lock,
  Moon,
  Sun,
  FileCode
} from "lucide-react";
import { WebsocketProvider } from "y-websocket";

interface CollaborativeEditorProps {
  roomCode: string;
  isClosed: boolean;
}

export const CollaborativeEditor: React.FC<CollaborativeEditorProps> = ({ roomCode, isClosed }) => {
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const [editorLoaded, setEditorLoaded] = useState(false);

  const { accessToken, user } = useAuthStore();
  const {
    activeFile,
    theme,
    wordWrap,
    minimap,
    fontSize,
    readOnly,
    setTheme,
    setWordWrap,
    setMinimap,
    setFontSize
  } = useEditorStore();

  const { status: connectionStatus } = useConnectionStore();

  // Set local typing state in Yjs awareness
  const handleEditorChange = () => {
    if (editorRef.current && window.yjsProvider) {
      const awareness = window.yjsProvider.awareness;
      const localState = awareness.getLocalState();

      if (localState && localState.user && !localState.user.isTyping) {
        // Set typing status to true
        awareness.setLocalStateField("user", {
          ...localState.user,
          isTyping: true,
        });

        // Throttle resetting typing status to false after 1 second
        if (window.typingTimeout) clearTimeout(window.typingTimeout);
        window.typingTimeout = setTimeout(() => {
          const currentState = awareness.getLocalState();
          if (currentState && currentState.user) {
            awareness.setLocalStateField("user", {
              ...currentState.user,
              isTyping: false,
            });
          }
        }, 1000);
      }
    }
  };

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setEditorLoaded(true);
  };

  useEffect(() => {
    if (!roomCode || !accessToken || !user || !editorLoaded || !editorRef.current) return;

    // 1. Get or create cached provider session
    const { doc, provider } = getOrCreateCollaborationProvider(roomCode, activeFile, accessToken, {
      username: user.username,
      name: user.name,
    });

    // Make provider accessible globally for local typing change callbacks
    window.yjsProvider = provider;

    // 2. Bind Monaco model with Yjs shared Text type
    const sharedText = doc.getText(activeFile);
    const monacoModel = editorRef.current.getModel();

    const binding = new MonacoBinding(
      sharedText,
      monacoModel,
      new Set([editorRef.current]),
      provider.awareness
    );

    console.log(`[CollabEditor] Connected to Yjs text channel for file "${activeFile}"`);

    // Clean up connections on file switch or component unmount
    return () => {
      console.log(`[CollabEditor] Disposing Yjs bindings for file "${activeFile}"`);
      if (window.typingTimeout) clearTimeout(window.typingTimeout);
      window.yjsProvider = undefined;
      binding.destroy();
      releaseCollaborationProvider(roomCode, activeFile);
    };
  }, [roomCode, activeFile, accessToken, user, editorLoaded]);

  // Status indicator colors
  const getConnectionBadge = () => {
    switch (connectionStatus) {
      case "connected":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/5 border border-emerald-500/20 px-2 py-0.5 rounded-full">
            <Wifi className="h-3 w-3" />
            Connected
          </span>
        );
      case "connecting":
      case "reconnecting":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/5 border border-amber-500/20 px-2 py-0.5 rounded-full animate-pulse">
            <Wifi className="h-3 w-3" />
            {connectionStatus === "reconnecting" ? "Reconnecting" : "Connecting"}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-400 bg-red-500/5 border border-red-500/20 px-2 py-0.5 rounded-full">
            <WifiOff className="h-3 w-3" />
            Offline
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-280px)] min-h-[650px] rounded-2xl border border-slate-900 overflow-hidden bg-slate-950/40 backdrop-blur-md">

      {/* Editor Options Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-slate-900 bg-slate-950/60 text-slate-400">
        <div className="flex items-center gap-3">
          <FileCode className="h-4.5 w-4.5 text-violet-400" />
          <span className="text-xs font-mono text-slate-200 select-all font-semibold">
            {activeFile}
          </span>
          {getConnectionBadge()}
          {readOnly && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-450 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
              <Lock className="h-2.5 w-2.5" />
              READ-ONLY
            </span>
          )}
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-3">
          {/* Theme Selector */}
          <button
            onClick={() => setTheme(theme === "vs-dark" ? "light" : "vs-dark")}
            className="p-1.5 rounded-lg border border-slate-900 bg-slate-950 text-slate-400 hover:text-white hover:border-slate-800 transition-colors"
            title="Toggle Theme"
          >
            {theme === "vs-dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Word Wrap Toggle */}
          <button
            onClick={() => setWordWrap(wordWrap === "on" ? "off" : "on")}
            className="p-1.5 rounded-lg border border-slate-900 bg-slate-950 text-slate-400 hover:text-white hover:border-slate-800 transition-colors flex items-center gap-1.5 text-xs font-semibold"
            title="Toggle Word Wrap"
          >
            <span className="hidden sm:inline">Wrap</span>
            {wordWrap === "on" ? (
              <ToggleRight className="h-4.5 w-4.5 text-violet-400" />
            ) : (
              <ToggleLeft className="h-4.5 w-4.5 text-slate-500" />
            )}
          </button>

          {/* Minimap Toggle */}
          <button
            onClick={() => setMinimap(!minimap)}
            className="p-1.5 rounded-lg border border-slate-900 bg-slate-950 text-slate-400 hover:text-white hover:border-slate-800 transition-colors flex items-center gap-1.5 text-xs font-semibold"
            title="Toggle Minimap"
          >
            <span className="hidden sm:inline">Map</span>
            {minimap ? (
              <ToggleRight className="h-4.5 w-4.5 text-violet-400" />
            ) : (
              <ToggleLeft className="h-4.5 w-4.5 text-slate-500" />
            )}
          </button>

          {/* Font Size Adjust */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-900 bg-slate-950 px-1.5">
            <Type className="h-3.5 w-3.5 text-slate-500" />
            <select
              value={fontSize}
              onChange={(e) => setFontSize(parseInt(e.target.value))}
              className="bg-transparent border-none text-slate-400 text-xs focus:outline-none h-7 font-semibold"
            >
              <option value="12">12px</option>
              <option value="14">14px</option>
              <option value="16">16px</option>
              <option value="18">18px</option>
            </select>
          </div>
        </div>
      </div>

      {/* Monaco Editor Container */}
      <div className="flex-1 h-full relative">
        {readOnly && (
          <div className="absolute top-3 right-3 z-10 bg-slate-950/80 border border-slate-900 rounded-lg px-3 py-1.5 text-xs text-slate-400 flex items-center gap-2 select-none shadow-lg">
            <Lock className="h-3.5 w-3.5 text-violet-400" />
            <span>Viewing only. Contact administrator for edit access.</span>
          </div>
        )}
        <Editor
          height="100%"
          defaultLanguage="plaintext"
          language="plaintext"
          theme={theme}
          onMount={handleEditorDidMount}
          onChange={handleEditorChange}
          options={{
            readOnly: readOnly || isClosed,
            fontSize,
            wordWrap,
            minimap: { enabled: minimap },
            lineNumbers: "on",
            autoIndent: "advanced",
            matchBrackets: "always",
            automaticLayout: true,
            scrollbar: {
              vertical: "visible",
              horizontal: "visible",
              useShadows: false,
              verticalScrollbarSize: 10,
              horizontalScrollbarSize: 10,
            },
          }}
          loading={
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950">
              <div className="flex flex-col items-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
                <span className="text-xs text-slate-500 font-semibold font-mono">Initializing Monaco Workspace...</span>
              </div>
            </div>
          }
        />
      </div>
    </div>
  );
};

// Declared global types for Yjs typing trackers
declare global {
  interface Window {
    yjsProvider?: WebsocketProvider;
    typingTimeout?: any;
  }
}
