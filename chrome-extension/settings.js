export const DEFAULT_SETTINGS = {
  serverUrl: "http://192.168.1.88:8000",
  apiKey: "",
  botName: "Meeting Bot",
  transcription: "openrouter", // "openrouter", "default" (chosen by the server) or "none"
  model: "microsoft/mai-transcribe-2.5",
  language: "", // ISO 639-1 code, empty for automatic detection
};

// Same languages as the dashboard's "Create Bot" window
export const LANGUAGES = ["it", "en", "fr", "de", "es", "pt", "nl", "pl", "ro", "ru", "uk", "el", "tr", "ar", "he", "hi", "zh", "ja", "ko", "sv", "da", "no", "fi", "cs", "hu"];

export const loadSettings = () => chrome.storage.local.get(DEFAULT_SETTINGS);
export const saveSettings = (settings) => chrome.storage.local.set(settings);

/** Host permission needed to call the server. Match patterns without a port cover every port. */
export function serverPermission(serverUrl) {
  const { protocol, hostname } = new URL(serverUrl);
  return { origins: [`${protocol}//${hostname}/*`] };
}

export function fillLanguages(select, selected) {
  const names = new Intl.DisplayNames([chrome.i18n.getUILanguage()], { type: "language" });
  select.add(new Option(chrome.i18n.getMessage("languageAuto"), ""));
  for (const code of LANGUAGES) select.add(new Option(names.of(code), code));
  select.value = selected;
}

/** Fills the texts of a page: <element data-i18n="messageName">. */
export function localizePage() {
  document.documentElement.lang = chrome.i18n.getUILanguage();
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = chrome.i18n.getMessage(element.dataset.i18n);
  }
}
