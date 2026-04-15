interface BusinessConfig {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  widgetColor: string;
  widgetPosition: string;
}

(async function () {
  const script = document.currentScript as HTMLScriptElement | null;
  if (!script) return;

  const apiKey = script.getAttribute("data-key");
  if (!apiKey) {
    console.error("[ReviewHub] Missing data-key attribute on script tag.");
    return;
  }

  const baseUrl = new URL(script.src).origin;

  let config: BusinessConfig;
  try {
    const res = await fetch(`${baseUrl}/api/widget/config?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) return;
    config = await res.json();
  } catch {
    console.error("[ReviewHub] Failed to load widget config.");
    return;
  }

  const position = config.widgetPosition === "bottom-left"
    ? { left: "24px", right: "auto" }
    : { right: "24px", left: "auto" };

  // Create floating button
  const btn = document.createElement("button");
  btn.innerHTML = "★ Leave a review";
  btn.setAttribute("aria-label", `Leave a review for ${config.name}`);
  Object.assign(btn.style, {
    position: "fixed",
    bottom: "24px",
    ...position,
    zIndex: "999999",
    backgroundColor: config.widgetColor,
    color: "white",
    border: "none",
    borderRadius: "999px",
    padding: "12px 20px",
    fontSize: "14px",
    fontWeight: "600",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    cursor: "pointer",
    boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
    transition: "transform 0.1s ease, box-shadow 0.1s ease",
    lineHeight: "1",
  });

  btn.addEventListener("mouseenter", () => {
    btn.style.transform = "translateY(-2px)";
    btn.style.boxShadow = "0 6px 16px rgba(0,0,0,0.25)";
  });
  btn.addEventListener("mouseleave", () => {
    btn.style.transform = "";
    btn.style.boxShadow = "0 4px 12px rgba(0,0,0,0.2)";
  });

  // Create iframe overlay
  let iframe: HTMLIFrameElement | null = null;
  let overlay: HTMLDivElement | null = null;

  function openForm() {
    if (iframe) return;

    overlay = document.createElement("div");
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      backgroundColor: "rgba(0,0,0,0.5)",
      zIndex: "1000000",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    });

    iframe = document.createElement("iframe");
    const reviewUrl = `${baseUrl}/reviews/${config.slug}`;
    iframe.src = reviewUrl;
    Object.assign(iframe.style, {
      width: "100%",
      maxWidth: "680px",
      height: "90vh",
      border: "none",
      borderRadius: "16px",
      backgroundColor: "white",
    });

    overlay.appendChild(iframe);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeForm();
    });

    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
  }

  function closeForm() {
    if (overlay) {
      overlay.remove();
      overlay = null;
      iframe = null;
      document.body.style.overflow = "";
    }
  }

  window.addEventListener("message", (e) => {
    if (e.data === "reviewhub:close") closeForm();
  });

  btn.addEventListener("click", openForm);
  document.body.appendChild(btn);
})();
