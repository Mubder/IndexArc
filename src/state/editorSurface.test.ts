import { describe, expect, it } from "vitest";
import { useDocumentSurfaceStore, useVaultTrustStore, useWorkspaceUiStore } from "./editorSurface";

describe("editor surface stores", () => {
  it("publishes and clears each slice without leaking into the others", () => {
    useDocumentSurfaceStore.getState().publish({ activeWordCount: 4 } as never);
    useWorkspaceUiStore.getState().publish({ slashOpen: true } as never);
    useVaultTrustStore.getState().publish({ activeIsPinned: true } as never);
    expect(useDocumentSurfaceStore.getState().data).toMatchObject({ activeWordCount: 4 });
    expect(useWorkspaceUiStore.getState().data).toMatchObject({ slashOpen: true });
    expect(useVaultTrustStore.getState().data).toMatchObject({ activeIsPinned: true });
    expect(useDocumentSurfaceStore.getState().data).not.toHaveProperty("slashOpen");

    useDocumentSurfaceStore.getState().clear();
    useWorkspaceUiStore.getState().clear();
    useVaultTrustStore.getState().clear();
    expect(useDocumentSurfaceStore.getState().data).toBeNull();
    expect(useWorkspaceUiStore.getState().data).toBeNull();
    expect(useVaultTrustStore.getState().data).toBeNull();
  });
});
