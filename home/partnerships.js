for (const form of document.querySelectorAll('.partnership-form')) {
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.partnership-status');

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;

    button.disabled = true;
    status.removeAttribute('data-error');
    status.textContent = 'Sending…';
    const retry = 'Could not send your enquiry. Your details are still here; please try again.';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams(new FormData(form)),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.message) {
        status.setAttribute('data-error', '');
        status.textContent = result?.message || retry;
        return;
      }
      form.reset();
      status.textContent = result.message;
    } catch {
      status.setAttribute('data-error', '');
      status.textContent = retry;
    } finally {
      button.disabled = false;
    }
  });
}
