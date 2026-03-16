document.addEventListener("DOMContentLoaded", () => {
  if (typeof window.toster !== "function") {
    return;
  }
  const url = new URL(window.location.href);
  if (url.searchParams.get("account_deleted") === "1") {
    window.toster("Account deleted", { type: "info" });
    url.searchParams.delete("account_deleted");
    const qs = url.searchParams.toString();
    window.history.replaceState({}, "", url.pathname + (qs ? `?${qs}` : ""));
  }
});

