import { expect, test } from '@playwright/test';

test('the compact menu reaches every section and closes after navigation or dismissal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Page menu' });
  const nav = page.getByRole('navigation', { name: 'Main' });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.getByRole('link')).toHaveCount(8);
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Overview' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(nav).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('link', { name: 'Workflows' }).click();
  await expect(page.locator('.timeline .current .copy')).toHaveId('workflows');
  await menu.click();
  await nav.getByRole('link', { name: 'Memory' }).click();
  await expect(page.getByRole('heading', { name: 'A team that learns from you.' })).toBeInViewport();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await expect(nav.getByRole('link', { name: 'Memory' })).toHaveAttribute('aria-current', 'location');
  await page.mouse.click(5, 400);
  await expect(nav).toBeHidden();
  await menu.click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(menu).toBeHidden();
  await expect(nav).toBeVisible();
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(nav).toBeHidden();
});

test('follow an order from agent setup to an automatic handoff and review', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  const timeline = page.locator('.timeline');
  await expect(timeline.locator('.number')).toHaveText(['01', '02', '03', '04']);
  const chapters = page.getByRole('navigation', { name: 'Explore Agent Core' });
  await chapters.getByRole('link', { name: 'Ask Agent Core' }).click();
  await expect(page.getByRole('link', { name: 'View Chat full screen' })).toBeInViewport();
  for (const [heading, caption] of [
    ['Meet Quinn.', 'Example chat'], ['Give Quinn a teammate.', 'Example team'],
    ['Set up the handoff.', 'Example workflow'], ['Get ahead of a delay.', 'Example result'],
  ]) {
    await page.getByRole('heading', { name: heading }).evaluate(el => el.scrollIntoView({ block: 'center' }));
    const figure = timeline.getByRole('figure').filter({ hasText: caption });
    await expect(figure).toBeInViewport({ ratio: 0.9 });
    await expect(figure).toHaveCSS('opacity', '1');
  }
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'Automation' }).click();
  await expect(page.getByRole('heading', { name: /Always on/ })).toBeInViewport();
  await expect(page.getByRole('list', { name: 'Example overnight activity' })).toBeInViewport({ ratio: 1 });
  await nav.getByRole('link', { name: 'Enterprise' }).click();
  await expect(page.getByRole('heading', { name: /Identity and access management/ })).toBeInViewport();
  await expect(page.getByText(/Use the Agent Core SDK/)).toBeInViewport();
  await chapters.getByRole('link', { name: 'Scenarios' }).click();
  await expect(timeline.getByRole('figure').filter({ hasText: 'Example chat' })).toHaveCSS('opacity', '1');
});

test('a single timeline follows the selected scenario through automation, approval and demo', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./#story');
  const story = page.locator('#story');
  const choices = story.getByRole('group', { name: 'Choose a scenario' });
  const memory = page.getByRole('region', { name: 'A team that learns from you.' });
  await expect(memory.getByText(/Offer the fastest shipping option first/)).toBeVisible();
  await choices.getByRole('radio', { name: 'Order desk' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(choices.getByRole('radio', { name: 'Personal assistant' })).toBeChecked();
  await expect(story.getByRole('heading', { name: 'Meet June.' })).toBeInViewport();
  await expect(story.getByRole('figure')).toHaveCount(4);
  await expect(page.getByText('Meet Quinn.')).toBeHidden();
  await expect(page.getByText('Your brief is waiting')).toBeVisible();
  await expect(memory.getByText(/End client emails with one clear question/)).toBeVisible();
  await expect(page.getByText('Send this to Morgan?')).toBeVisible();
  await page.locator('#result').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await expect(story.getByRole('figure').filter({ hasText: 'Example brief' })).toHaveCSS('opacity', '1');
  await expect(choices).toBeInViewport();
  await choices.getByRole('radio', { name: 'Examiner' }).check();
  await expect(story.getByRole('heading', { name: 'Meet Alex.' })).toBeInViewport();
  await expect(story.getByRole('heading', { level: 3 })).toHaveCount(4);
  await expect(page.getByText('Practice starts after class')).toBeVisible();
  await expect(memory.getByText(/Start with what the student got right/)).toBeVisible();
  await expect(memory.getByText(/End client emails/)).toBeHidden();
  await expect(page.getByText('Waiting for teacher approval')).toBeVisible();
  await expect(page.getByText('Send this to Morgan?')).toBeHidden();

  const dialog = page.getByRole('dialog', { name: 'Scenario demo' });
  await page.getByRole('button', { name: 'Play scenario' }).click();
  const picker = dialog.getByRole('combobox', { name: 'Demo scenario' });
  await expect(picker).toHaveValue('examiner');
  const next = dialog.getByRole('button', { name: 'Next step' });
  for (const text of ['A $50 jacket', 'Jo scores each answer', 'Suggested score · 2 out of 3', 'Share this feedback?']) {
    await next.click();
    await expect(dialog.getByText(text)).toBeVisible();
  }
  await picker.selectOption('personal');
  await expect(dialog.getByText('Step 1 of 5')).toBeVisible();
  await expect(dialog.getByText('Meet June.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(choices.getByRole('radio', { name: 'Personal assistant' })).toBeChecked();
  await choices.getByRole('radio', { name: 'Order desk' }).check();
  await expect(page.getByText('Send this reply to Sam?')).toBeVisible();
});

test('More ideas replaces the timeline and switches back to a playable story', async ({ page }) => {
  await page.goto('./#story');
  const story = page.locator('#story');
  const ideas = story.getByRole('radio', { name: 'More ideas' });
  await story.getByRole('radio', { name: 'Examiner' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(ideas).toBeChecked();
  await expect(story.locator('.timeline')).toBeHidden();
  const gallery = story.getByRole('list', { name: 'More ways to use Agent Core' });
  await expect(gallery.getByRole('listitem')).toHaveCount(10);
  const flights = gallery.getByText('Compare flights');
  await expect(flights).toHaveCSS('opacity', '0');
  await flights.hover();
  await expect(flights).toHaveCSS('opacity', '1');
  await gallery.getByRole('listitem').last().focus();
  await expect(gallery.getByText('Watch prices')).toHaveCSS('opacity', '1');
  await expect(page.getByRole('list', { name: 'Example overnight activity' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Workflows' })).toHaveAttribute('href', '#always-on');

  await story.getByRole('button', { name: 'Open gallery' }).click();
  const demo = page.getByRole('dialog', { name: 'Scenario demo' });
  const picker = demo.getByRole('combobox');
  await expect(picker).toHaveValue('ideas');
  await expect(demo.getByRole('button', { name: 'Next step' })).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(demo.getByRole('listitem')).toHaveCount(10);
  await picker.selectOption('personal');
  await expect(demo.getByText('Meet June.')).toBeVisible();
  await demo.getByRole('button', { name: 'Next step' }).click();
  await expect(demo.getByText('Step 2 of 5')).toBeVisible();
  await picker.selectOption('ideas');
  await expect(demo.getByRole('listitem')).toHaveCount(10);
  await page.keyboard.press('Escape');
  await expect(story.getByRole('button', { name: 'Open gallery' })).toBeFocused();
  await story.getByRole('radio', { name: 'Order desk' }).check();
  await expect(story.getByText('Meet Quinn.')).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Workflows' })).toHaveAttribute('href', '#workflows');
});

test('a tap reveals an idea on a small phone', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 320, height: 568 } });
  try {
    await page.goto('./#story');
    await page.getByRole('radio', { name: 'More ideas' }).tap();
    const list = page.getByRole('list', { name: 'More ways to use Agent Core' });
    await expect(list).toBeInViewport({ ratio: 1 });
    await list.getByRole('listitem').nth(7).tap();
    await expect(list.getByText('Summarize research')).toHaveCSS('opacity', '1');
    await page.getByRole('button', { name: 'Open gallery' }).tap();
    const slide = page.getByRole('dialog').getByRole('region');
    for (const [width, height] of [[320, 568], [568, 320]]) {
      await page.setViewportSize({ width, height });
      expect(await slide.evaluate(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)).toBe(true);
    }
  } finally {
    await page.close();
  }
});

test('explore the Admin settings with a keyboard and zoom the actual screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  await page.getByRole('link', { name: 'Admin tools' }).click();
  const gallery = page.getByRole('group', { name: 'Explore Admin' });
  const topics = [
    ['Agent settings', 'profile', 'instructions', 'skills', 'team'],
    ['Resources', 'library', 'sharing'],
    ['Spaces', 'spaces'],
    ['Credentials', 'credentials', 'secrets'],
    ['AI providers', 'providers', 'connect-provider'],
    ['Workflows', 'workflow'],
  ];
  await expect(gallery.getByRole('radio')).toHaveCount(topics.length);
  for (const [label, ...images] of topics) {
    const topic = gallery.getByRole('radio', { name: label });
    await expect(topic).toBeChecked();
    const link = gallery.getByRole('link');
    const next = gallery.getByRole('button', { name: 'Next view' });
    await expect(next).toHaveCount(images.length > 1 ? 1 : 0);
    for (const [index, image] of images.entries()) {
      if (index) await next.click();
      await expect(link.getByRole('img')).toHaveAttribute('src', './landing/screens/' + image + '.png');
      await link.scrollIntoViewIfNeeded();
      await link.getByRole('img').evaluate(el => (el as HTMLImageElement).decode());
    }
    await link.click();
    const dialog = page.getByRole('dialog', { name: 'Product preview' });
    const preview = dialog.getByRole('img');
    await expect(preview).toHaveAttribute('src', './landing/screens/' + images.at(-1) + '.png');
    await expect.poll(() => preview.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThanOrEqual(1440);
    const aspect = await preview.evaluate((img: HTMLImageElement) => {
      const bounds = img.getBoundingClientRect();
      return { displayed: bounds.width / bounds.height, original: img.naturalWidth / img.naturalHeight };
    });
    expect(aspect.displayed).toBeCloseTo(aspect.original, 2);
    expect(await dialog.boundingBox()).toMatchObject({ x: 0, y: 0, width: 1280, height: 800 });
    await dialog.getByRole('button', { name: 'Zoom in' }).click();
    const viewport = dialog.getByRole('region');
    expect(await viewport.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    await dialog.getByRole('button', { name: 'Fit to screen' }).click();
    expect(await viewport.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
    await topic.focus();
    await page.keyboard.press('ArrowRight');
  }
  await expect(gallery.getByRole('radio', { name: 'Agent settings' })).toBeChecked();
  await gallery.getByRole('button', { name: 'Previous view' }).click();
  await expect(gallery.getByRole('img')).toHaveAttribute('src', /skills.png$/);
});

test('a phone visitor can step through the demo with motion reduced', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Pause animation' })).toBeHidden();
  const launch = page.getByRole('button', { name: 'Play demo' });
  await launch.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Step 1 of 5')).toBeVisible();
  await expect(dialog.getByText(/Create an agent named Quinn/)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Previous step' })).toBeDisabled();
  const next = dialog.getByRole('button', { name: 'Next step' });
  await next.click();
  await expect(dialog.getByText('Maya · Customer support')).toBeVisible();
  await next.click();
  await expect(dialog.getByText('A new order arrives')).toBeVisible();
  await expect(dialog.getByText(/Maya drafts a reply/)).toBeVisible();
  await next.click();
  await expect(dialog.getByText(/White mugs can ship today/)).toBeVisible();
  await next.click();
  await expect(next).toBeDisabled();
  await expect(dialog.getByText('Waiting for your approval')).toBeVisible();
  await dialog.getByRole('combobox').selectOption('examiner');
  await expect(dialog.getByText('Meet Alex.')).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(launch).toBeFocused();
  await page.getByRole('link', { name: 'View Chat full screen' }).click();
  await expect(dialog.getByRole('img')).toHaveAttribute('src', /chat.png$/);
  await dialog.getByRole('button', { name: 'Next screenshot' }).click();
  await expect(dialog.getByRole('img')).toHaveAttribute('src', /profile.png$/);
  await expect(dialog.getByText('Identity and goals', { exact: true })).toBeInViewport();
  await expect(dialog.getByText(/Maya’s editable name/)).toBeInViewport();
  await dialog.getByRole('button', { name: 'Zoom in' }).click();
  await expect(dialog.getByText(/Maya’s editable name/)).toBeHidden();
  await dialog.getByRole('button', { name: 'Fit to screen' }).click();
  const image = dialog.getByRole('img');
  await image.click({ position: { x: 20, y: 20 } });
  const viewport = dialog.getByRole('region', { name: 'Screenshot' });
  await expect(dialog.getByRole('button', { name: 'Fit to screen' })).toBeVisible();
  expect(await viewport.evaluate(el => el.scrollLeft)).toBe(0);
  await image.click({ position: { x: 20, y: 20 } });
  await expect(dialog.getByRole('button', { name: 'Zoom in' })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.getByRole('img')).toHaveAttribute('src', /chat.png$/);
  await dialog.getByRole('button', { name: 'Previous screenshot' }).click();
  await expect(dialog.getByRole('img')).toHaveAttribute('src', /workflow.png$/);
  await dialog.getByRole('button', { name: 'Close preview' }).click();
  const gallery = page.getByRole('group', { name: 'Explore Admin' });
  await gallery.getByRole('radio', { name: 'Resources' }).check();
  await expect(gallery.getByText('Resource library', { exact: true })).toBeVisible();
  await gallery.getByRole('button', { name: 'Next view' }).click();
  await expect(gallery.getByText('Sharing and access', { exact: true })).toBeVisible();
  await expect(gallery.getByRole('link')).toHaveAccessibleName('View full screen — Sharing and access');
  await gallery.getByRole('radio', { name: 'Spaces' }).check();
  await expect(gallery.getByText(/Maya drafts replies in Customer care/)).toBeVisible();
  await page.getByText('Software projects', { exact: true }).click();
  await expect(page.getByText(/its own sandbox/)).toBeVisible();
});

test('scenario playback fits a small phone in either orientation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./#story');
  await page.evaluate(() => document.fonts.ready);
  const launch = page.getByRole('button', { name: 'Play scenario' });
  await expect(launch).toBeInViewport();
  await launch.click();
  const demo = page.getByRole('dialog', { name: 'Scenario demo' });
  const slide = demo.getByRole('region', { name: 'Current step' });
  const picker = demo.getByRole('combobox');
  const next = demo.getByRole('button', { name: 'Next step' });
  for (const [width, height] of [[320, 568], [568, 320]]) {
    await page.setViewportSize({ width, height });
    for (const scenario of ['orders', 'personal', 'examiner']) {
      await picker.selectOption(scenario);
      await expect(picker).toBeInViewport({ ratio: 1 });
      for (let step = 1; step <= 5; step++) {
        if (step > 1) await next.click();
        await expect(demo.getByText(`Step ${step} of 5`)).toBeInViewport();
        await expect(demo.locator('.reached')).toHaveCount(step);
        await expect(next).toBeInViewport({ ratio: 1 });
        expect(await slide.evaluate(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth),
          `${scenario} step ${step} at ${width}×${height}`).toBe(true);
      }
    }
  }
  await demo.getByRole('button', { name: 'Replay demo' }).click();
  await expect(demo.getByText('Step 1 of 5')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(demo.getByText('Step 2 of 5')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(demo.getByText('Step 1 of 5')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(launch).toBeFocused();
});

test('the complete story is readable without scripting', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 720 } });
  // A radio can enter the viewport before the browser finishes scrolling to its anchor.
  async function atAnchor(id: string) {
    await expect.poll(() => page.locator(id).evaluate(el => {
      const target = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
        + parseFloat(getComputedStyle(el).scrollMarginTop);
      return Math.abs(el.getBoundingClientRect().top - target);
    })).toBeLessThan(2);
  }
  try {
    await page.goto('./');
    await expect(page.getByRole('figure')).toHaveCount(5);
    await expect(page.getByRole('button', { name: 'Play demo' })).toBeHidden();
    await page.getByRole('link', { name: 'Workflows' }).click();
    await atAnchor('#workflows');
    await expect(page.getByRole('heading', { name: 'Set up the handoff.' })).toBeInViewport();
    await expect(page.locator('#story').getByText('A new order arrives')).toBeInViewport();
    await page.getByRole('radio', { name: 'Examiner' }).check();
    await expect(page.getByRole('figure')).toHaveCount(5);
    await expect(page.getByText('Suggested score · 2 out of 3')).toBeVisible();
    await expect(page.getByText('Meet Quinn.')).toBeHidden();
    await page.getByRole('radio', { name: 'More ideas' }).check();
    await expect(page.locator('#story .ideas li')).toHaveCount(10);
    await expect(page.locator('#story .ideas')).toBeVisible();
    await expect(page.getByRole('figure')).toHaveCount(1);
    await page.goto('./#admin');
    await atAnchor('#admin');
    const workflows = page.getByRole('group', { name: 'Explore Admin' }).getByRole('radio', { name: 'Workflows' });
    await expect(workflows).toBeInViewport({ ratio: 1 });
    await workflows.check();
    await expect(page.getByRole('link', { name: 'View full screen — Workflow editor' })).toHaveAttribute('href', /workflow.png$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  } finally {
    await page.close();
  }
});
