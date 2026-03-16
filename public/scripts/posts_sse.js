document.addEventListener("DOMContentLoaded", () => {
  if (typeof window.EventSource !== "function") {
    return;
  }
  if (typeof window.toster !== "function") {
    return;
  }

  const source = new EventSource("/posts/events");

  source.addEventListener("post_created", (e) => {
    try {
      const payload = JSON.parse(e.data || "{}");
      const name = payload.recipientName || "Anonymous";
      window.toster(`New post submitted for: ${name}`, { type: "success" });
    } catch {
      window.toster("New post submitted", { type: "success" });
    }
  });

  source.onerror = () => {
  };
});

