// Keep the picker inside the renderer. Native popup windows require focus
// that a click-through desktop companion deliberately doesn't request.
(() => {
  const settingsPanel = document.querySelector("dialog");
  const picker = document.createElement("dialog");
  picker.id = "choices";
  picker.setAttribute("aria-labelledby", "choiceTitle");
  settingsPanel.append(picker);
  function open(field) {
    if (picker.open || field.disabled) return;
    const title = document.createElement("strong");
    title.id = "choiceTitle";
    title.textContent =
      field.getAttribute("aria-label") ||
      field.closest("label")?.firstChild.textContent.trim() ||
      "Choose";
    const cancel = document.createElement("button");
    cancel.textContent = "Cancel";
    cancel.onclick = () => picker.close();
    picker.replaceChildren(cancel, title);
    const list = document.createElement("div");
    picker.append(list);
    for (const option of field.options) {
      const button = document.createElement("button");
      button.textContent = option.text;
      button.disabled = option.disabled;
      button.dataset.value = option.value;
      button.setAttribute("aria-pressed", String(option.selected));
      button.onclick = () => {
        picker.close();
        if (option.parentNode !== field || field.selectedIndex === option.index)
          return;
        field.selectedIndex = option.index;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      };
      list.append(button);
    }
    picker.showModal();
    list.querySelector('[aria-pressed="true"]')?.focus();
  }
  picker.onclick = (e) => {
    if (e.target === picker) picker.close();
  };
  settingsPanel.addEventListener("close", () => picker.close());
  for (const field of settingsPanel.querySelectorAll("select")) {
    field.addEventListener("mousedown", (e) => e.preventDefault());
    field.addEventListener("click", (e) => {
      e.preventDefault();
      open(field);
    });
    field.addEventListener("keydown", (e) => {
      if (["Enter", " ", "F4", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        open(field);
      }
    });
  }
})();
