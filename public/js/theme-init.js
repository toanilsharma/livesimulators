document.documentElement.classList.add('js-enabled');
try {
  if (localStorage.getItem('livesimulators_theme') === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  }
} catch (e) {}
