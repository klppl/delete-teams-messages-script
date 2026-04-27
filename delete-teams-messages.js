/*
Delete Teams Messages v2.0 - Modified to skip recent messages
Based on dsci4-hacks https://github.com/dsci4-hacks
Originally by kiki67100 https://gist.github.com/kiki67100

Open Microsoft Teams web, select a conversation, open DevTools, paste this.
Adjust SKIP_RECENT_COUNT below to control how many recent messages to keep.
*/

(function () {
  console.log("[Automation Script] Script started.");

  const processedMessages = new Set();
  const queue = [];
  const retryMap = new Map();
  let isProcessing = false;

  const DELETE_INTERVAL_MS = 2000;
  const MAX_RETRIES = 3;
  const SKIP_RECENT_COUNT = 10;      // Don't delete the N most recent messages
  const INITIAL_SCROLL_COUNT = 5;    // Scroll up this many times before starting

  const simulateMouseEvent = (eventType, element) => {
    const event = new MouseEvent(eventType, {
      view: window,
      bubbles: true,
      cancelable: true,
      buttons: 1,
    });
    element.dispatchEvent(event);
  };

  const scrollToLoadMessages = () => {
    const scrollContainer = document.querySelector("div.fui-Primitive.f1yrx710.f1l02sjl");
    if (scrollContainer) {
      scrollContainer.scrollBy({ top: -300, behavior: "auto" });
      console.log("[Automation Script] Scrolled up.");
    }
  };

  const processMessage = async (messageElement) => {
    if (!messageElement) return;

    const messageId = messageElement.getAttribute("data-mid");

    if (processedMessages.has(messageId)) {
      console.log(`[Automation Script] Skipping already-processed message ID: ${messageId}`);
      return;
    }

    try {
      messageElement.style.outline = "3px solid blue";

      const contentElement = messageElement.querySelector("p");
      const content = contentElement ? contentElement.textContent.trim() : "(No Content)";
      const isMine = Array.from(messageElement.classList).some((cls) => cls.includes("ChatMyMessage"));

      console.log(`[Automation Script] Processing message ID: ${messageId}, Content: "${content}", Is it mine?: ${isMine}`);

      if (!isMine) return;

      const undoButton = messageElement.querySelector("[data-tid=message-undo-delete-btn]");
      if (undoButton) {
        console.log(`[Automation Script] Message ID: ${messageId} already deleted (Undo button detected).`);
        processedMessages.add(messageId);
        return;
      }

      const messageContentElement = document.querySelector(`#content-${messageId}`);
      if (messageContentElement) {
        simulateMouseEvent("contextmenu", messageContentElement);

        const deleteOption = await new Promise((resolve, reject) => {
          const interval = setInterval(() => {
            const option = Array.from(document.querySelectorAll("div, span")).find(
              (el) => el.textContent.trim().toLowerCase() === "delete"
            );
            if (option) {
              clearInterval(interval);
              resolve(option);
            }
          }, 100);
          setTimeout(() => {
            clearInterval(interval);
            reject(new Error("Delete option not found."));
          }, 5000);
        });

        simulateMouseEvent("click", deleteOption);
        console.log(`[Automation Script] Deleted message ID: ${messageId}`);
        processedMessages.add(messageId);

        messageElement.style.outline = "3px solid green";
      }
    } catch (error) {
      console.error(`[Automation Script] Error processing message ID: ${messageId}`, error);

      const retries = retryMap.get(messageId) || 0;
      if (retries < MAX_RETRIES) {
        console.log(`[Automation Script] Retrying message ID: ${messageId} (Attempt ${retries + 1}/${MAX_RETRIES})`);
        retryMap.set(messageId, retries + 1);
        queue.push(messageElement);

        messageElement.style.outline = "3px solid red";
      } else {
        console.warn(`[Automation Script] Skipping message ID: ${messageId} after ${MAX_RETRIES} retries.`);
        retryMap.delete(messageId);
        processedMessages.add(messageId);

        messageElement.style.outline = "3px dashed red";
      }
    }

    await new Promise((resolve) => setTimeout(resolve, DELETE_INTERVAL_MS));
  };

  const processQueue = async () => {
    if (isProcessing) return;
    isProcessing = true;

    while (queue.length > 0) {
      const messageElement = queue.shift();
      await processMessage(messageElement);
    }

    console.log("[Automation Script] Queue is empty. Scrolling to load more messages...");
    scrollToLoadMessages();
    scanMessages();

    isProcessing = false;
  };

  const scanMessages = () => {
    const allMessages = Array.from(document.querySelectorAll("div[data-mid]"));

    // Sort by data-mid (timestamp) so we reliably know which are newest
    const sorted = allMessages
      .map(el => ({ el, mid: el.getAttribute("data-mid") }))
      .sort((a, b) => b.mid.localeCompare(a.mid)); // newest first

    // Skip the N newest — these are protected from deletion
    const newMessages = sorted
      .slice(SKIP_RECENT_COUNT)
      .map(m => m.el)
      .filter((msg) => !queue.includes(msg) && !processedMessages.has(msg.getAttribute("data-mid")));

    if (newMessages.length > 0) {
      console.log(`[Automation Script] Found ${newMessages.length} new messages (protecting ${Math.min(SKIP_RECENT_COUNT, sorted.length)} most recent).`);
      queue.push(...newMessages);
    }
  };

  const startScript = async () => {
    console.log("[Automation Script] Starting...");

    // Scroll up a few times first to load older messages before deletion begins
    console.log(`[Automation Script] Scrolling up ${INITIAL_SCROLL_COUNT} times to load history...`);
    for (let i = 0; i < INITIAL_SCROLL_COUNT; i++) {
      scrollToLoadMessages();
      await new Promise(r => setTimeout(r, 800));
    }
    console.log("[Automation Script] Initial scroll done. Starting deletion.");

    const observer = new MutationObserver(() => {
      scanMessages();
      if (!isProcessing) processQueue();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    scanMessages();
    processQueue();

    setInterval(() => {
      if (queue.length === 0 && !isProcessing) {
        console.log("[Automation Script] Queue is empty. Scrolling to load more messages...");
        scrollToLoadMessages();
      }
    }, 100);
  };

  startScript();
})();
