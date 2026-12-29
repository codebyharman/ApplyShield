import type { ExtensionMessage } from "../shared/types";

chrome.runtime.onMessage.addListener(
  (
    message: ExtensionMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void
  ) => {
    if (sender.id !== chrome.runtime.id) {
      return false;
    }

    if (message.type !== "DETECT_FIELDS" && message.type !== "FILL_APPROVED_FIELDS") {
      return false;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const tabId = tabs[0]?.id;
      if (!tabId) {
        sendResponse({ ok: false, error: "No active tab found" });
        return;
      }

      try {
        const res = await chrome.tabs.sendMessage(tabId, message);
        sendResponse(res);
      } catch {
        // Inject content script on activeTab if not already present, then retry
        try {
          await chrome.scripting.executeScript({
            target: { tabId },
            files: ["content-script.js"],
          });
          const retryRes = await chrome.tabs.sendMessage(tabId, message);
          sendResponse(retryRes);
        } catch (err) {
          sendResponse({
            ok: false,
            error: err instanceof Error ? err.message : "Cannot access this page",
          });
        }
      }
    });

    return true;
  }
);
