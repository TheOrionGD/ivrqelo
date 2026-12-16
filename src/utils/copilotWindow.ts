export interface CopilotFloatingWindowHandle {
  pipWindow: Window;
  mountNode: HTMLElement;
  resizeWindow: (width: number, height: number) => void;
  focusWindow: () => void;
  close: () => void;
}

interface DocumentPictureInPictureApi {
  requestWindow: (options?: {
    width?: number;
    height?: number;
    disallowReturnToOpener?: boolean;
  }) => Promise<Window>;
  window?: Window | null;
}

export function isDocumentPipSupported(): boolean {
  if (typeof window === "undefined") return false;
  const pip = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureApi })
    .documentPictureInPicture;
  return Boolean(pip && typeof pip.requestWindow === "function");
}

function copyDocumentStylesIntoWindow(targetDoc: Document): void {
  const sourceSheets = Array.from(document.styleSheets);
  for (const sheet of sourceSheets) {
    try {
      const rules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join("\n");
      if (rules) {
        const styleEl = targetDoc.createElement("style");
        styleEl.textContent = rules;
        targetDoc.head.appendChild(styleEl);
        continue;
      }
    } catch {
      // Cross-origin stylesheet (e.g. Google Fonts) -> copy link tag below
    }
    if (sheet.href) {
      const linkEl = targetDoc.createElement("link");
      linkEl.rel = "stylesheet";
      linkEl.href = sheet.href;
      targetDoc.head.appendChild(linkEl);
    }
  }
}

/**
 * Opens an independent, always-on-top Document Picture-in-Picture desktop utility window
 * above browsers, IDEs, editors, and video call apps.
 * Returns null if the environment blocks Document PiP so the caller can engage the
 * movable/resizable Pinned HUD fallback cleanly.
 */
export async function openAlwaysOnTopCopilotWindow(options: {
  width?: number;
  height?: number;
  title?: string;
  onExternalClose?: () => void;
}): Promise<CopilotFloatingWindowHandle | null> {
  if (!isDocumentPipSupported()) return null;

  try {
    const pipApi = (
      window as unknown as { documentPictureInPicture: DocumentPictureInPictureApi }
    ).documentPictureInPicture;

    const pipWindow = await pipApi.requestWindow({
      width: options.width ?? 460,
      height: options.height ?? 560,
      disallowReturnToOpener: true,
    });

    pipWindow.document.title = options.title || "Ivrqelo Live Copilot";

    if (document.documentElement.classList.contains("dark")) {
      pipWindow.document.documentElement.classList.add("dark");
    }

    copyDocumentStylesIntoWindow(pipWindow.document);

    pipWindow.document.body.className =
      "bg-[#1F1812] text-[#F5EFE6] antialiased m-0 p-0 overflow-hidden select-text";

    const mountNode = pipWindow.document.createElement("div");
    mountNode.id = "ivrqelo-pip-root";
    mountNode.className = "h-screen w-screen flex flex-col";
    pipWindow.document.body.appendChild(mountNode);

    let closed = false;
    const handleClose = () => {
      if (closed) return;
      closed = true;
      options.onExternalClose?.();
    };

    pipWindow.addEventListener("pagehide", handleClose, { once: true });

    return {
      pipWindow,
      mountNode,
      resizeWindow: (width: number, height: number) => {
        if (closed || pipWindow.closed) return;
        try {
          pipWindow.resizeTo(width, height);
        } catch {
          // Some window managers restrict script resizeTo; inner layout remains responsive
        }
      },
      focusWindow: () => {
        if (closed || pipWindow.closed) return;
        try {
          pipWindow.focus();
        } catch {
          // ignore
        }
      },
      close: () => {
        if (!closed) {
          closed = true;
          try {
            pipWindow.close();
          } catch {
            // ignore
          }
        }
      },
    };
  } catch {
    return null;
  }
}
