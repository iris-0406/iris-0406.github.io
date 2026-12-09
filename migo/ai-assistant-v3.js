"use strict";

const scenarios = {
  balance: {
    question: "我还有几天年假？",
    answer: "你的可用年假余额为 5 天（示例）。计划休假前，可以到「我的年假」核对最新余额。",
    source: "「我的年假」",
    excerpt: "本演示使用一条示例余额记录，实际查询以本人在系统中的记录为准。",
  },
  onboarding: {
    question: "我的入职任务在哪里看？",
    answer: "登录工作空间后，打开「工单与入职 → 入职任务」，查看分派给你的任务和进度。完成后，可以在任务列表中确认完成。",
    source: "工作空间 · 入职任务",
    excerpt: "任务列表显示分派给你的任务。外部系统的开通状态以实际结果为准。",
  },
  product: {
    question: "产品资料去哪里找？",
    answer: "从团队知识库打开「产品中心」，在「当前版本」找功能说明、设计稿和发布记录。想了解最近改了什么，可以先看发布记录。",
    source: "《产品知识库使用指南》",
    excerpt: "产品中心按版本归档功能说明与发布记录。项目资料由对应项目成员维护。",
  },
  hr: {
    question: "试用期可以申请年假吗？",
    answer: "试用期也可以提交年假申请。先在「我的年假」确认可用余额，再和直属负责人确认休假安排。",
    source: "《休假管理办法》· 年假申请",
    excerpt: "示例企业的试用期员工适用同一申请流程，年假按系统记录的可用余额审批。",
  },
  system: {
    question: "如何申请系统权限？",
    answer: "在「服务台 → 权限申请」选择系统、填写用途和使用期限，再提交给对应负责人审批。如果你找不到所需系统，可以联系 IT 服务台。",
    source: "《系统权限申请指引》· 访问权限",
    excerpt: "申请单须注明目标系统、权限用途和所需期限，经负责人审批后由系统管理员配置。",
  },
  office: {
    question: "出差打车怎么报销？",
    answer: "先保留电子发票和行程单。在「费用报销」选择「差旅交通」，关联出差申请并上传凭证，再提交审批。",
    source: "《差旅费用报销指引》· 市内交通",
    excerpt: "差旅期间的网约车费用需关联出差单，并提供有效发票及行程明细。",
  },
};

const transcript = document.querySelector("#case-transcript");
const scenarioButtons = [...document.querySelectorAll("[data-scenario]")];
const stackedDemo = window.matchMedia("(max-width: 53rem)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

const topics = {
  balance: { title: "HR · 年假余额", style: "hr" },
  onboarding: { title: "HR · 入职任务", style: "hr" },
  product: { title: "产品学习", style: "product" },
  hr: { title: "HR · 休假制度", style: "hr" },
  system: { title: "系统权限", style: "system" },
  office: { title: "行政与费用", style: "office" },
};

const responderNames = { product: "M", hr: "i", system: "G", office: "o" };

function createReply(key) {
  const { answer, source, excerpt } = scenarios[key];
  const { title, style } = topics[key];
  const article = element("article", "case-reply role-" + style);
  const avatar = element("span", "case-avatar");
  avatar.setAttribute("aria-hidden", "true");
  const body = element("div", "case-answer-body");
  const topic = element("section", "site-chat-topic");
  const evidence = element("details");
  evidence.append(element("summary", "", "查看示例依据 " + source), element("p", "", excerpt));
  topic.append(element("h4", "site-chat-topic-title", title), element("p", "", answer), evidence);
  body.append(element("h3", "migo-wordmark", responderNames[style]), topic);
  article.append(avatar, body);
  return article;
}

function showScenario(key) {
  const combined = key === "handoff";
  const question = combined ? "我还有几天年假？出差打车怎么报销？" : scenarios[key].question;
  const replies = combined ? ["balance", "office"] : [key];
  transcript.replaceChildren(element("p", "case-question", question), ...replies.map(createReply));
  for (const button of scenarioButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.scenario === key));
  }
}

function scrollToTranscript() {
  transcript.scrollIntoView({ block: "start", behavior: reducedMotion.matches ? "instant" : "smooth" });
}

for (const button of scenarioButtons) {
  button.addEventListener("click", () => {
    showScenario(button.dataset.scenario);
    if (stackedDemo.matches) scrollToTranscript();
  });
}
for (const link of document.querySelectorAll("[data-try]")) {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showScenario(link.dataset.try);
    if (window.location.hash !== "#try") history.pushState(null, "", "#try");
    if (stackedDemo.matches) {
      transcript.focus({ preventScroll: true });
      scrollToTranscript();
      return;
    }
    document.querySelector("#try").scrollIntoView({ block: "start" });
    document.querySelector("#demo-title").focus({ preventScroll: true });
  });
}
const initialScenario = new URLSearchParams(window.location.search).get("scenario");
showScenario(scenarioButtons.some(button => button.dataset.scenario === initialScenario) ? initialScenario : "handoff");

createIntroPlayer({
  poster: document.querySelector("#case-intro-image"),
  video: document.querySelector("#case-intro-video"),
  canvas: document.querySelector("#case-intro-canvas"),
  wordmark: document.querySelector("#case-intro-wordmark"),
  control: document.querySelector("#case-intro-control"),
  soundControl: document.querySelector("#case-intro-sound"),
  motion: reducedMotion,
  holdLastFrame: true,
});

if (typeof migoPortraitMotion !== "undefined") {
  const greetingTemplate = document.querySelector("#case-greeting-template");
  migoPortraitMotion.load("assets/migo-bot-portraits-v2.png", "assets/migo-portrait-rig.png").then((assets) => {
    for (const button of document.querySelectorAll(".case-figure[data-character]")) {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      const greetingLayer = element("span", "case-greeting-layer");
      const bubble = greetingTemplate.content.firstElementChild.cloneNode(true);
      greetingLayer.setAttribute("aria-hidden", "true");
      greetingLayer.append(bubble);

      const player = migoPortraitMotion.prepare(canvas, button.dataset.character, assets, (progress) => {
        greetingLayer.style.transform = canvas.style.transform;
        bubble.toggleAttribute("data-visible", progress >= 0.24 && progress < 0.9);
      });
      if (!player) continue;
      greetingLayer.style.transformOrigin = canvas.style.transformOrigin;
      button.append(canvas, greetingLayer);
      button.classList.add("has-motion-portrait");

      function updateMotionPreference() {
        button.disabled = reducedMotion.matches;
        if (reducedMotion.matches) player.seek(0);
      }

      button.closest(".case-role").addEventListener("pointerenter", (event) => {
        if (!button.disabled && (event.pointerType === "mouse" || event.pointerType === "pen")) player.play();
      });
      button.addEventListener("focus", () => {
        if (!button.disabled && button.matches(":focus-visible")) player.play();
      });
      button.addEventListener("click", () => {
        if (!button.disabled) player.play(true);
      });
      reducedMotion.addEventListener("change", updateMotionPreference);
      updateMotionPreference();
    }
  }).catch(() => {
    // Keep the static portraits if the animation assets are unavailable.
  });
}
