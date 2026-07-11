const FREEDIUM_BASE = "https://freedium-mirror.cfd/";

// Build the Freedium URL from any article URL
function toFreedium(url) {
  return FREEDIUM_BASE + url;
}

// Rough check: is this likely a Medium article?
// Covers medium.com, custom subdomains (xyz.medium.com), and
// Medium-hosted publications like towardsdatascience.com, betterprogramming.pub, etc.
function looksLikeMedium(url) {
  try {
    const u = new URL(url);
    const host = u.hostname;
    const knownMediumHosts = [
      "medium.com",
      "towardsdatascience.com",
      "betterprogramming.pub",
      "levelup.gitconnected.com",
      "javascript.plainenglish.io",
      "python.plainenglish.io",
      "blog.bitsrc.io",
      "uxdesign.cc",
      "uxplanet.org",
      "codeburst.io",
      "itnext.io",
      "infosecwriteups.com",
      "aws.plainenglish.io"
    ];
    return (
      host === "medium.com" ||
      host.endsWith(".medium.com") ||
      knownMediumHosts.some((h) => host === h || host.endsWith("." + h))
    );
  } catch {
    return false;
  }
}

// 1) Click the toolbar icon -> open the current tab's article in Freedium
chrome.action.onClicked.addListener((tab) => {
  if (!tab || !tab.url || !tab.url.startsWith("http")) return;
  chrome.tabs.create({
    url: toFreedium(tab.url),
    index: tab.index + 1
  });
});

// 2) Right-click any link -> "Open link in Freedium"
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "open-link-in-freedium",
    title: "Open link in Freedium",
    contexts: ["link"]
  });
  chrome.contextMenus.create({
    id: "open-page-in-freedium",
    title: "Open this page in Freedium",
    contexts: ["page"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  let target = null;
  if (info.menuItemId === "open-link-in-freedium" && info.linkUrl) {
    target = info.linkUrl;
  } else if (info.menuItemId === "open-page-in-freedium" && info.pageUrl) {
    target = info.pageUrl;
  }
  if (target && target.startsWith("http")) {
    chrome.tabs.create({
      url: toFreedium(target),
      index: tab ? tab.index + 1 : undefined
    });
  }
});

// 3) Badge hint: show a small "F" badge when you're on a Medium page
function updateBadge(tabId, url) {
  if (url && looksLikeMedium(url)) {
    chrome.action.setBadgeText({ tabId, text: "F" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#1a8917" });
  } else {
    chrome.action.setBadgeText({ tabId, text: "" });
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" || changeInfo.url) {
    updateBadge(tabId, tab.url);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    updateBadge(tabId, tab.url);
  } catch {
    // tab may have closed
  }
});
