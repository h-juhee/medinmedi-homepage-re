(() => {
  const dialog = document.getElementById('inquiry-dialog');
  const form = document.getElementById('inquiry-form');
  if (!dialog || !form) return;
  let opener;
  document.querySelectorAll('[data-channel-link]').forEach(trigger => {
    trigger.removeAttribute('target');
    trigger.removeAttribute('rel');
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('tabindex', '0');
    trigger.setAttribute('aria-label', '상담 문의창 열기');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);
    const open = event => {
      event.preventDefault();
      if (dialog.open) return;
      opener = trigger;
      dialog.showModal();
      document.documentElement.classList.add('inquiry-open');
      document.documentElement.classList.remove('has-custom-cursor');
      dialog.scrollTop = 0;
      document.getElementById('inquiry-title').focus({ preventScroll: true });
    };
    trigger.addEventListener('click', open);
    trigger.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') open(event);
    });
  });
  dialog.querySelector('.inquiry-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('inquiry-open');
    opener?.focus({ preventScroll: true });
  });
  const submit = form.querySelector('.inquiry-submit');
  const status = document.createElement('p');
  status.className = 'inquiry-status';
  status.setAttribute('role', 'status');
  status.hidden = true;
  form.appendChild(status);
  let pending = false;
  submit.disabled = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    const values = new FormData(form);
    const payload = {
      company: String(values.get('company') || '').trim(),
      phone: String(values.get('phone') || '').trim(),
      message: String(values.get('message') || '').trim()
    };
    if (!payload.company || !payload.message || !/^[0-9+()\s-]{7,30}$/.test(payload.phone) || payload.phone.replace(/\D/g, '').length < 7) {
      status.hidden = false;
      status.textContent = '병원·업체명, 연락처, 문의 내용을 확인해주세요.';
      return;
    }
    pending = true;
    submit.disabled = true;
    submit.textContent = '제출 중…';
    form.setAttribute('aria-busy', 'true');
    status.hidden = false;
    status.textContent = '데모 제출 중입니다.';
    await new Promise(resolve => setTimeout(resolve, 800));
    form.reset();
    status.textContent = '데모 제출이 완료됐습니다. 실제 문의는 접수되지 않았습니다.';
    pending = false;
    submit.disabled = false;
    submit.innerHTML = '제출하기 <span aria-hidden="true">↗</span>';
    form.removeAttribute('aria-busy');
  });
})();
