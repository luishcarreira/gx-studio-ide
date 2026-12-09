import { invoke } from "@tauri-apps/api/core";

export type Paths = { gateway: string; genexus: string; kb: string };
export type Session = { id: number; environment: string; gatewayVersion: string; environmentVersion: string | null; genexusVersion: string | null };
export type ObjectId = { guid: string } | { path: string };
export type GXObject = { id: ObjectId; name: string; kind: string; module: string; path?: string };
export type Page = { objects: GXObject[]; nextOffset: number | null; nextCursor: string | null };
export type AppError = { kind: string; message: string };

export const preferences = () => invoke<Paths | null>("load_preferences");
export const openSession = (paths: Paths) => invoke<Session>("open_session", { paths });
export const closeSession = (sessionId: number) => invoke<void>("close_session", { sessionId });
export const listObjects = (sessionId: number, module: string | null, modulesOnly: boolean, offset: number) =>
  invoke<Page>("list_objects", { sessionId, module, modulesOnly, offset });
export const searchObjects = (sessionId: number, term: string, cursor: string | null) =>
  invoke<Page>("search_objects", { sessionId, term, cursor });
export const readSource = (sessionId: number, object: ObjectId) =>
  invoke<string>("read_object_part", { sessionId, object, part: "Source" });

export function describeError(error: unknown): AppError {
  if (typeof error === "object" && error !== null && "message" in error && "kind" in error) {
    return { kind: String(error.kind), message: String(error.message) };
  }
  return { kind: "unknown", message: "Não foi possível concluir a operação. Tente novamente." };
}
