import assert from 'node:assert/strict';

export async function testPlacement({ command, evaluate, ready }) {
  const choices = ['Accenture', 'TCS', 'Infosys', 'Wipro', 'Cognizant', 'Capgemini'];
  const cards = ['Accenture Communication Simulator', 'Versant / Mettl English Screen', 'TCS / Infosys HR Rapid-Fire'];
  const matches = [0, 2, 2, 1, 1, 1];
  const state = () => evaluate(`(() => {
    const section = document.querySelector('[aria-labelledby="simulators-title"]');
    return {
      order: [...section.querySelectorAll('h3')].map(node => node.textContent),
      badges: [...section.querySelectorAll('li p')].filter(node => node.textContent === 'Recommended for you').length,
      locked: [...document.querySelectorAll('[aria-labelledby="sprint-title"] li')].slice(1).map(node => node.innerText.replace(/\\s+/g,' ')),
      paidLinks: document.querySelectorAll('[aria-labelledby="sprint-title"] li:not(:first-child) a').length
    };
  })()`);
  async function clickButton(label) {
    assert.equal(await evaluate(`(() => {
      const button = [...document.querySelectorAll('button')].find(node => node.textContent.trim() === ${JSON.stringify(label)});
      if (!button || button.disabled) return false;
      button.click();
      return true;
    })()`), true, label);
  }

  for (const width of [320, 390, 1280]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width <= 430 });
    const home = await ready('/');
    assert.match(home.heading, /Cleared aptitude or coding/);
    assert.equal(await evaluate('document.querySelectorAll(".placement-proof li").length'), 3);
    assert.ok(home.scrollWidth <= width + 1, 'Homepage overflow at ' + width);
    await clickButton('Start My Free Diagnostic Mock ↗');
    assert.equal(await evaluate('!!document.querySelector("dialog[open] #startInterview")'), true);
    const sprint = await ready('/placement-sprint');
    assert.ok(sprint.scrollWidth <= width + 1, 'Placement Sprint overflow at ' + width);
    assert.deepEqual(await state(), {
      order: cards,
      badges: 0,
      locked: ['Day 2 Locked', 'Day 3 Locked', 'Day 4 Locked', 'Day 5 Locked', 'Day 6 Locked', 'Day 7 Locked'],
      paidLinks: 0
    });
  }

  assert.deepEqual(await evaluate('[...document.querySelector("select").options].slice(1).map(option => option.value)'), choices);
  assert.equal(await evaluate('document.querySelector("form button[type=submit]").disabled'), true);

  for (const [index, company] of choices.entries()) {
    if (index) await clickButton('Edit preferences');
    await evaluate(`(() => {
      const select = document.querySelector('select');
      select.value = ${JSON.stringify(company)};
      select.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await clickButton('Continue');
    assert.deepEqual(await evaluate('[...document.querySelectorAll("fieldset label")].map(node => node.textContent.trim())'),
      ['In <3 days', 'In 7 days', 'This Month']);
    if (!index) assert.equal(await evaluate('document.querySelector("form button[type=submit]").disabled'), true);
    await evaluate('document.querySelector("fieldset input").click()');
    await clickButton('Back');
    assert.equal(await evaluate('document.querySelector("select").value'), company);
    await clickButton('Continue');
    assert.equal(await evaluate('document.querySelector("fieldset input").checked'), true);

    if (!index) {
      await evaluate(`window.restorePlacementStorage = Storage.prototype.setItem;
        Storage.prototype.setItem = function () { throw new DOMException('Test storage disabled', 'SecurityError'); };`);
      await clickButton('Save & continue');
      assert.match(await evaluate('document.querySelector("form [role=alert]").textContent'), /Couldn’t save your preferences/);
      assert.equal(await evaluate('document.querySelector("fieldset input").checked'), true);
      await evaluate('Storage.prototype.setItem = window.restorePlacementStorage');
    }

    await clickButton('Save & continue');
    await ready('/placement-sprint');
    const refreshed = await state();
    assert.equal(refreshed.order[0], cards[matches[index]], company);
    assert.equal(refreshed.badges, 1, company);
    assert.equal(refreshed.paidLinks, 0, company);
  }

  await evaluate(`localStorage.setItem('lanxgrow.website.placement-preferences.v1', JSON.stringify({ target: 'General Campus Drive', examWindow: 'This Month' }))`);
  await ready('/placement-sprint');
  assert.equal((await state()).order[0], cards[2]);

  await evaluate('document.querySelector(\'[aria-labelledby="sprint-title"] a\').click()');
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await evaluate('location.search === "?placement-diagnostic=1" && !!document.querySelector("dialog[open] #startInterview")')) {
      console.log('PASS: website placement browser checks (3 widths, 7 target mappings, persistence and storage retry, locked paid days and both warm-up entries).');
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.fail('Day 1 did not open the existing warm-up');
}
