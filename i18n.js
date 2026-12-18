'use strict';

const canastaI18n = (() => {
    const LANGUAGE_KEY = 'canasta-language';

    const translations = {
        fr: {
            documentTitle: 'Canasta — La feuille de scores',
            tagline: 'La feuille de scores',
            settings: 'Paramètres',
            steps: 'Étapes de la partie',
            close: 'Fermer',
            appearance: 'Apparence',
            light: 'Mode clair',
            dark: 'Mode sombre',
            language: 'Langue',
            customRates: 'Barème personnalisé',
            rateRed: 'Canasta rouge',
            rateBlack: 'Canasta noire',
            joker: 'Canasta de jokers',
            five: 'Canasta de 5',
            seven: 'Canasta de 7',
            pts: 'pts',
            saveRates: 'Enregistrer',
            resetRates: 'Rétablir les valeurs par défaut',
            ratesLocked: 'Barème verrouillé jusqu’à la prochaine partie.',
            ratesAvailable: 'Ces valeurs seront utilisées pour toute la prochaine partie.',
            ratesSaved: 'Barème enregistré.',
            ratesUnavailable: 'Barème appliqué, mais stockage indisponible.',
            installation: 'Installation',
            installApp: 'Installer Canasta',
            installHelp: 'Depuis le menu du navigateur : Installer l’application ou Ajouter à l’écran d’accueil.',
            installed: 'Application installée.',
            standalone: 'Application ouverte en mode installé.',
            offlineReady: 'Prête pour une utilisation hors connexion.',
            offlineUnavailable: 'Mode hors connexion indisponible.',
            httpsRequired: 'Installation et cache hors ligne : hébergement HTTPS requis.',
            rotate: 'Tournez votre téléphone',
            portrait: 'Canasta se joue uniquement en mode vertical.',
            nickname: 'Votre pseudo',
            genericName: 'Choisis un pseudo personnel à la place du nom par défaut.',
            savedGame: 'Partie sauvegardée',
            confirmNicknames: 'Quels sont vos pseudos ?',
            repairDescription: 'Complétez les pseudos pour retrouver votre feuille de scores.',
            continueGame: 'Continuer →',
            playerName: 'Nom du joueur {number}',
            removePlayer: 'Retirer le joueur {number}',
            addPlayer: '＋ Ajouter un joueur',
            requiredName: 'Veuillez renseigner le nom du joueur.',
            invalidRate: 'Saisissez un nombre entier entre 0 et {max}.',
            playerCount: '{count} joueurs',
            minimumPlayers: '2 joueurs minimum. Aucun maximum prédéfini.',
            newGame: 'Nouvelle partie',
            setupTitle: 'À qui le tour ?',
            setupDescription: 'Ajoutez les joueurs autour de la table. La partie se joue en quatre manches.',
            players: 'Joueurs',
            playerHeading: 'Les joueurs',
            rounds: 'Manches',
            result: 'Résultat',
            start: 'Commencer la partie →',
            saved: '✓ Partie sauvegardée sur cet appareil',
            storageUnavailable: 'Sauvegarde indisponible sur ce navigateur.',
            progress: 'Progression',
            three: '♥ 3 rouges',
            red: 'Canastas rouges',
            black: 'Canastas noires',
            rateCard: '{value} pts / carte',
            rateCanasta: '{value} pts / canasta',
            addCounter: 'Ajouter : {title}',
            removeCounter: 'Retirer : {title}',
            cards: 'Points des cartes',
            invertCards: 'Inverser le signe des points des cartes',
            netCards: 'Total net, positif ou négatif',
            roundPoints: 'pts manche',
            cumulative: 'Cumul après cette manche',
            round: 'Manche {number}',
            inProgress: 'Partie en cours · {count} joueurs',
            roundDescription: 'Indiquez les points obtenus par chaque joueur.',
            roundShort: 'M. {number}',
            firstFinisher: 'Qui a terminé en premier ?',
            finisherDescription: 'Un seul joueur reçoit les 100 points de sortie.',
            playerPoints: 'Points des joueurs',
            back: '← Retour',
            finalRanking: 'Voir le classement final →',
            validateRound: 'Valider la manche {number} →',
            finishBonus: 'Sortie : +100 pts',
            noFinishBonus: 'Pas de bonus de sortie',
            threeBonus: '✓ Bonus de 300 pts inclus',
            threeTarget: '7 cartes = 1 000 pts',
            points: '{value} pts',
            selectFinisher: 'Sélectionnez le joueur qui a terminé en premier.',
            playerColumn: 'Joueur',
            total: 'Total',
            tie: 'Égalité !',
            winner: 'Bravo {name} !',
            tiedFirst: ' · Première place ex æquo',
            victory: ' · Victoire de la partie',
            finishedRounds: '{count} manches terminées',
            longPoints: '{value} points',
            ranking: 'Classement final',
            scoreSheet: 'Feuille de scores',
            correct: 'Corriger'
        },
        en: {
            documentTitle: 'Canasta — Score sheet',
            tagline: 'Score sheet',
            settings: 'Settings',
            steps: 'Game steps',
            close: 'Close',
            appearance: 'Appearance',
            light: 'Light mode',
            dark: 'Dark mode',
            language: 'Language',
            customRates: 'Custom scoring',
            rateRed: 'Red canasta',
            rateBlack: 'Black canasta',
            joker: 'Joker canasta',
            five: 'Canasta of 5s',
            seven: 'Canasta of 7s',
            pts: 'pts',
            saveRates: 'Save',
            resetRates: 'Restore defaults',
            ratesLocked: 'Scoring is locked until the next game.',
            ratesAvailable: 'These values will be used throughout the next game.',
            ratesSaved: 'Scoring saved.',
            ratesUnavailable: 'Scoring applied, but storage is unavailable.',
            installation: 'Installation',
            installApp: 'Install Canasta',
            installHelp: 'From the browser menu, choose Install app or Add to Home Screen.',
            installed: 'App installed.',
            standalone: 'App running in standalone mode.',
            offlineReady: 'Ready to use offline.',
            offlineUnavailable: 'Offline mode unavailable.',
            httpsRequired: 'Installing and caching for offline use requires HTTPS.',
            rotate: 'Rotate your phone',
            portrait: 'Canasta is played in portrait mode only.',
            nickname: 'Your nickname',
            genericName: 'Choose a personal nickname instead of a default player name.',
            savedGame: 'Saved game',
            confirmNicknames: 'What are your nicknames?',
            repairDescription: 'Fill in the nicknames to return to your score sheet.',
            continueGame: 'Continue →',
            playerName: 'Player {number} name',
            removePlayer: 'Remove player {number}',
            addPlayer: '＋ Add a player',
            requiredName: 'Please enter the player’s name.',
            invalidRate: 'Enter a whole number between 0 and {max}.',
            playerCount: '{count} players',
            minimumPlayers: 'At least 2 players. No predefined maximum.',
            newGame: 'New game',
            setupTitle: 'Who’s playing?',
            setupDescription: 'Add the players around the table. The game is played in four rounds.',
            players: 'Players',
            playerHeading: 'The players',
            rounds: 'Rounds',
            result: 'Results',
            start: 'Start game →',
            saved: '✓ Game saved on this device',
            storageUnavailable: 'Storage unavailable in this browser.',
            progress: 'Progress',
            three: '♥ Red 3s',
            red: 'Red canastas',
            black: 'Black canastas',
            rateCard: '{value} pts / card',
            rateCanasta: '{value} pts / canasta',
            addCounter: 'Add {title}',
            removeCounter: 'Remove {title}',
            cards: 'Card points',
            invertCards: 'Reverse the sign of the card points',
            netCards: 'Net total, positive or negative',
            roundPoints: 'round pts',
            cumulative: 'Total after this round',
            round: 'Round {number}',
            inProgress: 'Game in progress · {count} players',
            roundDescription: 'Enter the points earned by each player.',
            roundShort: 'R. {number}',
            firstFinisher: 'Who went out first?',
            finisherDescription: 'Only one player receives the 100-point going-out bonus.',
            playerPoints: 'Player scores',
            back: '← Back',
            finalRanking: 'View final ranking →',
            validateRound: 'Confirm round {number} →',
            finishBonus: 'Going out: +100 pts',
            noFinishBonus: 'No going-out bonus',
            threeBonus: '✓ 300-point bonus included',
            threeTarget: '7 cards = 1,000 pts',
            points: '{value} pts',
            selectFinisher: 'Select the player who went out first.',
            playerColumn: 'Player',
            total: 'Total',
            tie: 'It’s a tie!',
            winner: 'Well done, {name}!',
            tiedFirst: ' · Tied for first place',
            victory: ' · Game winner',
            finishedRounds: '{count} rounds completed',
            longPoints: '{value} points',
            ranking: 'Final ranking',
            scoreSheet: 'Score sheet',
            correct: 'Edit scores'
        }
    };

    function initialLanguage() {
        try {
            const saved = localStorage.getItem(LANGUAGE_KEY);
            if (Object.keys(translations).includes(saved)) {
                return saved;
            }
        } catch {
        }

        const preferred = navigator.languages?.length
            ? navigator.languages
            : [navigator.language];
        for (const locale of preferred) {
            const base = locale?.split('-')[0].toLowerCase();
            if (Object.keys(translations).includes(base)) {
                return base;
            }
        }
        return 'fr';
    }

    let language;
    let numberFormatter;

    function t(key, values = {}) {
        return translations[language][key].replace(
            /\{(\w+)}/g,
            (_, name) => values[name]
        );
    }

    const format = (number) => numberFormatter.format(number);

    function setLanguage(next) {
        if (!Object.keys(translations).includes(next)) {
            return;
        }

        language = next;
        numberFormatter = new Intl.NumberFormat(language);
        try {
            localStorage.setItem(LANGUAGE_KEY, language);
        } catch {
        }
    }

    function translateDocument() {
        document.documentElement.lang = language;
        document.title = t('documentTitle');

        document.querySelectorAll('[data-i18n]').forEach((element) => {
            element.textContent = t(element.dataset.i18n);
        });

        document.querySelectorAll('[data-i18n-aria]').forEach((element) => {
            element.setAttribute('aria-label', t(element.dataset.i18nAria));
        });

        document.querySelectorAll('[data-i18n-title]').forEach((element) => {
            element.title = t(element.dataset.i18nTitle);
        });
    }

    setLanguage(initialLanguage());

    return {
        t,
        format,
        setLanguage,
        translateDocument,
        get language() {
            return language;
        }
    };
})();
