const introLogo = document.querySelector(".portal-intro-logo img");
const introAnimation = document.querySelector(".portal-intro-logo source");
const introAnimationUrl = new URL(introAnimation.srcset, document.baseURI).href;

function settleIntroLogo() {
  if (introLogo.currentSrc !== introAnimationUrl) return;

  // The supplied animation plays once and lasts 13,208 ms. Restore the lineup after its closing wordmark.
  window.setTimeout(() => introAnimation.remove(), 13208);
  introLogo.removeEventListener("load", settleIntroLogo);
}

introLogo.addEventListener("load", settleIntroLogo);
introLogo.addEventListener("error", () => introAnimation.remove(), { once: true });
if (introLogo.complete && introLogo.naturalWidth) settleIntroLogo();

