// Theme Reset Script
// Run this in Chrome's console to reset to default theme

localStorage.removeItem('amc-theme');
localStorage.removeItem('theme-editor-draft');
localStorage.removeItem('theme-editor-snapshot');

// Force reload with clean state
window.location.reload();
