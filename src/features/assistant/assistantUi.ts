import { create } from "zustand";

// Whether the Zesto AI panel is open. Small on purpose: it's in the startup bundle (the button and
// "Chat with Zesto AI" links use it); the conversation and the panel load on first open.

interface AssistantUi {
  open: boolean;
  /** Has been opened in this visit: the panel stays mounted (hidden) from then on. */
  started: boolean;
  /** A reply finished while the panel was closed. */
  unread: boolean;
}

export const useAssistantUi = create<AssistantUi>(() => ({ open: false, started: false, unread: false }));

export const openAssistant = () => useAssistantUi.setState({ open: true, started: true, unread: false });
export const closeAssistant = () => useAssistantUi.setState({ open: false });
export const toggleAssistant = () => (useAssistantUi.getState().open ? closeAssistant() : openAssistant());
/** For the conversation store: a reply arrived; flag it if nobody's looking. */
export const markReplied = () => {
  if (!useAssistantUi.getState().open) useAssistantUi.setState({ unread: true });
};

/** Starts loading the panel's code before it's needed (pointer over the button, focus). */
export const loadPanel = () => import("./AssistantPanel");
