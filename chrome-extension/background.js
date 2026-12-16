import { forgetTabLink, rememberTabLink } from "./meetings.js";

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url) rememberTabLink(tabId, changeInfo.url);
});

chrome.tabs.onRemoved.addListener((tabId) => forgetTabLink(tabId));

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.runtime.openOptionsPage();
});
