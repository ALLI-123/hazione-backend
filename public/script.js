const form = document.getElementById('contactForm');
const status = document.getElementById('formStatus');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  status.textContent = 'Sending...';

  const data = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    service: form.service.value,
    message: form.message.value.trim(),
    phone: '+2348163035778'
  };

  try {
    const res = await fetch('https://hazione-technologies.onrender.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (res.ok) {
      status.textContent = 'Thanks — your message has been sent.';
      form.reset();
    } else {
      status.textContent = 'Error sending message.';
    }
  } catch (err) {
    status.innerHTML = 'Could not reach server. <a href="mailto:izzyincorporation@gmail.com">Email us directly</a>';
  }
});
