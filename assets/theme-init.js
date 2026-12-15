/* Applies the saved colour scheme before first paint (moved out of index.html
   so the page can run under a strict Content-Security-Policy). */
(function () {
  try {
    var userChoice = localStorage.getItem('om_theme_user_selected');
    var saved = localStorage.getItem('om_theme');
    if (userChoice === 'true' && saved === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  } catch (e) {}
})();
