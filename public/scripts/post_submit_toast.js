document.addEventListener("DOMContentLoaded", () => {
  if (typeof window.toster !== "function") {
    return;
  }
  const url = new URL(window.location.href);
  if (url.searchParams.get("created") !== "1") {
    return;
  }

  window.toster("Submitted successfully!", { type: "success" });
  url.searchParams.delete("created");
  const qs = url.searchParams.toString();
  window.history.replaceState({}, "", url.pathname + (qs ? `?${qs}` : ""));
});
