import { invoke } from "@tauri-apps/api/core";

export type Paths = { gateway: string; genexus: string; kb: string };
export type Preferences = Paths & { recentProjects: Paths[] };
export type Session = { id: number; environment: string; gatewayVersion: string; environmentVersion: string | null; genexusVersion: string | null; canWriteProcedures: boolean };
export type ObjectId = { guid: string } | { path: string };
export type GXObject = { id: ObjectId; name: string; kind: string; module: string; path?: string | null; parentPath?: string | null };
export type Page = { objects: GXObject[]; nextOffset: number | null; nextCursor: string | null };
export type AppError = { kind: string; message: string };
export type SourceDraft = { source: string; versionToken: string | null };
export type StructureNode = { name: string } & (
  { kind: "level"; children: StructureNode[] } | { kind: "attribute"; isKey: boolean }
);
export type TransactionStructure = { nodes: StructureNode[]; source: string };

export const preferences = () => invoke<Preferences | null>("load_preferences");
export const pickPath = (field: keyof Paths, current: string) =>
  invoke<string | null>("pick_path", { field, current });
export const saveInstallations = (genexus: string, gateway: string) =>
  invoke<Preferences>("save_installations", { genexus, gateway });
export const openSession = (paths: Paths) =>
  invoke<{ session: Session; preferences: Preferences }>("open_session", { paths });
export const closeSession = (sessionId: number) => invoke<void>("close_session", { sessionId });
export const listObjects = (sessionId: number, module: string | null, modulesOnly: boolean, offset: number) =>
  invoke<Page>("list_objects", { sessionId, module, modulesOnly, offset });
export const searchObjects = (sessionId: number, term: string, cursor: string | null) =>
  invoke<Page>("search_objects", { sessionId, term, cursor });
export const readDraft = (sessionId: number, object: ObjectId) =>
  invoke<SourceDraft>("read_procedure_draft", { sessionId, object });
export const readTransactionStructure = (sessionId: number, object: ObjectId) =>
  invoke<TransactionStructure>("read_transaction_structure", { sessionId, object });
export const createProcedure = (sessionId: number, name: string) =>
  invoke<GXObject>("create_procedure", { sessionId, name });
export const saveSource = (sessionId: number, object: ObjectId, base: SourceDraft, source: string) =>
  invoke<SourceDraft>("save_procedure_source", { sessionId, object, base, source });

export function describeError(error: unknown): AppError {
  if (typeof error === "object" && error !== null && "message" in error && "kind" in error) {
    return { kind: String(error.kind), message: String(error.message) };
  }
  return { kind: "unknown", message: "Não foi possível concluir a operação. Tente novamente." };
}
