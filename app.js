
'use strict';

(() => {
    const STORAGE_KEY = 'canasta-v7';
    const SETTINGS_KEY = 'canasta-v7-rates';
    const THEME_KEY = 'canasta-theme';

    const ROUND_COUNT = 4;
    const MAX_VALUE = 999999;

    const FIXED_RATES = Object.freeze({
        three: 100,
        red: 500,
        black: 300,
        joker: 800
    });

    const DEFAULT_CUSTOM_RATES = Object.freeze({
        five: 2500,
        seven: 3500
    });

    const COUNTERS = Object.freeze([
        {
            key: 'three',
            title: '♥ 3 rouges',
            className: 'red'
        },
        {
            key: 'red',
            title: 'Canastas rouges',
            className: 'red'
        },
        {
            key: 'black',
            title: 'Canastas noires',
            className: ''
        },
        {
            key: 'joker',
            title: 'Canastas de jokers',
            className: 'joker-label'
        },
        {
            key: 'five',
            title: 'Canastas de 5',
            className: 'five-label'
        },
        {
            key: 'seven',
            title: 'Canastas de 7',
            className: 'seven-label'
        }
    ]);

    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        [...root.querySelectorAll(selector)];

    const numberFormatter = new Intl.NumberFormat('fr-FR');

    const format = (number) => numberFormatter.format(number);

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
            return validateRates(
                JSON.parse(localStorage.getItem(SETTINGS_KEY))
            );
        } catch {
            return { ...DEFAULT_CUSTOM_RATES };
        }
    }

    let customRates = loadRates();

    function rates() {
        return {
            ...FIXED_RATES,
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

        const countersTotal = Object.keys(FIXED_RATES)
            .concat('five', 'seven')
            .reduce((sum, key) => {
                return sum + subtotal(entry, key);
            }, 0);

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
        return state.players[index].trim()
            || `Joueur ${index + 1}`;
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
                joker: integer(entry.joker ?? 0, true),
                five: integer(entry.five ?? 0, true),
                seven: integer(entry.seven ?? 0, true),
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

    function save() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(state)
            );

            $('#storage').textContent =
                '✓ Partie sauvegardée sur cet appareil';
        } catch {
            $('#storage').textContent =
                'Sauvegarde indisponible sur ce navigateur.';
        }
    }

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

        bar.setAttribute('aria-label', 'Progression');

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

    function renderSteps() {
        const steps = $('#steps');

        steps.replaceChildren();

        ['Joueurs', 'Manches', 'Résultat'].forEach((title, index) => {
            if (index) {
                steps.append(
                    node('span', 'step-line')
                );
            }

            const className = index === state.stage
                ? 'active'
                : index < state.stage
                    ? 'done'
                    : '';

            const step = group(
                'span',
                `step ${className}`,
                node(
                    'i',
                    '',
                    index < state.stage ? '✓' : index + 1
                ),
                document.createTextNode(title)
            );

            if (index === state.stage) {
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
        const panel = node('div', 'panel');

        state.players.forEach((name, index) => {
            const input = node('input', 'input');

            input.type = 'text';
            input.maxLength = 40;
            input.placeholder = `Joueur ${index + 1}`;
            input.value = name;
            input.dataset.name = String(index);

            input.setAttribute(
                'aria-label',
                `Nom du joueur ${index + 1}`
            );

            input.addEventListener('input', () => {
                state.players[index] = input.value.slice(0, 40);

                save();
            });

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
                `Retirer le joueur ${index + 1}`
            );

            panel.append(
                group(
                    'div',
                    'name-row',
                    node('span', 'avatar', index + 1),
                    input,
                    remove
                )
            );
        });

        panel.append(
            button('＋ Ajouter un joueur', 'add', () => {
                state.players.push('');

                render();

                $$('[data-name]').at(-1)?.focus();
            }),
            node(
                'p',
                'hint',
                '2 joueurs minimum. Aucun maximum prédéfini.'
            )
        );

        $('#app').replaceChildren(
            hero(
                'Nouvelle partie',
                node('h1', '', 'À qui le tour ?'),
                node(
                    'p',
                    '',
                    'Ajoutez les joueurs autour de la table. La partie se joue en quatre manches.'
                )
            ),
            sectionHeading(
                'Les joueurs',
                `${state.players.length} joueurs`
            ),
            panel
        );

        renderActions(
            button('Commencer la partie →', 'primary', () => {
                state.players = state.players.map((_, index) => {
                    return playerName(index);
                });

                state.rates = { ...customRates };
                state.rounds = freshRounds(state.players);
                state.stage = 1;
                state.round = 0;

                render(true);
            })
        );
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

    function counter(index, entry, { key, title, className }) {
        const label = group(
            'div',
            `label ${className}`,
            document.createTextNode(title),
            node(
                'small',
                '',
                `${format(rates()[key])} pts / ${key === 'three' ? 'carte' : 'canasta'}`
            )
        );

        if (key === 'three') {
            const bonus = node('small', 'three-bonus');

            bonus.dataset.threeBonus = '';

            label.append(bonus);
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
            `Retirer : ${title}`
        );

        minus.dataset.minus = key;

        const plus = button('+', '', () => {
            change(1);
        });

        plus.setAttribute(
            'aria-label',
            `Ajouter : ${title}`
        );

        const value = node('span', 'value');

        value.dataset.sub = key;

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
        const title = 'Points des cartes';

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
            'Inverser le signe des points des cartes'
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
                    'Total net, positif ou négatif'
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
                    node('small', '', 'pts manche')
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
                    'Cumul après cette manche'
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
                `Manche ${state.round + 1} `
            ),
            node(
                'span',
                'round-total',
                `/ ${ROUND_COUNT}`
            )
        );

        const banner = hero(
            `Partie en cours · ${state.players.length} joueurs`,
            title,
            node(
                'p',
                '',
                'Indiquez les points obtenus par chaque joueur.'
            )
        );

        banner.append(progress());

        const nav = node('nav', 'roundnav');

        nav.setAttribute('aria-label', 'Manches');

        state.rounds.forEach((item, index) => {
            const className = index === state.round
                ? 'current'
                : item.done
                    ? 'done'
                    : '';

            const tab = button(
                `M. ${index + 1}${item.done ? ' ✓' : ''}`,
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
                'Qui a terminé en premier ?'
            ),
            node(
                'p',
                '',
                'Un seul joueur reçoit les 100 points de sortie.'
            ),
            finishers,
            error
        );

        $('#app').replaceChildren(
            banner,
            nav,
            panel,
            sectionHeading(
                'Points des joueurs',
                `Manche ${state.round + 1}`
            ),
            ...state.players.map((_, index) => {
                return playerCard(round, index);
            })
        );

        const actions = [];

        if (state.round > 0) {
            actions.push(
                button('← Retour', 'secondary', () => {
                    goToRound(state.round - 1);
                })
            );
        }

        actions.push(
            button(
                state.round === ROUND_COUNT - 1
                    ? 'Voir le classement final →'
                    : `Valider la manche ${state.round + 1} →`,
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
                    ? 'Sortie : +100 pts'
                    : 'Pas de bonus de sortie';

            const keys = Object.keys(FIXED_RATES)
                .concat('five', 'seven');

            for (const key of keys) {
                $(`[data-sub="${key}"]`, card).textContent =
                    format(subtotal(entry, key));

                $(`[data-minus="${key}"]`, card).disabled =
                    entry[key] === 0;
            }

            $('[data-three-bonus]', card).textContent =
                entry.three >= 7
                    ? '✓ Bonus de 300 pts inclus'
                    : '7 cartes = 1 000 pts';

            const cumul = $('[data-cumul]', card);

            cumul.textContent = `${format(total)} pts`;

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
                'Sélectionnez le joueur qui a terminé en premier.';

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
            node('th', '', 'Joueur'),
            ...state.rounds.map((_, index) => {
                return node('th', '', `M. ${index + 1}`);
            }),
            node('th', '', 'Total')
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
            ? 'Égalité !'
            : `Bravo ${playerName(winners[0].index)} !`;

        const description = winners.length > 1
            ? ' · Première place ex æquo'
            : ' · Victoire de la partie';

        const banner = hero(
            `${ROUND_COUNT} manches terminées`,
            node('h1', '', title),
            group(
                'p',
                '',
                node(
                    'strong',
                    'winner',
                    `${format(ranked[0].total)} points`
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
                        `${format(total)} pts`
                    )
                )
            );
        });

        $('#app').replaceChildren(
            banner,
            sectionHeading('Classement final'),
            panel,
            sectionHeading('Feuille de scores'),
            scoreTable()
        );

        renderActions(
            button('Corriger', 'secondary', () => {
                state.stage = 1;
                state.round = 0;

                render(true);
            }),
            button('Nouvelle partie', 'primary', () => {
                state = initialState([...state.players]);

                render(true);
            })
        );
    }

    function render(scroll = false) {
        renderSteps();

        if (state.stage === 0) {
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

    $('#settings-toggle').addEventListener('click', () => {
        const locked = state.stage !== 0;

        const values = locked
            ? state.rates
            : customRates;

        for (const key of ['five', 'seven']) {
            const input = $(`#rate-${key}`);

            input.value = String(values[key]);
            input.disabled = locked;
        }

        $('#save-rates').disabled = locked;
        $('#reset-rates').disabled = locked;

        $('#rate-message').textContent = locked
            ? 'Barème verrouillé jusqu’à la prochaine partie.'
            : 'Ces valeurs seront utilisées pour toute la prochaine partie.';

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

        customRates = validateRates({
            five: $('#rate-five').valueAsNumber,
            seven: $('#rate-seven').valueAsNumber
        });

        try {
            localStorage.setItem(
                SETTINGS_KEY,
                JSON.stringify(customRates)
            );

            $('#rate-message').textContent =
                'Barème enregistré.';
        } catch {
            $('#rate-message').textContent =
                'Barème appliqué, mais stockage indisponible.';
        }
    });

    $('#reset-rates').addEventListener('click', () => {
        if (state.stage !== 0) {
            return;
        }

        $('#rate-five').value =
            String(DEFAULT_CUSTOM_RATES.five);

        $('#rate-seven').value =
            String(DEFAULT_CUSTOM_RATES.seven);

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

        const landscape = mobile && physical
            ? physical.startsWith('landscape')
            : landscapeQuery.matches;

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

        $('#install-help').textContent =
            'Application installée.';
    });

    const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        Reflect.get(navigator, 'standalone') === true;

    if (isStandalone) {
        $('#install-help').textContent =
            'Application ouverte en mode installé.';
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
                $('#offline-status').textContent =
                    'Prête pour une utilisation hors connexion.';
            })
            .catch(() => {
                $('#offline-status').textContent =
                    'Mode hors connexion indisponible.';
            });
    } else {
        $('#offline-status').textContent =
            'Installation et cache hors ligne : hébergement HTTPS requis.';
    }

    applyTheme();

    render();
})();
