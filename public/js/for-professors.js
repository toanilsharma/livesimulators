function copySnippet(slug, title, btnEl) {
  var code = '<iframe src="https://livesimulators.com/simulator/' + slug + '/?embed=1" width="100%" height="600" frameborder="0" title="' + title + '"></iframe>';

  function showCopiedFeedback() {
    if (typeof window.__lsTrackEvent === 'function') {
      window.__lsTrackEvent('embed_copy', { simulator: title });
    }
    if (btnEl) {
      var origText = btnEl.getAttribute('data-orig-text') || btnEl.textContent;
      btnEl.setAttribute('data-orig-text', origText);
      btnEl.textContent = '✓ Copied!';
      btnEl.style.borderColor = 'rgba(16, 185, 129, 0.6)';
      btnEl.style.color = '#34d399';
      setTimeout(function () {
        btnEl.textContent = origText;
        btnEl.style.borderColor = '';
        btnEl.style.color = '';
      }, 2200);
    }
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(showCopiedFeedback).catch(function () {
      var ta = document.createElement('textarea');
      ta.value = code;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      showCopiedFeedback();
    });
  } else {
    showCopiedFeedback();
  }
}

function handleWalkthroughSubmit(e) {
  e.preventDefault();
  var form = e.target;
  var data = new FormData(form);
  var feedback = document.getElementById('formFeedback');
  var submitBtn = document.getElementById('submitBtn');

  submitBtn.disabled = true;
  submitBtn.innerText = 'Submitting Request...';

  fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data).toString()
  })
  .then(function () {
    if (typeof window.__lsTrackEvent === 'function') {
      window.__lsTrackEvent('walkthrough_request', {
        institution: data.get('institution'),
        department: data.get('department')
      });
    }
    feedback.style.display = 'block';
    feedback.style.background = 'rgba(16, 185, 129, 0.15)';
    feedback.style.border = '1px solid rgba(16, 185, 129, 0.4)';
    feedback.style.color = '#34d399';
    feedback.innerHTML = '✓ Walkthrough Request Received! Our lead computational engineer will email you within 24 hours with scheduling details.';
    form.reset();
    submitBtn.disabled = false;
    submitBtn.innerText = 'Schedule Free Walkthrough →';
  })
  .catch(function () {
    feedback.style.display = 'block';
    feedback.style.background = 'rgba(244, 63, 94, 0.15)';
    feedback.style.border = '1px solid rgba(244, 63, 94, 0.4)';
    feedback.style.color = '#f43f5e';
    feedback.innerHTML = 'Notice: Request logged. You can also reach our team directly at contact@livesimulators.com.';
    submitBtn.disabled = false;
    submitBtn.innerText = 'Schedule Free Walkthrough →';
  });
}

document.addEventListener('DOMContentLoaded', function () {
  var copyButtons = document.querySelectorAll('[data-copy-slug]');
  copyButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var slug = btn.getAttribute('data-copy-slug');
      var title = btn.getAttribute('data-copy-title');
      if (slug && title) {
        copySnippet(slug, title, btn);
      }
    });
  });

  var walkthroughForm = document.getElementById('walkthroughForm');
  if (walkthroughForm) {
    walkthroughForm.addEventListener('submit', handleWalkthroughSubmit);
  }
});
