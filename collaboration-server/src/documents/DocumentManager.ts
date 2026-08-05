import * as Y from "yjs";
import { config } from "../config";

import { Awareness } from "y-protocols/awareness";

export interface SharedDocument {
  roomCode: string;
  filePath: string;
  doc: Y.Doc;
  awareness: any;
  conns: Set<any>; // WebSocket client connection list
  cleanupTimeout?: NodeJS.Timeout;
}

class DocumentManager {
  private documents = new Map<string, SharedDocument>();

  /**
   * Retrieves or instantiates a shared Yjs Doc and its associated awareness.
   */
  public getOrCreateDocument(roomCode: string, filePath: string): SharedDocument {
    const key = `${roomCode}:${filePath}`;
    let docSession = this.documents.get(key);

    if (docSession) {
      if (docSession.cleanupTimeout) {
        clearTimeout(docSession.cleanupTimeout);
        docSession.cleanupTimeout = undefined;
        console.log(`[DocumentManager] Cancelled idle cleanup for document: ${key}`);
      }
      return docSession;
    }

    const doc = new Y.Doc();
    // Default Y.Text shared mapping channel
    doc.getText("codetext");

    const awareness = new Awareness(doc);

    docSession = {
      roomCode,
      filePath,
      doc,
      awareness,
      conns: new Set(),
    };

    this.documents.set(key, docSession);
    console.log(`[DocumentManager] Initialized new document session: ${key}`);
    return docSession;
  }

  /**
   * Registers a socket connection reference to a document session.
   */
  public registerConnection(roomCode: string, filePath: string, ws: any): SharedDocument {
    const docSession = this.getOrCreateDocument(roomCode, filePath);
    docSession.conns.add(ws);
    return docSession;
  }

  /**
   * Unregisters a socket connection reference and schedules cleanup if it was the last connection.
   */
  public unregisterConnection(roomCode: string, filePath: string, ws: any): void {
    const key = `${roomCode}:${filePath}`;
    const docSession = this.documents.get(key);
    if (!docSession) return;

    docSession.conns.delete(ws);
    console.log(`[DocumentManager] Socket disconnected from document ${key}. Active connections remaining: ${docSession.conns.size}`);

    if (docSession.conns.size === 0) {
      // Delay resource disposal to survive Strict Mode's rapid mount/unmount behaviors
      docSession.cleanupTimeout = setTimeout(() => {
        this.disposeDocument(roomCode, filePath);
      }, config.documentDisposalTimeoutMs);
      console.log(`[DocumentManager] Document ${key} is now idle. Disposal scheduled in ${config.documentDisposalTimeoutMs}ms`);
    }
  }

  /**
   * Disposes of the Yjs resources and deletes the session cache.
   */
  public disposeDocument(roomCode: string, filePath: string): void {
    const key = `${roomCode}:${filePath}`;
    const docSession = this.documents.get(key);
    if (!docSession) return;

    docSession.awareness.destroy();
    docSession.doc.destroy();
    this.documents.delete(key);
    console.log(`[DocumentManager] Cleaned up and disposed memory space for document: ${key}`);
  }
}

export const documentManager = new DocumentManager();
