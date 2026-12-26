(() => {
  "use strict";
  if (window.__xyockDialogSystem) return;
  window.__xyockDialogSystem = true;
  const queue = [];
  let busy = false;
  const style = document.createElement("style");
  style.id = "xyock-glass-dialog-system";
  style.textContent = `
    .xyock-dialog-overlay{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(3,8,6,.30);-webkit-backdrop-filter:blur(13px) saturate(1.24);backdrop-filter:blur(13px) saturate(1.24);opacity:0;transition:opacity .18s ease}
    .xyock-dialog-overlay.is-open{opacity:1}.xyock-dialog-overlay.is-closing{opacity:0}
    .xyock-dialog-panel{position:relative;isolation:isolate;width:min(490px,100%);max-height:min(82dvh,640px);overflow:visible;padding:27px 27px 22px;border:1px solid rgba(175,226,194,.30);border-radius:27px;color:var(--xy-theme-text,#edf7f0);background:rgba(15,27,21,.72);background:color-mix(in srgb,var(--xy-theme-panel,#102019) 72%,transparent);-webkit-backdrop-filter:blur(32px) saturate(1.55);backdrop-filter:blur(32px) saturate(1.55);box-shadow:0 26px 90px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.12);animation:xyockDropletRise .56s cubic-bezier(.2,.82,.22,1) both}
    .xyock-dialog-panel::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;background:linear-gradient(145deg,rgba(255,255,255,.12),transparent 34%,rgba(116,220,164,.045))}
    .xyock-dialog-panel::after{content:"";position:absolute;left:50%;bottom:-13px;width:38%;height:14px;border:1px solid rgba(135,225,179,.30);border-radius:50%;background:rgba(106,218,160,.10);filter:blur(5px);transform:translateX(-50%) scale(.2,.55);opacity:0;animation:xyockWaterRipple .72s .12s ease-out both;pointer-events:none}
    .xyock-dialog-brand{display:block;margin-bottom:14px;color:var(--xy-theme-accent,#86dfad);font-size:10px;font-weight:800;letter-spacing:.24em;text-transform:uppercase}
    .xyock-dialog-message{margin:0;color:inherit;font-size:15px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
    .xyock-dialog-input{display:block;width:100%;box-sizing:border-box;margin-top:17px;padding:12px 13px;border:1px solid rgba(178,220,193,.30);border-radius:13px;background:rgba(4,12,8,.28);color:inherit;font:inherit;font-size:14px;outline:none}
    .xyock-dialog-input:focus{border-color:var(--xy-theme-accent,#86dfad);box-shadow:0 0 0 3px rgba(112,218,159,.12)}
    .xyock-dialog-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:24px}
    .xyock-dialog-button{min-width:84px;min-height:39px;padding:9px 16px;border:1px solid rgba(186,216,196,.22);border-radius:12px;background:rgba(255,255,255,.055);color:inherit;font:inherit;font-size:13px;font-weight:650;cursor:pointer;transition:background .16s,border-color .16s,transform .16s}
    .xyock-dialog-button:hover{background:rgba(255,255,255,.11);border-color:rgba(191,232,205,.38)}.xyock-dialog-button:active{transform:scale(.97)}
    .xyock-dialog-button.primary{border-color:rgba(93,193,135,.56);background:rgba(46,131,81,.34);color:#c8f5d7}.xyock-dialog-button.primary:hover{background:rgba(56,155,96,.46)}
    .modal{background:rgba(3,8,6,.34)!important;-webkit-backdrop-filter:blur(15px) saturate(1.2)!important;backdrop-filter:blur(15px) saturate(1.2)!important}
    .modal-content,.xy-profile-dialog,.xy-file-viewer-panel,.xy-theme-dialog,dialog{background:rgba(15,26,21,.72)!important;background:color-mix(in srgb,var(--xy-theme-panel,#102019) 72%,transparent)!important;border-color:rgba(170,218,188,.25)!important;-webkit-backdrop-filter:blur(29px) saturate(1.5)!important;backdrop-filter:blur(29px) saturate(1.5)!important;box-shadow:0 24px 86px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,255,255,.08)!important;animation:xyockDropletRise .5s cubic-bezier(.2,.82,.22,1) both}
    .xy-profile-backdrop,.xy-voice-overlay,.xy-file-viewer{background:rgba(3,8,6,.32)!important;-webkit-backdrop-filter:blur(14px) saturate(1.25)!important;backdrop-filter:blur(14px) saturate(1.25)!important}
    .xy-voice-panel{background:linear-gradient(155deg,rgba(17,27,21,.78),rgba(8,13,10,.68))!important;border-color:rgba(114,195,143,.30)!important;-webkit-backdrop-filter:blur(30px) saturate(1.5)!important;backdrop-filter:blur(30px) saturate(1.5)!important;animation:xyockDropletRise .56s cubic-bezier(.2,.82,.22,1) both}
    .xy-theme-modal-backdrop{background:rgba(2,6,12,.38)!important;-webkit-backdrop-filter:blur(14px) saturate(1.25)!important;backdrop-filter:blur(14px) saturate(1.25)!important}
    .xy-ai-model-popover,.xy-reasoning-popover,.xy-sidebar-language-popover,.xy-search-pop,.xy-profile-popover,.xy-chat-menu{background:rgba(15,26,21,.70)!important;background:color-mix(in srgb,var(--xy-theme-panel,#102019) 72%,transparent)!important;border-color:rgba(170,218,188,.24)!important;-webkit-backdrop-filter:blur(27px) saturate(1.5)!important;backdrop-filter:blur(27px) saturate(1.5)!important;box-shadow:0 18px 58px rgba(0,0,0,.30)!important;animation:xyockDropletRise .42s cubic-bezier(.2,.82,.22,1) both}
    dialog::backdrop{background:rgba(3,8,6,.32);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
    body[data-xy-theme] .modal-content,body[data-xy-theme] .xy-profile-dialog,body[data-xy-theme] .xy-profile-popover,body[data-xy-theme] .xy-file-viewer-panel,body[data-xy-theme] .xy-theme-dialog,body[data-xy-theme] .xy-voice-panel{background:color-mix(in srgb,var(--xy-theme-panel,#102019) 72%,transparent)!important;border-color:rgba(170,218,188,.25)!important;-webkit-backdrop-filter:blur(30px) saturate(1.5)!important;backdrop-filter:blur(30px) saturate(1.5)!important}
    #xyProfilePopover,#xySidebarLanguagePopover,#xyReasoningPopover,#xyAiModelPopover,#xyConversationSearch,.xy-chat-menu{background:rgba(15,26,21,.72)!important;background:color-mix(in srgb,var(--xy-theme-panel,#102019) 72%,transparent)!important;border-color:rgba(170,218,188,.24)!important;-webkit-backdrop-filter:blur(28px) saturate(1.5)!important;backdrop-filter:blur(28px) saturate(1.5)!important;box-shadow:0 18px 58px rgba(0,0,0,.30)!important}
    @keyframes xyockDropletRise{0%{opacity:0;transform:translateY(19px) scale(.84,.74);border-radius:48% 52% 27px 27px}58%{opacity:1;transform:translateY(-3px) scale(1.025,1.035);border-radius:27px}78%{transform:translateY(1px) scale(.994,.99)}100%{opacity:1;transform:translateY(0) scale(1);border-radius:27px}}
    @keyframes xyockWaterRipple{0%{opacity:0;transform:translateX(-50%) scale(.2,.5)}30%{opacity:.72}100%{opacity:0;transform:translateX(-50%) scale(2.2,1.25)}}
    body.xy-light .xyock-dialog-overlay{background:rgba(226,238,231,.24)}
    body.xy-light .xyock-dialog-panel{background:rgba(247,251,248,.78);color:#17271e;border-color:rgba(69,145,100,.28)}
    body.xy-light .xyock-dialog-input{background:rgba(255,255,255,.58);color:#17271e;border-color:rgba(69,145,100,.3)}
    body.xy-light .xyock-dialog-button{background:rgba(255,255,255,.50);color:#24362a;border-color:rgba(69,145,100,.24)}
    body.xy-light .xyock-dialog-button.primary{background:rgba(83,166,112,.20);color:#215d3b}
    body.xy-light .modal-content,body.xy-light .xy-profile-dialog,body.xy-light .xy-file-viewer-panel,body.xy-light .xy-theme-dialog,body.xy-light dialog{background:rgba(247,251,248,.76)!important;color:#17271e!important;border-color:rgba(69,145,100,.24)!important}
    body.xy-light .xy-profile-backdrop,body.xy-light .xy-voice-overlay,body.xy-light .xy-file-viewer,body.xy-light .modal{background:rgba(228,239,232,.27)!important}
    body.xy-light .xy-voice-panel{background:linear-gradient(155deg,rgba(250,255,251,.82),rgba(235,245,238,.76))!important;color:#1a2c20!important}
    @media(max-width:560px){.xyock-dialog-overlay{padding:14px}.xyock-dialog-panel{padding:23px 19px 19px;border-radius:23px}.xyock-dialog-message{font-size:14px}.xyock-dialog-button{min-width:78px}}
    @media(prefers-reduced-motion:reduce){.xyock-dialog-panel,.modal-content,.xy-profile-dialog,.xy-file-viewer-panel,.xy-theme-dialog,.xy-voice-panel,.xy-ai-model-popover,.xy-reasoning-popover,.xy-sidebar-language-popover,.xy-search-pop,.xy-profile-popover,.xy-chat-menu{animation:none!important}.xyock-dialog-overlay,.xyock-dialog-button{transition:none!important}.xyock-dialog-panel::after{animation:none!important}}
  `;
  document.head.append(style);

  function showDialog(mode, message, initialValue = "") {
    return new Promise(resolve => {
      queue.push({ mode, message: String(message ?? ""), initialValue: String(initialValue ?? ""), resolve });
      if (!busy) showNext();
    });
  }
  function showNext() {
    const item = queue.shift();
    if (!item) { busy = false; return; }
    busy = true;
    const previousFocus = document.activeElement;
    const overlay = document.createElement("div");
    overlay.className = "xyock-dialog-overlay";
    const panel = document.createElement("section");
    panel.className = "xyock-dialog-panel";
    panel.setAttribute("role", item.mode === "prompt" ? "dialog" : "alertdialog");
    panel.setAttribute("aria-modal", "true");
    panel.tabIndex = -1;
    const brand = document.createElement("span");
    brand.className = "xyock-dialog-brand";
    brand.textContent = "XYOCK";
    const messageNode = document.createElement("p");
    messageNode.className = "xyock-dialog-message";
    messageNode.textContent = item.message;
    panel.append(brand, messageNode);
    let input = null;
    if (item.mode === "prompt") {
      input = document.createElement("input");
      input.className = "xyock-dialog-input";
      input.type = "text";
      input.value = item.initialValue;
      input.autocomplete = "off";
      input.setAttribute("aria-label", item.message || "입력");
      panel.append(input);
    }
    const actions = document.createElement("div");
    actions.className = "xyock-dialog-actions";
    const korean = /^ko(?:-|$)/i.test(document.documentElement.lang || navigator.language || "");
    if (item.mode !== "alert") {
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "xyock-dialog-button";
      cancel.textContent = korean ? "취소" : "Cancel";
      cancel.addEventListener("click", () => finish(item.mode === "confirm" ? false : null));
      actions.append(cancel);
    }
    const accept = document.createElement("button");
    accept.type = "button";
    accept.className = "xyock-dialog-button primary";
    accept.textContent = item.mode === "alert" ? (korean ? "확인" : "OK") : item.mode === "confirm" ? (korean ? "확인" : "Confirm") : (korean ? "확인" : "OK");
    accept.addEventListener("click", () => finish(item.mode === "prompt" ? input.value : item.mode === "confirm"));
    actions.append(accept);
    panel.append(actions);
    overlay.append(panel);
    let finished = false;
    function finish(value) {
      if (finished) return;
      finished = true;
      overlay.classList.add("is-closing");
      window.setTimeout(() => {
        overlay.remove();
        if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === "function") {
          try { previousFocus.focus({ preventScroll: true }); } catch { previousFocus.focus(); }
        }
        busy = false;
        item.resolve(value);
        showNext();
      }, 150);
    }
    overlay.addEventListener("click", event => {
      if (event.target === overlay && item.mode !== "alert") finish(item.mode === "confirm" ? false : null);
    });
    panel.addEventListener("keydown", event => {
      if (event.key === "Escape" && item.mode !== "alert") { event.preventDefault(); finish(item.mode === "confirm" ? false : null); }
      if (event.key === "Enter" && item.mode === "prompt") { event.preventDefault(); finish(input.value); }
    });
    document.body.append(overlay);
    requestAnimationFrame(() => {
      overlay.classList.add("is-open");
      if (input) { input.focus(); input.select(); } else accept.focus();
    });
  }
  window.xyockConfirm = message => showDialog("confirm", message);
  window.xyockPrompt = (message, value = "") => showDialog("prompt", message, value);
  window.xyockAlert = message => showDialog("alert", message);
  window.alert = message => { void window.xyockAlert(message); };
})();