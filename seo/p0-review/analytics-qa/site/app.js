const rounds = document.querySelectorAll('[data-round]');
if (rounds.length) {
  const prompts = {
    HR: 'What made you apply for this role, and when have you used a skill it calls for?',
    'Hiring manager': 'What did you do when your team was close to missing a deadline?',
    Founder: 'You have one week and no clear brief. How would you decide what to build first?',
    Client: 'The client wants to add a task two days before delivery. How would you respond?'
  };
  for (const button of rounds) {
    button.addEventListener('click', () => {
      for (const option of rounds) option.setAttribute('aria-pressed', String(option === button));
      document.querySelector('#round-question').textContent = prompts[button.dataset.round];
    });
  }
}
const start = document.querySelector('#start');
if (start) {
  const stage = new URLSearchParams(location.search).get('stage');
  const selectedStage = Array.from(start.elements).find(
    field => field.name === 'stage' && field.value === stage
  );
  if (selectedStage) selectedStage.checked = true;

  const tracks = {
    early: ['What type of role are you preparing for?', 'Tell me about one project you worked on.', 'What was your part in that project?', 'What would you like to explain more clearly in your next interview?'],
    work: ['What role are you preparing to interview for?', 'Tell me about a recent problem you helped solve.', 'What did you decide to do, and why?', 'Which part of your experience is hardest to explain in an interview?']
  };
  const session = document.querySelector('#session');
  const review = document.querySelector('#review');
  const question = document.querySelector('#question');
  const response = document.querySelector('#response');
  const next = document.querySelector('#next');
  let questions, answers, index, timer, deadline;
  let qaAttempt = 0;
  const emitWarmUp = event => window.dispatchEvent(new CustomEvent("lanxgrow:warm-up", { detail: { event, attempt: qaAttempt } }));
  function showQuestion() {
    document.querySelector('#step').textContent = 'Question ' + (index + 1) + ' of ' + questions.length;
    question.textContent = questions[index];
    response.value = '';
    next.textContent = index === questions.length - 1 ? 'Finish warm-up' : 'Next question →';
    question.focus();
  }
  function finish() {
    clearInterval(timer);
    emitWarmUp("quick_interview_completed");
    session.hidden = true;
    review.hidden = false;
    const answerList = document.querySelector('#answers');
    answerList.replaceChildren();
    for (const [position, answer] of answers.entries()) {
      if (!answer) continue;
      const item = document.createElement('p');
      const label = document.createElement('strong');
      label.textContent = questions[position];
      item.append(label, document.createElement('br'), answer);
      answerList.append(item);
    }
    review.querySelector('h2').focus();
  }
  function updateTimer() {
    const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    document.querySelector('#clock').textContent = remaining === 60 ? '1:00' : '0:' + String(remaining).padStart(2, '0');
    if (!remaining) {
      answers[index] = response.value.trim();
      finish();
    }
  }
  start.addEventListener('submit', event => {
    event.preventDefault();
    questions = tracks[new FormData(start).get('stage')];
    qaAttempt += 1;
    emitWarmUp("quick_interview_started");
    answers = [];
    index = 0;
    deadline = Date.now() + 60000;
    start.hidden = true;
    review.hidden = true;
    session.hidden = false;
    showQuestion();
    updateTimer();
    timer = setInterval(updateTimer, 250);
  });
  next.addEventListener('click', () => {
    answers[index] = response.value.trim();
    index++;
    if (index === questions.length) finish();
    else showQuestion();
  });
  document.querySelector('#restart').addEventListener('click', () => {
    review.hidden = true;
    start.hidden = false;
    start.querySelector('button').focus();
  });
}

const interestForm = document.querySelector('#interest-form');
if (interestForm) {
  const interest = interestForm.elements.namedItem('interest');
  const selected = new URLSearchParams(location.search).get('interest');
  if (Array.from(interest.options).some(option => option.value === selected)) {
    interest.value = selected;
  }
  interestForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!interestForm.checkValidity()) return;
    const offering = interest.selectedOptions[0].textContent;
    const subject = encodeURIComponent('LanXgrow early access: ' + offering);
    const body = encodeURIComponent('Please send me early access updates for ' + offering + '.');
    const result = document.querySelector('#interest-result');
    const draft = document.querySelector('#interest-draft');
    draft.href = 'mailto:official@lanxgrow.com?subject=' + subject + '&body=' + body;
    result.hidden = false;
    document.querySelector('#interest-status').textContent = 'Your draft is ready. Open it and send the email to request updates.';
    draft.focus();
  });
}

if (interestForm) {
  interestForm.addEventListener('change', () => {
    document.querySelector('#interest-result').hidden = true;
  });
}