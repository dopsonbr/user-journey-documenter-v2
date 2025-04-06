/**
 * User Journey Documenter - DevTools Panel
 * 
 * Creates a panel in the Chrome DevTools for visualizing user journeys.
 */

// Create a panel in the Chrome DevTools
chrome.devtools.panels.create(
  "User Journey", // Panel title
  "icons/icon48.png", // Panel icon
  "panel/panel.html", // Panel HTML page
  (panel) => {
    // Panel created callback
    console.log("User Journey Documenter panel created");
    
    // You can add event listeners for the panel here if needed
    panel.onShown.addListener((window) => {
      console.log("Panel shown");
    });
    
    panel.onHidden.addListener(() => {
      console.log("Panel hidden");
    });
  }
);
