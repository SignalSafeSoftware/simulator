import type { ReactNode } from "react";
import type { PhotoEditorSelection } from "../photos/useSimulatorPhotoSelection.js";
import type { VaultNavigation } from "@signalsafe/simulator-react/apps/vault/Vault";
import type { Secret } from "@signalsafe/simulator-core/apps/contracts";
import { SimulatorHomeSectionEditor } from "../home/SimulatorHomeSectionEditor.js";
import type { HomePageId } from "../home/simulatorHomeContent.js";
import { SimulatorHomeContentEditor } from "../home/SimulatorHomeContentEditor.js";
import { SimulatorEmailContentEditor } from "../email/SimulatorEmailContentEditor.js";
import { SimulatorAdditionalContentEditor } from "./SimulatorAdditionalContentEditor.js";
import { SimulatorConversationsEditor } from "../conversations/SimulatorConversationsEditor.js";
import { SimulatorStartingScreen } from "../starting-position/SimulatorStartingScreen.js";
import { parseConversations } from "../conversations/parseConversations.js";
import type { SimulatorContact } from "@signalsafe/simulator-core/devicePayload";
import type {
    SimulatorEditorSection,
    SimulatorEditorSectionValue,
} from "../contracts/editorTypes.js";
export function SimulatorSectionEditor({
    selected,
    startingPageAction,
    sections = [],
    contacts,
    internet,
    onChange,
    onSelectConversation,
    photos,
    onVaultNavigate,
    vaultDraft,
    onVaultDraftChange,
    vaultSelection,
    selectedEmailId,
    onSelectEmail,
    selectedConversationId,
    selectedCallId,
    onSelectCall,
    onSelectContact,
    onSelectBrowserPage,
    homePage,
    onHomePageSelect,
}: Readonly<{
    selected?: SimulatorEditorSectionValue;
    startingPageAction?: ReactNode;
    sections?: readonly SimulatorEditorSectionValue[];
    homePage?: HomePageId;
    onHomePageSelect?: (page: HomePageId) => void;
    photos?: PhotoEditorSelection;
    onVaultNavigate?: (target: Omit<VaultNavigation, "revision">) => void;
    vaultDraft?: Secret | null;
    onVaultDraftChange?: (draft: Secret | null) => void;
    vaultSelection?: { id?: string; folder?: string | null; revision: number };
    selectedEmailId?: string;
    onSelectEmail?: (id: string | undefined) => void;
    selectedConversationId?: string;
    selectedCallId?: string;
    onSelectBrowserPage?: (id: string | undefined) => void;
    onSelectContact?: (id: string | undefined) => void;
    onSelectCall?: (id: string | undefined) => void;
    contacts: readonly SimulatorContact[];
    internet: unknown;
    onChange: (section: SimulatorEditorSection, value: unknown) => void;
    onSelectConversation: (id: string | undefined) => void;
}>) {
    if (selected?.key === "messages")
        return (
            <SimulatorConversationsEditor
                contacts={contacts}
                onSelect={onSelectConversation}
                selectedId={selectedConversationId}
                value={parseConversations(selected.value)}
                onChange={(value) => onChange("messages", value)}
            />
        );
    if (selected && ["contacts", "phone", "internet"].includes(selected.key))
        return (
            <SimulatorAdditionalContentEditor
                key={selected.key}
                section={selected.key}
                selectedCallId={selectedCallId}
                onSelectCall={onSelectCall}
                onSelectContact={onSelectContact}
                onSelectBrowserPage={onSelectBrowserPage}
                value={selected.value}
                onChange={(value) => onChange(selected.key, value)}
            />
        );
    if (selected?.key === "email")
        return (
            <SimulatorEmailContentEditor
                selectedId={selectedEmailId}
                onSelect={onSelectEmail}
                value={selected.value}
                onChange={(value) => onChange(selected.key, value)}
            />
        );
    if (selected?.key === "settings" || selected?.key === "vault" || selected?.key === "photos") {
        let key: string = selected.key;
        if (selected.key === "vault") key = `${selected.key}:${vaultSelection?.revision ?? 0}`;
        else if (selected.key === "photos")
            key = `${selected.key}:${photos?.selection?.revision ?? 0}`;
        return (
            <SimulatorHomeSectionEditor
                key={key}
                photos={photos}
                onVaultNavigate={onVaultNavigate}
                vaultDraft={vaultDraft}
                onVaultDraftChange={onVaultDraftChange}
                selectedVaultFolder={vaultSelection?.folder}
                selectedVaultId={vaultSelection?.id}
                page={selected.key}
                value={selected.value}
                onChange={(value) => onChange(selected.key, value)}
            />
        );
    }
    if (selected?.key === "home")
        return (
            <SimulatorHomeContentEditor
                selectedPage={homePage}
                onPageSelect={onHomePageSelect}
                value={selected.value}
                onChange={(value) => onChange("home", value)}
            />
        );
    if (selected?.key === "entry_point")
        return (
            <SimulatorStartingScreen
                startingPageAction={startingPageAction}
                value={selected.value}
                sections={sections}
                internet={internet}
                onChange={(value) => onChange(selected.key, value)}
            />
        );
    return null;
}
