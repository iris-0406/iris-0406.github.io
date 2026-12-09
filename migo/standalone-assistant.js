"use strict";

function initStandaloneAssistant(workspace, user, workspacePath, returnToLogin, isEmployee, view) {
  const splitView = view !== "single";
  const updatedLayout = !view || view === "split-preview";
  const template = splitView ? "standalone-assistant-split-template" : "standalone-assistant-template";
  const chat = byId("employee-chat-view");
  workspace.classList.add("standalone-assistant");
  workspace.classList.toggle("assistant-split", splitView);
  if (updatedLayout) workspace.classList.add("assistant-split-preview");
  for (const child of workspace.children) child.hidden = true;
  workspace.prepend(byId(template).content.cloneNode(true));
  document.title = "MiGo · 员工服务助手";

  const heading = byId("employee-chat-title");
  const titlebar = byId("assistant-titlebar");
  byId("assistant-chat-slot").append(chat);
  if (splitView) {
    heading.replaceChildren("和 ", createMiGoWordmark(), " 聊聊");
    byId("assistant-chat-heading").prepend(heading);
    chat.prepend(titlebar);
  } else {
    titlebar.prepend(heading);
  }

  const menu = byId("assistant-menu");
  const menuPanel = byId("assistant-menu-panel");
  const learningEntry = workspace.querySelector(".learning-guide-entry-inline");
  if (learningEntry) menuPanel.append(learningEntry);
  byId("assistant-workspace-link").href = workspacePath;
  renderNameWithExample(byId("assistant-account-name"), user.name);
  const accountAvatar = byId("assistant-account-avatar");
  accountAvatar.textContent = Array.from(user.name)[0];
  if (updatedLayout) {
    const messageAvatar = accountAvatar.cloneNode(true);
    messageAvatar.removeAttribute("id");
    messageAvatar.classList.add("assistant-message-avatar");
    byId("chat-user-avatar").content.replaceChildren(messageAvatar);
  }
  menuPanel.append(byId("logout"), byId("account-feedback"));

  const history = byId("assistant-history-dropdown");
  const historyToggle = byId("chat-history-toggle");
  historyToggle.textContent = "历史咨询";
  history.append(historyToggle, byId("chat-history"));
  const newButton = byId("chat-new");
  newButton.lastChild.textContent = "新咨询";
  newButton.classList.replace("secondary", "primary");
  history.after(newButton);

  document.addEventListener("pointerdown", event => {
    if (!history.contains(event.target) && historyToggle.getAttribute("aria-expanded") === "true") {
      historyToggle.click();
    }
    if (menu && !menu.contains(event.target)) menu.open = false;
  });
  history.addEventListener("keydown", event => {
    if (event.key !== "Escape" || historyToggle.getAttribute("aria-expanded") !== "true") return;
    event.preventDefault();
    historyToggle.click();
    historyToggle.focus();
  });
  if (menu) {
    const menuToggle = menu.querySelector("summary");
    menu.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !menu.open) return;
      event.preventDefault();
      menu.open = false;
      menuToggle.focus();
    });
    menuPanel.addEventListener("click", event => {
      if (!event.target.closest("[data-chat-question]")) return;
      menu.open = false;
      menuToggle.focus();
    });
  }

  const thinking = byId("assistant-thinking");
  let onWelcome;
  let onWaiting;
  if (splitView) {
    byId("chat-welcome").replaceChildren(byId("standalone-assistant-split-welcome").content.cloneNode(true));
    renderNameWithExample(byId("assistant-welcome-name"), user.name);
    chat.querySelector(".chat-disclosure").textContent = "回答会附上制度依据。需要人工协助时，可在回答下方转工单。";
    ({ onWelcome, onWaiting } = initSplitAssistantMotion(thinking, user, updatedLayout));
    if (updatedLayout) {
      const updateMotion = onWelcome;
      const updateLayout = initSplitAssistantPreview(newButton);
      onWelcome = isWelcome => {
        updateLayout(isWelcome);
        updateMotion(isWelcome);
      };
    }
  } else {
    byId("chat-form").prepend(thinking);
    const intro = byId("assistant-intro");
    intro.classList.add("intro-art");
    intro.append(byId("standalone-assistant-intro-template").content.cloneNode(true));
    onWelcome = initAssistantIntro(user.account);
    onWaiting = isWaiting => { thinking.hidden = !isWaiting; };
  }
  initEmployeeChat(returnToLogin, isEmployee, {
    page: view ? `/assistant?view=${view}` : "/assistant",
    showConversationTitle: false,
    assistantByline: "基于公司已发布制度与个人记录",
    showCountAfter: updatedLayout ? 1800 : 0,
    onWelcome,
    onWaiting,
  });
  heading.focus();
}

function initSplitAssistantPreview(newButton) {
  const form = byId("chat-form");
  byId("chat-question").rows = 1;
  const thread = byId("chat-thread");
  const examples = thread.querySelector(".chat-examples");
  form.after(form.querySelector(".chat-disclosure"));

  const roleTitle = document.querySelector(".assistant-characters-title");
  const roleLink = document.createElement("a");
  roleLink.className = "assistant-characters-title assistant-characters-link";
  roleLink.href = "index.html";
  const arrow = document.createElement("span");
  arrow.className = "assistant-characters-link-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  roleLink.append(...roleTitle.childNodes, arrow);
  roleTitle.replaceWith(roleLink);

  return isWelcome => {
    newButton.classList.toggle("secondary", isWelcome);
    newButton.classList.toggle("primary", !isWelcome);
    const focused = document.activeElement;
    if (isWelcome && form.parentElement !== examples.parentElement) {
      examples.before(form);
    } else if (!isWelcome && form.parentElement === examples.parentElement) {
      thread.after(form);
    }
    if (form.contains(focused) && document.activeElement !== focused) focused.focus({ preventScroll: true });
  };
}

const assistantCharacters = {
  m: { name: "M", specialty: "工具与资料", greeting: "我是 M，工具资料问题来问我" },
  i: { name: "i", specialty: "年假与试用期", greeting: "我是 i，年假和试用期问题来找我" },
  g: { name: "G", specialty: "账号与权限", greeting: "我是 G，账号和权限问题我来处理" },
  o: { name: "o", specialty: "差旅与报销", greeting: "我是 o，差旅和报销问题咨询我" },
};

function defaultAssistantCharacter({ department = "", role = "" }) {
  if (/系统管理员/i.test(role)) return "g";
  if (/人力|人事|招聘|\bHR\b/i.test(department) || /\bHR\b/i.test(role)) return "i";
  if (/财务|财会|会计|出纳|行政|Finance|Accounting/i.test(department)) return "o";
  if (/信息化|系统运维|IT\s*支持|IT\s*运维/i.test(department)) return "g";
  return "m";
}

function initSplitAssistantMotion(thinking, user, includeRoleSpecialty) {
  const lead = byId("assistant-lead");
  const team = byId("assistant-team");
  const greeting = byId("assistant-greeting");
  const greetingCopy = greeting.querySelector(".assistant-greeting-copy");
  const greetingStatus = byId("assistant-greeting-status");
  const greetingShape = greeting.querySelector("svg");
  const greetingOutline = greetingShape.querySelector(".assistant-greeting-outline");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 48rem)");
  let active = defaultAssistantCharacter(user);
  let assets;
  let portrait;
  let loading = false;
  let loadFailed = false;
  let playWhenReady = false;
  let greetingRequested = false;
  let greetingTimer;
  let idleTimer;
  const idleActions = ["gesture", "glance", "signature"];
  let idleCycle = 0;
  let isWelcome;

  new ResizeObserver(([entry]) => {
    const width = Math.max(52, entry.target.offsetWidth);
    greetingShape.setAttribute("viewBox", `0 0 ${width} 40`);
    greetingOutline.setAttribute("d", `M17 1.25H${width - 17}a15.75 15.75 0 0 1 0 31.5H21c-3.2 0-6.3 2.4-10.3 5.7-1 .8-2.4-.1-2.15-1.34l1.13-6.15A15.75 15.75 0 0 1 17 1.25Z`);
  }).observe(greeting);

  function mountPortrait() {
    if (!assets) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    portrait = migoPortraitMotion.prepare(canvas, active, assets, progress => {
      if (greetingRequested && progress >= .15) showGreeting();
    });
    if (!portrait) return;
    lead.replaceChildren(canvas);
    lead.classList.add("has-motion-portrait");
  }

  function playPortrait(restart = false, variant = "signature") {
    if (!isWelcome || !wide.matches || reducedMotion.matches || loadFailed || typeof migoPortraitMotion === "undefined") return;
    if (portrait) return portrait.play(restart, variant);
    playWhenReady = true;
    if (loading) return;
    loading = true;
    migoPortraitMotion.load("assets/migo-bot-portraits-v2.png", "assets/migo-portrait-rig.png").then(loaded => {
      assets = loaded;
      mountPortrait();
      if (!portrait) throw new Error("Portrait canvas unavailable");
      if (playWhenReady && isWelcome && !document.hidden && wide.matches && !reducedMotion.matches) portrait.play(false, variant);
      playWhenReady = false;
    }).catch(() => {
      loadFailed = true;
      playWhenReady = false;
      if (greetingRequested && wide.matches) showGreeting(true);
    });
  }

  function clearGreeting() {
    clearTimeout(greetingTimer);
    clearTimeout(idleTimer);
    greetingRequested = false;
    greeting.removeAttribute("data-visible");
    greetingStatus.textContent = "";
  }

  function showGreeting(showAll = false) {
    clearTimeout(greetingTimer);
    greetingRequested = false;
    greetingStatus.textContent = assistantCharacters[active].greeting;
    greeting.setAttribute("data-visible", "");
    const characters = [...greetingCopy.children];
    let index = 0;

    function hold() {
      greetingTimer = setTimeout(() => {
        clearGreeting();
        if (isWelcome && wide.matches && !document.hidden && !reducedMotion.matches && !loadFailed) {
          idleTimer = setTimeout(() => {
            greet(false, idleActions[idleCycle]);
            idleCycle = (idleCycle + 1) % idleActions.length;
          }, 2500);
        }
      }, 4500);
    }

    function typeNext() {
      characters[index++].setAttribute("data-typed", "");
      if (index === characters.length) hold();
      else greetingTimer = setTimeout(typeNext, 95);
    }

    if (showAll) {
      for (const character of characters) character.setAttribute("data-typed", "");
      hold();
    } else {
      typeNext();
    }
  }

  function greet(restart = false, variant = "signature") {
    if (!wide.matches || document.hidden) return;
    if (!restart && (greetingRequested || greeting.hasAttribute("data-visible"))) return;
    clearGreeting();
    greetingCopy.replaceChildren(...Array.from(assistantCharacters[active].greeting, letter => {
      const character = document.createElement("span");
      character.textContent = letter;
      return character;
    }));
    if (reducedMotion.matches) {
      showGreeting(true);
      return;
    }
    if (!isWelcome || loadFailed || typeof migoPortraitMotion === "undefined") {
      showGreeting();
      return;
    }
    greetingRequested = true;
    playPortrait(restart, variant);
  }

  function renderCharacters() {
    const { name } = assistantCharacters[active];
    lead.dataset.character = active;
    lead.setAttribute("aria-label", `当前角色 ${name}，播放介绍`);
    portrait?.seek(0);
    portrait = undefined;
    lead.replaceChildren();
    lead.classList.remove("has-motion-portrait");
    if (wide.matches && !reducedMotion.matches) mountPortrait();

    team.replaceChildren(...Object.entries(assistantCharacters).filter(([key]) => key !== active).map(([key, character]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "assistant-portrait";
      button.dataset.character = key;
      const action = `切换到角色 ${character.name}`;
      button.setAttribute("aria-label", includeRoleSpecialty ? `${action} · ${character.specialty}` : action);
      return button;
    }));
  }

  lead.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" || event.pointerType === "pen") greet();
  });
  lead.addEventListener("click", () => greet(true));
  team.addEventListener("click", event => {
    const button = event.target.closest("button[data-character]");
    if (!button) return;
    clearGreeting();
    active = button.dataset.character;
    idleCycle = 0;
    renderCharacters();
    if (event.detail === 0) lead.focus({ preventScroll: true });
    greet(true);
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      clearTimeout(idleTimer);
      playWhenReady = false;
      portrait?.seek(0);
      if (greetingRequested || greeting.hasAttribute("data-visible")) showGreeting(true);
    } else if (wide.matches) {
      if (!portrait && isWelcome) mountPortrait();
      if (isWelcome) greet(true);
    }
  });
  wide.addEventListener("change", () => {
    if (wide.matches) greet();
    else {
      playWhenReady = false;
      clearGreeting();
      portrait?.seek(0);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (isWelcome) greet();
      return;
    }
    playWhenReady = false;
    clearGreeting();
    portrait?.seek(0);
  });

  renderCharacters();
  return {
    onWelcome(showWelcome) {
      if (isWelcome === showWelcome) return;
      isWelcome = showWelcome;
      idleCycle = 0;
      lead.classList.toggle("is-conversing", !showWelcome);
      playWhenReady = false;
      clearGreeting();
      portrait?.seek(0);
      greet(true);
    },
    onWaiting(isWaiting) { thinking.hidden = !isWaiting; },
  };
}
