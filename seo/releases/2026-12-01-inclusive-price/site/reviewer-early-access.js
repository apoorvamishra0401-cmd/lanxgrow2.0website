const reviewerForm = document.getElementById('reviewer-interest');
if (reviewerForm) {
  const phoneField = reviewerForm.elements.namedItem('phone');
  const emailField = reviewerForm.elements.namedItem('email');
  const status = document.getElementById('reviewer-status');
  const draft = document.getElementById('reviewer-draft');
  reviewerForm.querySelector('button').disabled = false;

  reviewerForm.addEventListener('input', () => {
    phoneField.setCustomValidity('');
    status.hidden = true;
    draft.hidden = true;
    draft.removeAttribute('href');
  });

  reviewerForm.addEventListener('submit', event => {
    event.preventDefault();
    const phone = phoneField.value.trim();
    const digits = phone.replace(/[^0-9]/g, '');
    if (!/^\+?[0-9 ().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      phoneField.setCustomValidity('Enter a valid phone number, including the country code if needed.');
      phoneField.reportValidity();
      return;
    }
    const subject = 'Human interview review — early access';
    const body = ['Please add me to the Human Interview Review early-access list.', '', 'Phone: ' + phone, 'Email: ' + emailField.value.trim(), '', 'I’d like launch updates via WhatsApp and email.'].join('\n');
    draft.href = 'mailto:official@lanxgrow.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    draft.hidden = false;
    status.textContent = 'Your request is ready. Open and send the email draft. Once we receive it, we’ll send launch updates via WhatsApp and email.';
    status.hidden = false;
  });
}
