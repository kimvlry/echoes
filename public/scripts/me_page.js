document.addEventListener("DOMContentLoaded", () => {
  const editBtn = document.getElementById("edit-username-btn");
  const editForm = document.getElementById("edit-username-form");
  if (editBtn && editForm) {
    editBtn.addEventListener("click", () => {
      editForm.hidden = false;
      editBtn.disabled = true;
      const input = editForm.querySelector("input");
      if (input) {
        input.focus();
        input.select();
      }
    });
  }

  if (typeof window.toster === "function") {
    const url = new URL(window.location.href);
    if (url.searchParams.get("updated") === "1") {
      window.toster("Username updated", { type: "success" });
      url.searchParams.delete("updated");
      const qs = url.searchParams.toString();
      window.history.replaceState({}, "", url.pathname + (qs ? `?${qs}` : ""));
    }
  }

  const deleteForm = document.getElementById("delete-account");
  if (deleteForm) {
    deleteForm.addEventListener("submit", (e) => {
      const ok = window.confirm(
        "Delete account? This will remove all your posts and cannot be undone.",
      );
      if (!ok) {
        e.preventDefault();
      }
    });
  }
});
