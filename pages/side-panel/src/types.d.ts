/// <reference types="chrome" />

declare namespace Chrome {
  export interface Chrome {
    runtime: typeof chrome.runtime;
    tabs: typeof chrome.tabs;
    windows: typeof chrome.windows;
    sidePanel: typeof chrome.sidePanel;
    storage: typeof chrome.storage;
    debugger: typeof chrome.debugger;
  }
}

declare const chrome: Chrome.Chrome;