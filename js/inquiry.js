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
  const endpoint = 'https://script.google.com/macros/s/AKfycby4VCmf920YOKHForlDWSwKfM_J3SvLnqdPa26u6AGn7XJ98zLKW2fwp5fKTOaKQt_ocw/exec';
  const submit = form.querySelector('.inquiry-submit');
  const status = document.createElement('p');
  status.className = 'inquiry-status';
  status.setAttribute('role', 'status');
  status.hidden = true;
  form.appendChild(status);
  let pending = false;
  let retryId = '';
  let previousPayload = '';
  submit.disabled = !endpoint;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || !endpoint || !form.reportValidity()) return;
    const values = new FormData(form);
    const payload = {
      company: String(values.get('company') || '').trim(),
      phone: String(values.get('phone') || '').trim(),
      message: String(values.get('message') || '').trim(),
      services: JSON.stringify(values.getAll('services')),
      website: String(values.get('website') || ''),
      origin: location.origin
    };
    if (!payload.company || !payload.message || !/^[0-9+()\s-]{7,30}$/.test(payload.phone) || payload.phone.replace(/\D/g, '').length < 7) {
      status.hidden = false;
      status.textContent = '병원·업체명, 연락처, 문의 내용을 확인해주세요.';
      return;
    }
    const serialized = JSON.stringify(payload);
    if (serialized !== previousPayload || !retryId) retryId = crypto.randomUUID();
    previousPayload = serialized;
    payload.requestId = retryId;
    pending = true;
    submit.disabled = true;
    submit.textContent = '제출 중…';
    form.setAttribute('aria-busy', 'true');
    status.hidden = false;
    status.textContent = '문의를 접수하고 있어요.';
    try {
      await sendInquiry(payload);
      form.reset();
      retryId = '';
      previousPayload = '';
      status.textContent = '문의가 접수됐습니다. 확인 후 연락드리겠습니다.';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      pending = false;
      submit.disabled = false;
      submit.innerHTML = '제출하기 <span aria-hidden="true">↗</span>';
      form.removeAttribute('aria-busy');
    }
  });

  function sendInquiry(payload) {
    return new Promise((resolve, reject) => {
      const frame = document.createElement('iframe');
      frame.name = `inquiry-${payload.requestId}`;
      frame.hidden = true;
      frame.title = '문의 접수 응답';
      const transport = document.createElement('form');
      transport.hidden = true;
      transport.method = 'POST';
      transport.action = endpoint;
      transport.target = frame.name;
      Object.entries(payload).forEach(([name, value]) => {
        const field = document.createElement('input');
        field.type = 'hidden';
        field.name = name;
        field.value = value;
        transport.appendChild(field);
      });
      const cleanup = () => {
        clearTimeout(timer);
        window.removeEventListener('message', receive);
        transport.remove();
        frame.remove();
      };
      const receive = event => {
        if (!/^https:\/\/(?:[a-z0-9-]+\.)?googleusercontent\.com$/.test(event.origin)) return;
        const result = event.data;
        if (!result || result.type !== 'medi-inquiry-result' || result.requestId !== payload.requestId) return;
        cleanup();
        if (result.ok === true) resolve();
        else reject(new Error('접수하지 못했어요. 잠시 후 다시 시도해주세요.'));
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('접수 확인이 지연되고 있어요. 잠시 후 다시 제출해주세요.'));
      }, 45000);
      window.addEventListener('message', receive);
      document.body.append(frame, transport);
      transport.submit();
    });
  }
})();
