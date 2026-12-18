
'use strict';

(() => {
    const STORAGE_KEY = 'canasta-v9';
    const SETTINGS_KEY = 'canasta-v9-rates';
    const THEME_KEY = 'canasta-theme';
    const { t, format } = canastaI18n;

    const ROUND_COUNT = 4;
    const MAX_VALUE = 999999;

    const DEFAULT_CUSTOM_RATES = Object.freeze({
        red: 500,
        black: 300,
        joker: 800,
        five: 2500,
        seven: 3500
    });

    const COUNTERS = Object.freeze([
        {
            key: 'three',
            className: 'red',
            single: false
        },
        {
            key: 'red',
            className: 'red',
            single: false
        },
        {
            key: 'black',
            className: '',
            single: false
        },
        {
            key: 'joker',
            className: 'joker-label',
            single: true
        },
        {
            key: 'five',
            className: 'five-label',
            single: true
        },
        {
            key: 'seven',
            className: 'seven-label',
            single: true
        }
    ]);

    /**
     * @param {string} selector
     * @param {ParentNode} [root]
     */
    const $ = (selector, root = document) =>
        root.querySelector(selector);

    /**
     * @param {string} selector
     * @param {ParentNode} [root]
     */
    const $$ = (selector, root = document) =>
        [...root.querySelectorAll(selector)];

    function integer(value, positive = false) {
        const number = Number(value);

        if (!Number.isSafeInteger(number)) {
            return 0;
        }

        return Math.max(
            positive ? 0 : -MAX_VALUE,
            Math.min(MAX_VALUE, number)
        );
    }

    function validateRates(raw) {
        return Object.fromEntries(
            Object.entries(DEFAULT_CUSTOM_RATES).map(([key, fallback]) => {
                const value = raw?.[key];

                const valid =
                    Number.isSafeInteger(value) &&
                    value >= 0 &&
                    value <= MAX_VALUE;

                return [key, valid ? value : fallback];
            })
        );
    }

    function loadRates() {
        try {
            const saved = localStorage.getItem(SETTINGS_KEY)
                ?? localStorage.getItem('canasta-v9-rates');
            return validateRates(JSON.parse(saved));
        } catch {
            return { ...DEFAULT_CUSTOM_RATES };
        }
    }

    let customRates = loadRates();

    function rates() {
        return {
            three: 100,
            ...(state.stage === 0 ? customRates : state.rates)
        };
    }

    function blankEntry() {
        return {
            three: 0,
            red: 0,
            black: 0,
            joker: 0,
            five: 0,
            seven: 0,
            cards: 0
        };
    }

    function freshRounds(players) {
        return Array.from({ length: ROUND_COUNT }, () => ({
            finisher: null,
            done: false,
            entries: players.map(blankEntry)
        }));
    }

    /** @param {string[]} [players] */
    function initialState(players = ['', '']) {
        return {
            stage: 0,
            players,
            round: 0,
            rounds: []
        };
    }

    function subtotal(entry, key) {
        const bonus = key === 'three' && entry.three >= 7
            ? 300
            : 0;

        return entry[key] * rates()[key] + bonus;
    }

    function score(round, index) {
        const entry = round.entries[index];

        const finishBonus = round.finisher === index
            ? 100
            : 0;

        const countersTotal = COUNTERS.reduce(
            (sum, { key }) => {
                return sum + subtotal(entry, key);
            },
            0
        );

        return finishBonus + entry.cards + countersTotal;
    }

    function cumulative(index, end = ROUND_COUNT) {
        return state.rounds
            .slice(0, end)
            .reduce((sum, round) => {
                return sum + score(round, index);
            }, 0);
    }

    function playerName(index) {
        return state.players[index].trim();
    }

    function nicknameError(name) {
        const trimmed = name.trim();
        if (!trimmed) return 'requiredName';
        if (/^(?:joueur|player)[\s_-]*\d+$/i.test(trimmed.normalize('NFKC'))) {
            return 'genericName';
        }
        return '';
    }

    function validateState(raw) {
        if (
            !raw ||
            ![0, 1, 2].includes(raw.stage) ||
            !Array.isArray(raw.players) ||
            raw.players.length < 2 ||
            !raw.players.every((name) => typeof name === 'string')
        ) {
            return null;
        }

        /** @type {string[]} */
        const players = raw.players.map((name) => {
            return name.slice(0, 40);
        });

        if (raw.stage === 0) {
            return initialState(players);
        }

        if (
            !Array.isArray(raw.rounds) ||
            raw.rounds.length !== ROUND_COUNT ||
            !Number.isInteger(raw.round) ||
            raw.round < 0 ||
            raw.round >= ROUND_COUNT
        ) {
            return null;
        }

        const rounds = [];

        for (const round of raw.rounds) {
            if (
                !round ||
                !Array.isArray(round.entries) ||
                round.entries.length !== players.length
            ) {
                return null;
            }

            const finisher = round.finisher;

            if (
                finisher !== null &&
                (
                    !Number.isInteger(finisher) ||
                    finisher < 0 ||
                    finisher >= players.length
                )
            ) {
                return null;
            }

            if (
                round.entries.some((entry) => {
                    return (
                        !entry ||
                        typeof entry !== 'object' ||
                        Array.isArray(entry)
                    );
                })
            ) {
                return null;
            }

            const entries = round.entries.map((entry) => ({
                three: integer(entry.three, true),
                red: integer(entry.red, true),
                black: integer(entry.black, true),
                joker: Math.min(1, integer(entry.joker, true)),
                five: Math.min(1, integer(entry.five, true)),
                seven: Math.min(1, integer(entry.seven, true)),
                cards: integer(entry.cards)
            }));

            rounds.push({
                finisher,
                done: round.done === true && finisher !== null,
                entries
            });
        }

        const firstPending = rounds.findIndex((round) => {
            return !round.done;
        });

        const stage = raw.stage === 2 && firstPending !== -1
            ? 1
            : raw.stage;

        const round = firstPending === -1
            ? raw.round
            : Math.min(raw.round, firstPending);

        return {
            stage,
            players,
            round,
            rounds,
            rates: validateRates(raw.rates)
        };
    }

    function loadState() {
        try {
            const keys = [
                STORAGE_KEY,
                'canasta-v7',
                'canasta-v5',
                'canasta-v4'
            ];

            for (const key of keys) {
                try {
                    const restored = validateState(
                        JSON.parse(localStorage.getItem(key))
                    );

                    if (restored) {
                        return restored;
                    }
                } catch {
                }
            }
        } catch {
        }

        return initialState();
    }

    let state = loadState();
    /** @type {string[]|null} */
    let repairNames = null;
    if (state.stage !== 0 && state.players.some(nicknameError)) {
        repairNames = state.players.map(name => nicknameError(name) ? '' : name);
    }

    function save() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(state)
            );

            $('#storage').textContent =
                t('saved');
        } catch {
            $('#storage').textContent =
                t('storageUnavailable');
        }
    }

    /**
     * @template {keyof HTMLElementTagNameMap} K
     * @param {K} tag
     * @param {string} [className]
     * @param {string|number|null} [text]
     * @returns {HTMLElementTagNameMap[K]}
     */
    function node(tag, className = '', text = null) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== null) {
            element.textContent = String(text);
        }

        return element;
    }

    function button(text, className, handler) {
        const element = node(
            'button',
            className,
            text
        );

        element.type = 'button';
        element.addEventListener('click', handler);

        return element;
    }

    /**
     * @template {keyof HTMLElementTagNameMap} K
     * @param {K} tag
     * @param {string} className
     * @param {...(Node|string)} children
     * @returns {HTMLElementTagNameMap[K]}
     */
    function group(tag, className, ...children) {
        const element = node(tag, className);

        element.append(...children);

        return element;
    }

    function negative(value) {
        return value < 0 ? 'negative' : '';
    }

    function hero(eyebrow, title, description) {
        return group(
            'div',
            'hero',
            node('div', 'eyebrow', eyebrow),
            title,
            description
        );
    }

    function sectionHeading(title, count = null) {
        const element = group(
            'div',
            'section-head',
            node('h2', '', title)
        );

        if (count !== null) {
            element.append(
                node('span', 'count', count)
            );
        }

        return element;
    }

    function progress() {
        const bar = node('div', 'progress');

        bar.setAttribute('aria-label', t('progress'));

        state.rounds.forEach((round, index) => {
            const className =
                state.stage === 1 && index === state.round
                    ? 'current'
                    : round.done
                        ? 'done'
                        : '';

            bar.append(
                node('span', className)
            );
        });

        return bar;
    }

    function renderSteps(stage) {
        const steps = $('#steps');

        steps.replaceChildren();

        ['players', 'rounds', 'result'].forEach((key, index) => {
            if (index) {
                steps.append(
                    node('span', 'step-line')
                );
            }

            const className = index === stage
                ? 'active'
                : index < stage
                    ? 'done'
                    : '';

            const step = group(
                'span',
                `step ${className}`,
                node(
                    'i',
                    '',
                    index < stage ? '✓' : index + 1
                ),
                document.createTextNode(t(key))
            );

            if (index === stage) {
                step.setAttribute('aria-current', 'step');
            }

            steps.append(step);
        });
    }

    function renderActions(...buttons) {
        $('#actions').replaceChildren(
            group('div', 'action-inner', ...buttons)
        );
    }

    function renderSetup() {
        const panel = node('form', 'panel');
        panel.id = 'players-form';
        const names = repairNames ?? state.players;

        function validateNickname(input) {
            const error = nicknameError(input.value);
            input.setCustomValidity(error ? t(error) : '');
        }

        names.forEach((name, index) => {
            const input = node('input', 'input');

            input.type = 'text';
            input.maxLength = 40;
            input.required = true;
            input.pattern = '.*\\S.*';
            input.placeholder = t('nickname');
            input.value = String(name);
            input.dataset.name = String(index);

            input.setAttribute(
                'aria-label',
                t('playerName', { number: index + 1 })
            );

            input.addEventListener('invalid', () => {
                validateNickname(input);
            });

            input.addEventListener('input', () => {
                validateNickname(input);
                names[index] = input.value.slice(0, 40);

                if (!repairNames) save();
            });

            const row = group('div', 'name-row', node('span', 'avatar', index + 1), input);
            panel.append(row);
            if (repairNames) return;

            const remove = button('×', 'remove', () => {
                if (state.players.length <= 2) {
                    return;
                }

                state.players.splice(index, 1);

                render();
            });

            remove.disabled = state.players.length <= 2;

            remove.setAttribute(
                'aria-label',
                t('removePlayer', { number: index + 1 })
            );

            row.append(remove);
        });

        if (!repairNames) panel.append(
            button(t('addPlayer'), 'add', () => {
                state.players.push('');

                render();

                $$('[data-name]').at(-1)?.focus();
            }),
            node(
                'p',
                'hint',
                t('minimumPlayers')
            )
        );

        $('#app').replaceChildren(
            hero(
                t(repairNames ? 'savedGame' : 'newGame'),
                node('h1', '', t(repairNames ? 'confirmNicknames' : 'setupTitle')),
                node(
                    'p',
                    '',
                    t(repairNames ? 'repairDescription' : 'setupDescription')
                )
            ),
            sectionHeading(
                t('playerHeading'),
                t('playerCount', { count: state.players.length })
            ),
            panel
        );

        panel.addEventListener('submit', (event) => {
            event.preventDefault();

            const inputs = $$('[data-name]', panel);
            inputs.forEach(validateNickname);
            if (!panel.reportValidity()) {
                return;
            }

            state.players = inputs.map((input) => {
                return input.value.trim();
            });

            if (repairNames) {
                repairNames = null;
            } else {
                state.rates = { ...customRates };
                state.rounds = freshRounds(state.players);
                state.stage = 1;
                state.round = 0;
            }

            render(true);
        });

        const start = node('button', 'primary', t(repairNames ? 'continueGame' : 'start'));
        start.type = 'submit';
        start.setAttribute('form', panel.id);

        renderActions(start);
    }

    function numberInput(index, entry, key, title, positive) {
        const input = node(
            'input',
            positive ? 'input' : 'input numeric'
        );

        input.type = 'number';
        input.step = '1';
        input.min = String(positive ? 0 : -MAX_VALUE);
        input.max = String(MAX_VALUE);
        input.value = String(entry[key]);
        input.dataset.key = key;

        if (positive) {
            input.inputMode = 'numeric';
        }

        input.setAttribute(
            'aria-label',
            `${playerName(index)} : ${title}`
        );

        input.addEventListener('input', () => {
            entry[key] = integer(input.value, positive);

            if (
                input.value !== '' &&
                Number(input.value) !== entry[key]
            ) {
                input.value = String(entry[key]);
            }

            refreshRound();
        });

        input.addEventListener('focus', () => {
            input.select();
        });

        input.addEventListener('blur', () => {
            input.value = String(entry[key]);
        });

        return input;
    }

    function counter(index, entry, { key, className, single }) {
        const title = t(key);
        const label = group(
            'div',
            `label ${className}`,
            document.createTextNode(title),
            node(
                'small',
                '',
                t(key === 'three' ? 'rateCard' : 'rateCanasta', {
                    value: format(rates()[key])
                })
            )
        );

        if (key === 'three') {
            const bonus = node('small', 'three-bonus');

            bonus.dataset.threeBonus = '';

            label.append(bonus);
        }

        const value = node('span', 'value');

        value.dataset.sub = key;

        if (single) {
            const checkbox = node('input');
            checkbox.type = 'checkbox';
            checkbox.checked = entry[key] === 1;
            checkbox.dataset.key = key;
            checkbox.setAttribute('aria-label', `${playerName(index)} : ${title}`);

            checkbox.addEventListener('change', () => {
                entry[key] = Number(checkbox.checked);
                refreshRound();
            });

            return group(
                'div',
                'field',
                label,
                group('label', 'special-counter', checkbox),
                value
            );
        }

        const input = numberInput(
            index,
            entry,
            key,
            title,
            true
        );

        const change = (delta) => {
            entry[key] = integer(
                entry[key] + delta,
                true
            );

            input.value = String(entry[key]);

            refreshRound();
        };

        const minus = button('−', '', () => {
            change(-1);
        });

        minus.setAttribute(
            'aria-label',
            t('removeCounter', { title })
        );

        minus.dataset.minus = key;

        const plus = button('+', '', () => {
            change(1);
        });

        plus.setAttribute(
            'aria-label',
            t('addCounter', { title })
        );

        return group(
            'div',
            'field',
            label,
            group(
                'div',
                'counter',
                minus,
                input,
                plus
            ),
            value
        );
    }

    function signedCards(index, entry) {
        const title = t('cards');

        const input = numberInput(
            index,
            entry,
            'cards',
            title,
            false
        );

        const sign = button('±', 'sign', () => {
            entry.cards = -entry.cards;

            input.value = String(entry.cards);

            refreshRound();

            if (!entry.cards) {
                input.focus();
            }
        });

        sign.setAttribute(
            'aria-label',
            t('invertCards')
        );

        return group(
            'div',
            'field',
            group(
                'div',
                'label',
                document.createTextNode(title),
                node(
                    'small',
                    '',
                    t('netCards')
                )
            ),
            group(
                'div',
                'signed',
                sign,
                input
            )
        );
    }

    function playerCard(round, index) {
        const entry = round.entries[index];

        const scoreText = node('span');

        scoreText.dataset.score = '';

        const bonus = node('small');

        bonus.dataset.bonus = '';

        const total = node('strong');

        total.dataset.cumul = '';

        const card = group(
            'article',
            'player',
            group(
                'div',
                'player-head',
                node(
                    'span',
                    'avatar',
                    playerName(index).slice(0, 1).toUpperCase()
                ),
                group(
                    'div',
                    'who',
                    node('h3', '', playerName(index)),
                    bonus
                ),
                group(
                    'div',
                    'score',
                    scoreText,
                    node('small', '', t('roundPoints'))
                )
            ),
            ...COUNTERS.map((config) => {
                return counter(index, entry, config);
            }),
            signedCards(index, entry),
            group(
                'div',
                'cumul',
                node(
                    'span',
                    '',
                    t('cumulative')
                ),
                total
            )
        );

        card.dataset.player = String(index);

        return card;
    }

    function goToRound(index) {
        const firstPending = state.rounds.findIndex((round) => {
            return !round.done;
        });

        if (
            index < 0 ||
            index >= ROUND_COUNT ||
            (
                firstPending !== -1 &&
                index > firstPending
            )
        ) {
            return;
        }

        state.round = index;

        render(true);
    }

    function renderRound() {
        const round = state.rounds[state.round];

        const firstPending = state.rounds.findIndex((item) => {
            return !item.done;
        });

        const title = group(
            'h1',
            '',
            document.createTextNode(
                t('round', { number: state.round + 1 }) + ' '
            ),
            node(
                'span',
                'round-total',
                `/ ${ROUND_COUNT}`
            )
        );

        const banner = hero(
            t('inProgress', { count: state.players.length }),
            title,
            node(
                'p',
                '',
                t('roundDescription')
            )
        );

        banner.append(progress());

        const nav = node('nav', 'roundnav');

        nav.setAttribute('aria-label', t('rounds'));

        state.rounds.forEach((item, index) => {
            const className = index === state.round
                ? 'current'
                : item.done
                    ? 'done'
                    : '';

            const tab = button(
                t('roundShort', { number: index + 1 }) + (item.done ? ' ✓' : ''),
                className,
                () => goToRound(index)
            );

            tab.disabled =
                firstPending !== -1 &&
                index > firstPending;

            nav.append(tab);
        });

        const finishers = node('div', 'finisher-list');

        state.players.forEach((_, index) => {
            const choice = button(playerName(index), '', () => {
                round.finisher = index;

                refreshRound();
            });

            choice.dataset.finish = String(index);

            finishers.append(choice);
        });

        const error = node('div', 'error');

        error.id = 'roundError';

        error.setAttribute('role', 'alert');

        const panel = group(
            'div',
            'panel',
            node(
                'h2',
                '',
                t('firstFinisher')
            ),
            node(
                'p',
                '',
                t('finisherDescription')
            ),
            finishers,
            error
        );

        $('#app').replaceChildren(
            banner,
            nav,
            panel,
            sectionHeading(
                t('playerPoints'),
                t('round', { number: state.round + 1 })
            ),
            ...state.players.map((_, index) => {
                return playerCard(round, index);
            })
        );

        const actions = [];

        if (state.round > 0) {
            actions.push(
                button(t('back'), 'secondary', () => {
                    goToRound(state.round - 1);
                })
            );
        }

        actions.push(
            button(
                state.round === ROUND_COUNT - 1
                    ? t('finalRanking')
                    : t('validateRound', { number: state.round + 1 }),
                'primary',
                validateRound
            )
        );

        renderActions(...actions);

        refreshRound();
    }

    function refreshRound() {
        const round = state.rounds[state.round];

        $$('[data-finish]').forEach((choice) => {
            const index = Number(choice.dataset.finish);
            const selected = round.finisher === index;

            choice.classList.toggle(
                'selected',
                selected
            );

            choice.setAttribute(
                'aria-pressed',
                String(selected)
            );

            choice.textContent =
                playerName(index) +
                (selected ? ' · +100' : '');
        });

        $$('[data-player]').forEach((card) => {
            const index = Number(card.dataset.player);
            const entry = round.entries[index];

            const points = score(round, index);
            const total = cumulative(index, state.round + 1);

            $('[data-score]', card).textContent = format(points);

            $('.score', card).classList.toggle(
                'negative',
                points < 0
            );

            $('[data-bonus]', card).textContent =
                round.finisher === index
                    ? t('finishBonus')
                    : t('noFinishBonus');

            for (const { key, single } of COUNTERS) {
                $(`[data-sub="${key}"]`, card).textContent =
                    format(subtotal(entry, key));

                if (!single) {
                    $(`[data-minus="${key}"]`, card).disabled =
                        entry[key] === 0;
                }
            }

            $('[data-three-bonus]', card).textContent =
                entry.three >= 7
                    ? t('threeBonus')
                    : t('threeTarget');

            const cumul = $('[data-cumul]', card);

            cumul.textContent = t('points', { value: format(total) });

            cumul.classList.toggle(
                'negative',
                total < 0
            );
        });

        $('#roundError').textContent = '';

        save();
    }

    function validateRound() {
        const round = state.rounds[state.round];

        if (round.finisher === null) {
            $('#roundError').textContent =
                t('selectFinisher');

            window.scrollTo(0, 0);

            return;
        }

        round.done = true;

        if (state.round < ROUND_COUNT - 1) {
            state.round += 1;
        } else if (state.rounds.every((item) => item.done)) {
            state.stage = 2;
        }

        render(true);
    }

    function scoreTable() {
        const heading = group(
            'tr',
            '',
            node('th', '', t('playerColumn')),
            ...state.rounds.map((_, index) => {
                return node('th', '', t('roundShort', { number: index + 1 }));
            }),
            node('th', '', t('total'))
        );

        const body = node('tbody');

        state.players.forEach((_, index) => {
            const name = node(
                'th',
                '',
                playerName(index)
            );

            name.scope = 'row';

            const points = state.rounds.map((round) => {
                return score(round, index);
            });

            points.push(cumulative(index));

            body.append(
                group(
                    'tr',
                    '',
                    name,
                    ...points.map((value) => {
                        return node(
                            'td',
                            negative(value),
                            format(value)
                        );
                    })
                )
            );
        });

        return group(
            'div',
            'panel table-wrap',
            group(
                'table',
                '',
                group('thead', '', heading),
                body
            )
        );
    }

    function renderResults() {
        const ranked = state.players
            .map((_, index) => ({
                index,
                total: cumulative(index)
            }))
            .sort((a, b) => b.total - a.total);

        const winners = ranked.filter((player) => {
            return player.total === ranked[0].total;
        });

        const title = winners.length > 1
            ? t('tie')
            : t('winner', { name: playerName(winners[0].index) });

        const description = winners.length > 1
            ? t('tiedFirst')
            : t('victory');

        const banner = hero(
            t('finishedRounds', { count: ROUND_COUNT }),
            node('h1', '', title),
            group(
                'p',
                '',
                node(
                    'strong',
                    'winner',
                    t('longPoints', { value: format(ranked[0].total) })
                ),
                document.createTextNode(description)
            )
        );

        banner.append(progress());

        const panel = node('div', 'panel');

        let place = 0;
        let previous = null;

        ranked.forEach(({ index, total }, position) => {
            if (previous !== total) {
                place = position + 1;
            }

            previous = total;

            panel.append(
                group(
                    'div',
                    `rank ${place === 1 ? 'first' : ''}`,
                    node(
                        'span',
                        'position',
                        place
                    ),
                    node(
                        'span',
                        'rname',
                        playerName(index)
                    ),
                    node(
                        'span',
                        `rscore ${negative(total)}`,
                        t('points', { value: format(total) })
                    )
                )
            );
        });

        $('#app').replaceChildren(
            banner,
            sectionHeading(t('ranking')),
            panel,
            sectionHeading(t('scoreSheet')),
            scoreTable()
        );

        renderActions(
            button(t('correct'), 'secondary', () => {
                state.stage = 1;
                state.round = 0;

                render(true);
            }),
            button(t('newGame'), 'primary', () => {
                state = initialState([...state.players]);

                render(true);
            })
        );
    }

    function render(scroll = false) {
        const stage = repairNames ? 0 : state.stage;
        renderSteps(stage);

        if (stage === 0) {
            renderSetup();
        } else if (state.stage === 1) {
            renderRound();
        } else {
            renderResults();
        }

        save();

        if (scroll) {
            window.scrollTo(0, 0);
        }
    }

    let theme = window.matchMedia(
        '(prefers-color-scheme: dark)'
    ).matches
        ? 'dark'
        : 'light';

    try {
        const savedTheme = localStorage.getItem(THEME_KEY);

        if (
            savedTheme === 'dark' ||
            savedTheme === 'light'
        ) {
            theme = savedTheme;
        }
    } catch {
    }

    function applyTheme() {
        const dark = theme === 'dark';

        document.documentElement.dataset.theme = theme;

        $('#theme-light').checked = !dark;
        $('#theme-dark').checked = dark;

        $('meta[name="theme-color"]').content =
            dark ? '#101e19' : '#143d33';

        try {
            localStorage.setItem(THEME_KEY, theme);
        } catch {
        }
    }

    const settings = $('#settings');
    const rateForm = $('#rate-form');
    const rateToast = $('#rate-toast');
    let toastTimer;

    function hideRateToast() {
        clearTimeout(toastTimer);
        rateToast.hidden = true;
    }

    settings.addEventListener('close', hideRateToast);

    /** @type {HTMLSelectElement} */
    const languageSelect = document.querySelector('#language-select');

    function updateRateValidity(input) {
        input.setCustomValidity('');
        if (!input.validity.valid) {
            input.setCustomValidity(t('invalidRate', { max: format(MAX_VALUE) }));
        }
    }

    rateForm.addEventListener('input', (event) => {
        hideRateToast();
        updateRateValidity(event.target);
    });

    function localizedText(selector, key) {
        const element = $(selector);
        element.dataset.i18n = key;
        element.textContent = t(key);
    }

    function applyLanguage() {
        const showFinisherError = Boolean($('#roundError')?.textContent);
        canastaI18n.translateDocument();
        languageSelect.value = canastaI18n.language;
        $$('input', rateForm).forEach(updateRateValidity);

        render();
        if (showFinisherError) {
            localizedText('#roundError', 'selectFinisher');
        }
    }

    languageSelect.addEventListener('change', () => {
        canastaI18n.setLanguage(languageSelect.value);
        applyLanguage();
    });

    $('#settings-toggle').addEventListener('click', () => {
        const locked = state.stage !== 0;

        const values = rates();

        for (const key of Object.keys(DEFAULT_CUSTOM_RATES)) {
            const input = $(`#rate-${key}`);

            input.value = String(values[key]);
            input.disabled = locked;
            updateRateValidity(input);
        }

        $('#save-rates').disabled = locked;
        $('#reset-rates').disabled = locked;

        localizedText(
            '#rate-message',
            locked ? 'ratesLocked' : 'ratesAvailable'
        );

        settings.showModal();
    });

    $('#close-settings').addEventListener('click', () => {
        settings.close();
    });

    for (const value of ['light', 'dark']) {
        $(`#theme-${value}`).addEventListener('change', () => {
            theme = value;

            applyTheme();
        });
    }

    rateForm.addEventListener('submit', (event) => {
        event.preventDefault();

        if (
            state.stage !== 0 ||
            !rateForm.reportValidity()
        ) {
            return;
        }

        customRates = validateRates(
            Object.fromEntries(
                Object.keys(DEFAULT_CUSTOM_RATES).map((key) => [
                    key,
                    $(`#rate-${key}`).valueAsNumber
                ])
            )
        );

        try {
            localStorage.setItem(
                SETTINGS_KEY,
                JSON.stringify(customRates)
            );

            localizedText('#rate-message', 'ratesSaved');
            clearTimeout(toastTimer);
            rateToast.hidden = false;
            toastTimer = setTimeout(hideRateToast, 3000);
        } catch {
            hideRateToast();
            localizedText('#rate-message', 'ratesUnavailable');
        }
    });

    $('#reset-rates').addEventListener('click', () => {
        if (state.stage !== 0) {
            return;
        }

        for (const [key, value] of Object.entries(DEFAULT_CUSTOM_RATES)) {
            const input = $(`#rate-${key}`);
            input.value = String(value);
            updateRateValidity(input);
        }

        rateForm.requestSubmit();
    });

    const landscapeQuery = window.matchMedia(
        '(orientation: landscape)'
    );

    function updateOrientation() {
        const mobile = window.matchMedia(
            '(pointer: coarse)'
        ).matches;

        const physical = screen.orientation?.type;

        const landscape = mobile && (physical
            ? physical.startsWith('landscape')
            : landscapeQuery.matches);

        if (landscape && settings.open) {
            settings.close();
        }

        document.documentElement.dataset.landscape =
            String(landscape);

        for (const selector of ['header', 'main', '#actions']) {
            $(selector).inert = landscape;
        }

        $('#rotate-screen').hidden = !landscape;
    }

    window.addEventListener(
        'resize',
        updateOrientation
    );

    landscapeQuery.addEventListener?.(
        'change',
        updateOrientation
    );

    screen.orientation?.addEventListener(
        'change',
        updateOrientation
    );

    updateOrientation();

    let installPrompt = null;

    const installButton = $('#install-app');

    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();

        installPrompt = event;
        installButton.hidden = false;
    });

    installButton.addEventListener('click', async () => {
        if (!installPrompt) {
            return;
        }

        const prompt = installPrompt;

        installPrompt = null;
        installButton.hidden = true;

        try {
            await prompt.prompt();
            await prompt.userChoice;
        } catch {
        }
    });

    window.addEventListener('appinstalled', () => {
        installPrompt = null;
        installButton.hidden = true;

        localizedText('#install-help', 'installed');
    });

    const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        Reflect.get(navigator, 'standalone') === true;

    if (isStandalone) {
        localizedText('#install-help', 'standalone');
    }

    if (
        'serviceWorker' in navigator &&
        window.isSecureContext &&
        location.protocol !== 'file:'
    ) {
        navigator.serviceWorker
            .register('./sw.js')
            .then(() => navigator.serviceWorker.ready)
            .then(() => {
                localizedText('#offline-status', 'offlineReady');
            })
            .catch(() => {
                localizedText('#offline-status', 'offlineUnavailable');
            });
    } else {
        localizedText('#offline-status', 'httpsRequired');
    }

    applyTheme();

    applyLanguage();
})();
