import { detectFormFields } from "./detector";
import { detectPlatform, mapDetectedFields } from "./fieldMapper";
import { fillApprovedFields } from "./formFiller";
import type {
  DetectFieldsResponse,
  ExtensionMessage,
  FillFieldsResponse,
} from "../shared/types";

chrome.runtime.onMessage.addListener(
  (
    message: ExtensionMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: DetectFieldsResponse | FillFieldsResponse) => void
  ) => {
    // Reject messages not originating from this extension
    if (sender.id !== chrome.runtime.id) {
      return false;
    }

    if (message.type === "DETECT_FIELDS") {
      const fields = detectFormFields();
      const mappings = mapDetectedFields(fields);
      sendResponse({
        ok: true,
        platform: detectPlatform(window.location.hostname),
        url: window.location.href,
        mappings,
      });
      return true;
    }

    if (message.type === "FILL_APPROVED_FIELDS") {
      const filledCount = fillApprovedFields(message.instructions);
      sendResponse({
        ok: true,
        filledCount,
      });
      return true;
    }

    return false;
  }
);
