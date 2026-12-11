const DISPLAY_NUMBER_WIDTH = 2;
const firstCardIndex = 0;
const shown = index => String(index).padStart(DISPLAY_NUMBER_WIDTH, '0');
const byId = id => document.getElementById(id);
const tabs = [byId('play-tab'), byId('deck-tab')];
const panels = [byId('play'), byId('catalog')];
const next = byId('next-card');
const shuffleButton = byId('shuffle-cards');
const feedback = byId('shuffle-feedback');
let chosenDepth = 0;

function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function shuffleRemaining(cards, current, random = Math.random) {
  const nextIndex = current + 1;
  const remaining = cards.slice(nextIndex);
  const shuffled = shuffle(remaining, random);
  if (shuffled.length > 1 && shuffled.every((card, i) => card === remaining[i])) {
    shuffled.push(shuffled.shift());
  }
  return [...cards.slice(0, nextIndex), ...shuffled];
}

const rounds = levels.map(({cards}) => ({
  cards: [cards[firstCardIndex], ...shuffle(cards.slice(firstCardIndex + 1))],
  index: firstCardIndex,
}));

function renderCard() {
  const level = levels[chosenDepth];
  const round = rounds[chosenDepth];
  const depth = chosenDepth + 1;
  const card = round.cards[round.index];
  const total = round.cards.length;
  byId('front-card').className = `oc-card oc-${level.id}`;
  byId('depth').textContent = `${shown(depth)} / ${shown(levels.length)}`;
  byId('dots').textContent = '●'.repeat(depth) + '○'.repeat(levels.length - depth);
  byId('card-id').textContent = card ? `קלף ${shown(card.id)}` : level.name;
  byId('question').textContent = card?.text ?? 'זה כל הקלפים ברמה הזאת.';
  byId('card-count').textContent = card ? `${round.index + 1} מתוך ${total}` : 'אפשר לעבור רמה או לערבב מחדש';
  next.textContent = !card ? 'לערבב מחדש' : round.index + 1 === total ? 'סיום החפיסה' : 'לקלף הבא';
  shuffleButton.hidden = !card;
  shuffleButton.disabled = total - (round.index + 1) < 2;
  document.querySelectorAll('.oc-orbit [data-depth]').forEach(circle => {
    circle.style.display = Number(circle.dataset.depth) > depth ? 'none' : '';
  });
  document.querySelectorAll('.oc-level').forEach((button, index) => {
    button.setAttribute('aria-pressed', String(chosenDepth === index));
  });
}

function buildLevelPicker() {
  const parent = byId('level-options');
  for (const [index, level] of levels.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'oc-level';
    const number = make('span', 'oc-level-num', shown(index + 1));
    const label = make('span');
    const dot = make('span', 'oc-dot');
    number.setAttribute('aria-hidden', 'true');
    dot.setAttribute('aria-hidden', 'true');
    label.append(make('strong', '', level.name), make('small', '', level.note));
    button.append(number, label, dot);
    button.addEventListener('click', () => {
      chosenDepth = index;
      feedback.textContent = '';
      renderCard();
    });
    parent.append(button);
  }
}

function make(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function buildCatalog() {
  const count = levels.reduce((sum, level) => sum + level.cards.length, 0);
  byId('deck-tab').textContent = `כל ${count} השאלות`;
  byId('catalog-intro').textContent = `כל ${count} השאלות במשחק, מסודרות לפי עומק.`;
  for (const [index, level] of levels.entries()) {
    const section = make('section', `oc-catalog-tier oc-list-${level.id}`);
    const rows = make('ol', 'oc-rows');
    rows.start = level.cards[firstCardIndex].id;
    for (const card of level.cards) {
      const row = make('li', 'oc-row');
      row.append(make('span', 'oc-row-id', shown(card.id)), make('span', '', card.text));
      rows.append(row);
    }
    section.append(make('p', 'oc-group-count', `רמה ${index + 1} · ${level.cards.length} קלפים`), make('h2', 'oc-group-title', level.name), rows);
    byId('questions-by-depth').append(section);
  }
}

function selectTab(selected) {
  tabs.forEach((tab, index) => {
    tab.setAttribute('aria-selected', String(index === selected));
    tab.tabIndex = index === selected ? 0 : -1;
    panels[index].hidden = index !== selected;
  });
}

function navigateTabs(event, index) {
  const targets = {ArrowLeft: (index + 1) % tabs.length, ArrowRight: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1};
  if (!Object.hasOwn(targets, event.key)) return;
  event.preventDefault();
  selectTab(targets[event.key]);
  tabs[targets[event.key]].focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(index));
  tab.addEventListener('keydown', event => navigateTabs(event, index));
});

next.addEventListener('click', () => {
  const round = rounds[chosenDepth];
  if (round.index >= round.cards.length) {
    round.index = firstCardIndex;
    round.cards = shuffle(levels[chosenDepth].cards);
  } else {
    round.index++;
  }
  feedback.textContent = '';
  renderCard();
});

shuffleButton.addEventListener('click', () => {
  const round = rounds[chosenDepth];
  round.cards = shuffleRemaining(round.cards, round.index);
  feedback.textContent = 'הקלפים שעדיין לא נשלפו עורבבו.';
});

buildLevelPicker();
buildCatalog();
renderCard();
