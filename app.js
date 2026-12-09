const months = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2001, month, 1)))
);
const days = Object.keys(readings).sort();
const byId = (id) => document.getElementById(id);
const pad = (number) => String(number).padStart(2, '0');
const dateLabel = (key) => months[Number(key.slice(0, 2)) - 1] + ' ' + Number(key.slice(2));
const storageKey = 'chronological-bible-completed-days';
const calendarYear = new Date().getFullYear();
const calendarDateLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC'
});

function todayKey() {
  const today = new Date();
  const key = pad(today.getMonth() + 1) + pad(today.getDate());
  return key === '0229' ? '0228' : key;
}

function selectedFromUrl() {
  const url = new URL(window.location.href);
  const key = url.searchParams.get('day') ?? url.searchParams.get('nltdt');
  return Object.hasOwn(readings, key) ? key : todayKey();
}

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return new Set(Array.isArray(saved) ? saved.filter((key) => days.includes(key)) : []);
  } catch {
    return new Set();
  }
}

function chapterSegments(range) {
  const [first, last = first] = range.split('-');
  const [firstChapter, firstVerse] = first.split(':').map(Number);
  const [endNumber, endVerse] = last.split(':').map(Number);
  const lastChapter = firstVerse && !endVerse ? firstChapter : endNumber;
  const lastVerse = firstVerse && !endVerse ? endNumber : endVerse;
  return Array.from({ length: lastChapter - firstChapter + 1 }, (_, offset) => {
    const chapter = firstChapter + offset;
    const from = chapter === firstChapter ? firstVerse : undefined;
    const to = chapter === lastChapter ? lastVerse : undefined;
    let verses = '';
    if (from && to) verses = from === to ? 'verse ' + from : 'vv. ' + from + '–' + to;
    else if (from > 1) verses = 'v. ' + from + ' onward';
    else if (to) verses = 'vv. 1–' + to;
    return { chapter, verses };
  });
}

function passageRow([id, range]) {
  const name = books[id];
  const heading = document.createElement('h3');
  heading.textContent = name + ' ' + range.replace('-', '–');
  const tracks = document.createElement('ul');
  tracks.className = 'tracks';
  tracks.setAttribute('aria-label', 'YouVersion chapters');
  for (const { chapter, verses } of chapterSegments(range)) {
    const item = document.createElement('li');
    const caption = 'Chapter ' + chapter + (verses ? ' · ' + verses : '');
    const link = document.createElement('a');
    link.className = 'track';
    link.href = 'https://www.bible.com/bible/116/' + id + '.' + chapter + '.NLT';
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = caption;
    link.setAttribute('aria-label', 'Open ' + name + ' ' + caption + ' on YouVersion');
    item.append(link);
    tracks.append(item);
  }
  const row = document.createElement('li');
  row.className = 'passage';
  row.append(heading, tracks);
  return row;
}

let completed = readProgress();
const selector = byId('month');
const grid = byId('date-grid');
for (const [index, name] of months.entries()) {
  selector.add(new Option(name, pad(index + 1)));
}

let selected = selectedFromUrl();

function renderCalendar(restoreFocus = false) {
  const month = Number(selector.value) - 1;
  const firstWeekday = new Date(Date.UTC(calendarYear, month, 1)).getUTCDay();
  const dayCount = new Date(Date.UTC(calendarYear, month + 1, 0)).getUTCDate();
  const blanks = Array.from({ length: firstWeekday }, () => {
    const blank = document.createElement('span');
    blank.setAttribute('aria-hidden', 'true');
    return blank;
  });
  const buttons = Array.from({ length: dayCount }, (_, index) => {
    const day = index + 1;
    const key = selector.value + pad(day);
    const date = new Date(Date.UTC(calendarYear, month, day));
    const button = document.createElement('button');
    const done = completed.has(key);
    button.type = 'button';
    button.textContent = day;
    button.dataset.day = key;
    button.disabled = !Object.hasOwn(readings, key);
    button.classList.toggle('done', done);
    let label = calendarDateLabel.format(date);
    if (done) label += ', complete';
    if (button.disabled) {
      button.title = 'No reading scheduled';
      label += ', no reading scheduled';
    }
    button.setAttribute('aria-label', label);
    if (key === selected) button.setAttribute('aria-current', 'date');
    return button;
  });
  grid.replaceChildren(...blanks, ...buttons);
  if (restoreFocus) grid.querySelector('[aria-current="date"]')?.focus();
}

function renderProgress() {
  byId('complete').checked = completed.has(selected);
  byId('progress').value = completed.size;
  byId('progress-count').textContent = completed.size;
  byId('reset-progress').disabled = completed.size === 0;
}

function renderDay(restoreCalendarFocus = false) {
  const index = days.indexOf(selected);
  const passages = readings[selected];
  const references = passages.map(([id, range]) => books[id] + ' ' + range);
  const bookNames = [...new Set(passages.map(([id]) => books[id]))];
  byId('date-title').textContent = dateLabel(selected);
  byId('day-count').textContent = 'Day ' + (index + 1) + ' of 365';
  byId('hero-reference').textContent = references.length === 1
    ? references[0].replace('-', '–')
    : new Intl.ListFormat('en').format(bookNames);
  byId('passages').replaceChildren(...passages.map(passageRow));
  byId('previous').disabled = index === 0;
  byId('next').disabled = index === days.length - 1;
  const now = new Date();
  byId('today').textContent = now.getMonth() === 1 && now.getDate() === 29 ? 'Feb 28 reading' : 'Today';
  selector.value = selected.slice(0, 2);
  renderCalendar(restoreCalendarFocus);
  renderProgress();
}

function selectDay(key, restoreCalendarFocus = false) {
  if (!key) return;
  if (selected !== key) {
    const url = new URL(window.location.href);
    url.searchParams.delete('nltdt');
    url.searchParams.set('day', key);
    history.pushState(null, '', url);
    selected = key;
  }
  renderDay(restoreCalendarFocus);
}

selector.addEventListener('change', () => renderCalendar());
grid.addEventListener('click', (event) => {
  const key = event.target.closest('button')?.dataset.day;
  selectDay(key, true);
});
byId('previous').addEventListener('click', () => selectDay(days[days.indexOf(selected) - 1]));
byId('next').addEventListener('click', () => selectDay(days[days.indexOf(selected) + 1]));
byId('today').addEventListener('click', () => selectDay(todayKey()));
byId('complete').addEventListener('change', (event) => {
  if (event.target.checked) completed.add(selected);
  else completed.delete(selected);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...completed]));
  } catch {
    // Progress remains available for the current visit.
  }
  renderProgress();
  renderCalendar();
});
byId('reset-progress').addEventListener('click', () => {
  if (!completed.size || !window.confirm('Clear all completed reading days saved in this browser?')) return;
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // Clear progress for the current visit when browser storage is unavailable.
  }
  completed.clear();
  renderProgress();
  renderCalendar();
});
window.addEventListener('storage', (event) => {
  if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null)) return;
  completed = readProgress();
  renderProgress();
  renderCalendar();
});
window.addEventListener('popstate', () => {
  selected = selectedFromUrl();
  renderDay();
});
renderDay();
