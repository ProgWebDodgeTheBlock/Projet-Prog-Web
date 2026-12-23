
// -------------------------------------------------------------------------------------------------------------------------
// DÉFINITION DES CLASSES
// -------------------------------------------------------------------------------------------------------------------------

class Position {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
}

function interVallesDisjoints(a1, b1, a2, b2) { 
    return b1 < a2 || b2 < a1;
}

function collisionDetectee(position1, largeur1, hauteur1, position2, largeur2, hauteur2) {
    const x1 = position1.x;
    const x2 = position2.x;
    const y1 = position1.y;
    const y2 = position2.y;
    const w1 = largeur1;
    const w2 = largeur2;
    const h1 = hauteur1;
    const h2 = hauteur2;
    return !interVallesDisjoints(x1, x1+w1, x2, x2+w2) && !interVallesDisjoints(y1, y1+h1, y2, y2+h2);
}

// Fonction qui convertit un chrono brut en ms en une string au format HH:MM:SS
function chronoFormatPrésentable(chrono_ms) {
    const chrono_sec = Math.round(chrono_ms / 1000);

    let secondes = chrono_sec % 60;
    if (secondes < 10) {
        secondes = '0' + String(secondes);
    }
    else {
        secondes = String(secondes);
    }

    let minutes = Math.floor(chrono_sec / 60) % 60;
    if (minutes < 10) {
        minutes = '0' + String(minutes);
    }
    else {
        minutes = String(minutes);
    }

    let heures = Math.floor(chrono_sec / 3600) % 24;
    if (heures < 10) {
        heures = '0' + String(heures);
    }
    else {
        heures = String(heures);
    }

    return `${heures}:${minutes}:${secondes}`;
}

class Joueur {
    constructor(pseudo, nombreTentatives = 0) {
        this.position = new Position(0, 0);
        // On se renseigne sur le sprite choisi
        this.sprite = document.querySelector('#chevalier');
        this.sprite.style.display = "none"; // On cache le sprite du joueur jusqu'à ce que le jeu commence
        // IMPORTANT : ici width et height sont les attributs HTML et non CSS
        this.largeur_sprite = this.sprite.width;
        this.hauteur_sprite = this.sprite.height;

        this.en_l_air = false;
        this.dateDebutSaut = null;
        this.touché = false;
        this.nombreVies = 3;
        this.dateDebutInvul = null;

        this.valeur_score = 0;
        this.valeur_chrono = '00:00:00';
        this.pseudo = pseudo;
        this.nombreTentatives = nombreTentatives;
    }
    recentrerPosition() {
        this.position.x = (jeu.largeurZoneJeu - this.largeur_sprite) / 2;
        this.position.y = (jeu.hauteurZoneJeu - this.hauteur_sprite) / 2;
    }
    // Fonction s'utilisant pour mettre à jour le nombre de tentatives du joueur et récupérer le numéro de la prochaine tentative
    recupererProchaineTentative() {
        this.nombreTentatives++;
        return this.nombreTentatives;
    }
}

class Jeu {
    // Cette classe n'a pour vocation de n'avoir qu'une seule instanciation globale
    constructor(pseudoJoueur, difficulté = "Moyen", nombreTentatives = 0) {
        this.vitesseJoueur = 500; // Vitesse du joueur en pixels par seconde
        this.dateDernièreFrame = null;
        this.etat = "Non commencé";
        this.difficulté = difficulté;
        this.joueurActuel = new Joueur(pseudoJoueur, nombreTentatives);
        this.largeurZoneJeu = null;
        this.hauteurZoneJeu = null;
        this.listeEnnemis = [];
        this.dateLancementChrono = null;
        this.selecteur_chrono = document.querySelector('#chrono');
        this.selecteur_score = document.querySelector('#score');
    }
    ajouterEnnemi(ennemi) {
        this.listeEnnemis.push(ennemi);
    }
    viderListeEnnemis() {
        for (const ennemi of this.listeEnnemis) {
            ennemi.disparaitre(); // On supprime le sprite de l'ennemi du DOM
        }
        this.listeEnnemis = []; // On vide la liste des ennemis
    }
    actualiserEnnemis(temps_ms_écoulé_depuis_dernière_frame) {
        for (const ennemi of this.listeEnnemis) {
            if (ennemi.enVie) {
                ennemi.actualiser(temps_ms_écoulé_depuis_dernière_frame);
                // Partie collision avec le joueur
                if (collisionDetectee(
                    this.joueurActuel.position, 
                    this.joueurActuel.sprite.width,
                    this.joueurActuel.sprite.height,
                    ennemi.position,
                    ennemi.sprite.width,
                    ennemi.sprite.height) 
                && !this.joueurActuel.en_l_air 
                && ennemi.sprite.style.opacity == 1.0
                && this.joueurActuel.touché == false
                )
                {
                    this.joueurActuel.nombreVies--;
                    this.joueurActuel.touché = true;
                    this.joueurActuel.dateDebutInvul = Date.now();
                    const coeur = document.querySelector('#div-vies img.affiché');
                    if (coeur) {
                        coeur.classList.add('caché');
                        coeur.classList.remove('affiché');
                    }
                    if (this.joueurActuel.nombreVies <= 0) {
                        this.terminer();
                        return;
                    }
                }
            }
            else {
                // On supprime l'ennemi de la liste des ennemis
                const index = this.listeEnnemis.indexOf(ennemi);
                if (index > -1) {
                    this.listeEnnemis.splice(index, 1); // Puis on le supprime pour de bon dans la liste du jeu global
                }
            }
        }
    }
    apparitionEnnemis() { //fonction qui fait apparaitre les ennemsi aléatoirement
        switch (jeu.difficulté) {//case en fonction de la difficulté
        // uniquement depuis le haut, taux d'apparition de 2 par seconde
        case "Facile":
            if ((this.etat=="En cours") && (Math.random()<2/60)) {
                let new_ennemis= new Ennemi("F.jpeg", 0, 90);
                new_ennemis.apparaitre((jeu.largeurZoneJeu - new_ennemis.largeur)*Math.random(), 0);
                jeu.ajouterEnnemi(new_ennemis);
            }
            break;
        
        // Même taux de spawn, plus des ennemis qui arrivent aussi en spirale maintenant
        case "Moyen":
            // 2 par secondes de haut en bas
            if ((this.etat=="En cours") && (Math.random()<2/60)) {
                    let new_ennemis= new Ennemi("F.jpeg", 0, 100);
                    new_ennemis.apparaitre((jeu.largeurZoneJeu - new_ennemis.largeur)*Math.random(), 0);
                    jeu.ajouterEnnemi(new_ennemis);
            }
            
            // 0.3 ennemis par seconde au total qui arrivent en spirale du haut ou du bas
            if ((this.etat=="En cours") && (Math.random()<0.15/60)) {
                const new_ennemis= new Ennemi("F.jpeg", 0, 100, "spirale");
                new_ennemis.apparaitre((jeu.largeurZoneJeu - new_ennemis.largeur)*Math.random(), 0);
                jeu.ajouterEnnemi(new_ennemis);
            }
            if ((this.etat=="En cours") && (Math.random()<0.15/60)) {
                const new_ennemis= new Ennemi("F.jpeg", 0, 100, "spirale");
                new_ennemis.apparaitre((jeu.largeurZoneJeu - new_ennemis.largeur)*Math.random(), this.hauteurZoneJeu - new_ennemis.largeur);
                jeu.ajouterEnnemi(new_ennemis);
            }
            break;
            

        // 0.4 d'ennemis classiques pour chaque direction et 1/14 de boss en spirale
        case "Difficile": 
            if (this.etat=="En cours") {
                const t = Math.random();
                if (t< 0.4/60) { // De haut en bas
                    let new_ennemis= new Ennemi("F.jpeg", 0, 50);
                    new_ennemis.apparaitre((jeu.largeurZoneJeu - new_ennemis.largeur)*Math.random(), 0);
                    jeu.ajouterEnnemi(new_ennemis);
                }
                if (t< 0.4/60) { // De bas en haut
                    let new_ennemis= new Ennemi("F.jpeg", 0, -50);
                    new_ennemis.apparaitre((jeu.largeurZoneJeu - new_ennemis.largeur)*Math.random(), jeu.hauteurZoneJeu - new_ennemis.hauteur);
                    jeu.ajouterEnnemi(new_ennemis);
                }
                if (t< 0.4/60) { // De gauche à droite
                    let new_ennemis= new Ennemi("F.jpeg", 75, 0);
                    new_ennemis.apparaitre(0, (jeu.hauteurZoneJeu - new_ennemis.hauteur)*Math.random());
                    jeu.ajouterEnnemi(new_ennemis);
                }
                if (t< 0.4/60) { // De droite à gauche
                    let new_ennemis= new Ennemi("F.jpeg", -75, 0);
                    new_ennemis.apparaitre(jeu.largeurZoneJeu - new_ennemis.largeur, (jeu.hauteurZoneJeu - new_ennemis.hauteur)*Math.random());
                    jeu.ajouterEnnemi(new_ennemis);
                }
                if (t< 0.2/60){ // Boss en spirale
                    let new_ennemis= new Boss("F.jpeg", 0, 0, 'spirale');
                    new_ennemis.apparaitre(jeu.largeurZoneJeu/4 - new_ennemis.largeur/2 + Math.random()*(jeu.largeurZoneJeu/2), 
                                           jeu.hauteurZoneJeu/4 - new_ennemis.hauteur/2 + Math.random()*(jeu.hauteurZoneJeu/2)
                    );
                    jeu.ajouterEnnemi(new_ennemis);
                }
            }
            break;
        default:
            if ((this.etat=="En cours") && (Math.random()<1/60)) {
                const t = Math.random();
                let new_ennemis= new Ennemi("F.jpeg", 0, 90);
                new_ennemis.apparaitre((jeu.largeurZoneJeu - new_ennemis.largeur)*Math.random(), 0);
                jeu.ajouterEnnemi(new_ennemis);
            }
        }
    }
    // Fonction pour faire sauter le joueur en changeant l'opacité de son sprite
    sauter() {
        // Si on est déjà en l'air, il ne faut pas perturber le saut actuel
        if (this.joueurActuel.en_l_air === false) {
            this.joueurActuel.en_l_air = true;
            this.joueurActuel.dateDebutSaut = Date.now();
        }
    }
    // Fonction donnant l'altitude du saut en fonction du temps
    altitudeSaut(temps) {
        // Je mets sous forme canonique pour qu'on voit bien les racines du polynômes (là où le sprite est au sol)
        switch (this.difficulté) {
            case "Facile":
                return -2.8*(temps-0)*(temps-1);
                break;
            case "Moyen":
                return (-70/9)*(temps-0)*(temps-0.6);
                break;
            case "Difficile":
                return -17.5*(temps-0)*(temps-0.4);
                break;
            default:
                return -2.8*(temps-0)*(temps-1);
                break;
        }
        
    }
    valeur_invulnérabilité(temps_ms) {
        let temps_sec = temps_ms / 1000;
        // TO DO
    }
    gérerInvulnérabilité() {
        const j = this.joueurActuel;
        if (!j.touché) return;
        if (Date.now() - j.dateDebutInvul > 1500) {
            j.touché = false;
            j.sprite.style.visibility = "visible";
        } else {
            j.sprite.style.visibility = Math.floor(Date.now() / 100) % 2 ? "hidden" : "visible";
        }
    }

        
    gérerSaut() {
        // On récupère le niveau d'opacité qui correspond à l'altitude du joueur
        // 1 -> le joueur est au sol, 0.3 -> le joueur est au sommet de son saut
        if (this.joueurActuel.en_l_air === true) {
            const temps_écoulé_depuis_t0 = Date.now() - this.joueurActuel.dateDebutSaut; // en ms
            let nouvelleOpacité = 1 - this.altitudeSaut(temps_écoulé_depuis_t0 / 1000);
            // Il faut borner à l'opacité max, on ne va pas "sous terre" non plus
            if (nouvelleOpacité > 1) {
                nouvelleOpacité = 1.0;
                // Si ça arrive, c'est accessoirement qu'on est revenu au sol et que le saut est terminé
                this.joueurActuel.dateDebutSaut = null;
                this.joueurActuel.en_l_air = false;
            }
            // Enfin, on met à jour l'opacité dans le sprite du DOM
            this.joueurActuel.sprite.style.opacity = nouvelleOpacité;
        }
    }
    // Fonction pour mettre à jour la position du joueur en fonction des entrées clavier
    // x et y sont des incréments en pixels par seconde, et non des positions absolues
    incrémenterPostionJoueur(x, y, temps_ms_écoulé_depuis_dernière_frame) { 
        // On convertit les incréments fournis de pixels par seconde à pixels par frame
        x = x * (temps_ms_écoulé_depuis_dernière_frame / 1000);
        y = y * (temps_ms_écoulé_depuis_dernière_frame / 1000);

        // On met à jour la position du joueur
        this.joueurActuel.position.x += x;
        this.joueurActuel.position.y += y;

        // On borne la position du joueur pour qu'il ne sorte pas de la zone de jeu
        // Cas où le joueur dépasse la largeur gauche de la zone de jeu
        if (this.joueurActuel.position.x < 0) {
            this.joueurActuel.position.x = 0;
        }
        // Cas où le joueur dépasse la largeur droite de la zone de jeu
        else if (this.joueurActuel.position.x > this.largeurZoneJeu - this.joueurActuel.largeur_sprite) {
            this.joueurActuel.position.x = this.largeurZoneJeu - this.joueurActuel.largeur_sprite;
        }
        // Cas où le joueur dépasse le haut de la zone de jeu
        if (this.joueurActuel.position.y < 0) {
            this.joueurActuel.position.y = 0;
        }
        // Cas où le joueur dépasse le bas de la zone de jeu
        else if (this.joueurActuel.position.y > this.hauteurZoneJeu - this.joueurActuel.hauteur_sprite) {
            this.joueurActuel.position.y = this.hauteurZoneJeu - this.joueurActuel.hauteur_sprite;
        }

        // Enfin, la phase de mise à jour du sélecteur du DOM
        this.joueurActuel.sprite.style.transform = `translate(${this.joueurActuel.position.x}px, ${this.joueurActuel.position.y}px)`;

    }
    // Renvoie également le temps écoulé en ms depuis la dernière frame pour gérer les mouvements du joueur
    actualiserTempsDepuisDernièreFrame() {
        const maintenant = Date.now();
        const temps_écoulé_depuis_dernière_frame = maintenant - this.dateDernièreFrame;
        this.dateDernièreFrame = maintenant;
        return temps_écoulé_depuis_dernière_frame;
    }
    // Fonction qui met à jour le chronomètre affiché à l'écran
    afficherChrono() {
        const temps_depuis_lancement_chrono = Date.now() - this.dateLancementChrono;
        this.selecteur_chrono.textContent = 'Temps : ' + chronoFormatPrésentable(temps_depuis_lancement_chrono);
        this.joueurActuel.valeur_chrono = temps_depuis_lancement_chrono;
    }
    afficherScore(temps_ms_écoulé_depuis_dernière_frame) {
        const augmentation_score_par_sec = 50;
        
        let coef_difficulté = null;
        switch (this.difficulté) {
            case 'Facile':
                coef_difficulté = 0.5;
                break;
            case 'Moyen':
                coef_difficulté = 1;
                break;
            case 'Difficile':
                coef_difficulté = 2;
                break;
            default:
                coef_difficulté = 1;
        }

        this.joueurActuel.valeur_score += (temps_ms_écoulé_depuis_dernière_frame / 1000) * augmentation_score_par_sec * coef_difficulté;
        this.selecteur_score.textContent = `Score : ${Math.floor(this.joueurActuel.valeur_score)}`;
    }
    commencer() {
        this.etat = "En cours";
        // On réinitialise les coeurs qui représentent les vies restantes
        const coeurs = document.querySelectorAll('#div-vies img');
        coeurs.forEach(element => {
            element.classList.add('affiché');
            element.classList.remove('caché');
        });
        this.dateLancementChrono = Date.now();
        // On définit la largeur et la hauteur de la zone de jeu pour que le joueur ne puisse pas sortir de la zone de jeu
        const zoneJeu = document.querySelector("#zone-jeu");
        jeu.largeurZoneJeu = zoneJeu.clientWidth;
        jeu.hauteurZoneJeu = zoneJeu.clientHeight;
        // On centre le joueur dans la zone de jeu
        this.joueurActuel.position.x = (this.largeurZoneJeu - this.joueurActuel.largeur_sprite) / 2;
        this.joueurActuel.position.y = (this.hauteurZoneJeu - this.joueurActuel.hauteur_sprite) / 2;
        // On répercute ça dans le DOM pour que les changements soient effectifs
        this.joueurActuel.sprite.style.transform = `translate(${this.joueurActuel.position.x}px, ${this.joueurActuel.position.y}px)`;

        this.dateDernièreFrame = Date.now(); // On initialise la date de la dernière frame pour le calcul du temps écoulé
        this.joueurActuel.sprite.style.display = "block"; // On affiche le sprite du joueur
    }
    renvoyerEtatCommencé() {
        return this.etat === "En cours";
    }
    terminer() {
        this.etat = "En attente de lancement";

        this.viderListeEnnemis(); // On vide la liste des ennemis pour que leurs sprites soient supprimés du DOM

        const tentativeEffectuée = new Tentative(this.joueurActuel);
        tentativeEffectuée.ajouter();

        // On réinitialise le jeu avec le même joueur
        jeu = new Jeu(jeu.joueurActuel.pseudo, jeu.difficulté, jeu.joueurActuel.nombreTentatives);

        boutonStart.style.display = "block"; // On réaffiche le bouton de démarrage
        gameOver.style.display = "block"; // On affiche le texte Game Over
        txtDifficulte.style.display = "block"; // On réaffiche l'affichage de la difficulté sur la zone de jeu
        // On remet l'Eventlistener du bouton start
        boutonStart.addEventListener(clickType, startGame);
        // On réactive tous les boutons
        // pour pouvoir éventuellement changer de joueur ou de difficulté entre 2 parties
        const boutons = document.querySelectorAll("button");
        for (const bouton of boutons) {
            bouton.removeAttribute('disabled');
            bouton.classList.remove('rien-si-hover');
        }

    }
    modifier_difficulté(difficulté) {
        this.difficulté = difficulté;
    }
    recupererDifficulté() {
        return this.difficulté;
    }
    modifierJoueurActuel(pseudoJoueur) {
        delete this.joueurActuel; // On supprime l'ancien joueur
        this.joueurActuel = new Joueur(pseudoJoueur); // On crée un nouveau joueur avec le pseudo donné
        // On replace le joeur au centre de la zone de jeu
        this.joueurActuel.position.x = (this.largeurZoneJeu - this.joueurActuel.largeur_sprite) / 2;
        this.joueurActuel.position.y = (this.hauteurZoneJeu - this.joueurActuel.hauteur_sprite) / 2;
    }
    recupererPseudoJoueurActuel() {
        return this.joueurActuel.pseudo;
    }
}

class Ennemi {
    constructor(image, vitx, vity, patterne = null) { // vitx et vity sont les vitesses de l'ennemi, elle indique une direction en ligne droite
        this.dateApparition = null;
        this.positionInitiale = null;
        this.rayonInitial = null;
        this.tetaInitial = null;
        this.position = new Position(0, 0);
        this.image = image;
        this.hauteur = 50;
        this.largeur = 50;
        this.sprite = null; //On crée l'ennemis après avec une méthode qui va créer le sprite et l'ajouter au DOM
        this.vitx = vitx;
        this.vity = vity;
        this.accx = 0; // Accélération en x
        this.accy = 0; // Accélération en y, initialisé a 0 actuellement, pourra être modifier
        this.patterne = patterne; // L'actualisation de l'ennemi varie selon son paterne
        this.enVie=false; //comence à false, sera mis à true quand l'ennemi apparait, puis re a false quand il disparait
    }
    apparaitre(x,y) {
        this.dateApparition = Date.now();
        this.position.x = x;
        this.position.y = y;

        // Pour les patternes en spirale
        this.positionInitiale = new Position(x,y);
        const centre = new Position(jeu.largeurZoneJeu / 2, jeu.hauteurZoneJeu / 2);
        const centreEnnemiInitial = new Position(x + this.largeur / 2, y + this.hauteur / 2);
        this.rayonInitial = Math.sqrt((centre.x - centreEnnemiInitial.x)**2 + (centre.y - centreEnnemiInitial.y)**2);
        this.tetaInitial = Math.atan2(centreEnnemiInitial.y - centre.y, centreEnnemiInitial.x - centre.x);
        console.log("teta initial : " + this.tetaInitial*360/(2*Math.PI));
        console.log("Rayon initial : " + this.rayonInitial);
        console.log(
            "position relative initiale : "
            + `(${(this.rayonInitial*Math.cos(this.tetaInitial)+jeu.largeurZoneJeu/2)/jeu.largeurZoneJeu/2},${(this.rayonInitial*Math.sin(this.tetaInitial)+jeu.hauteurZoneJeu/2)/jeu.hauteurZoneJeu/2}`
        );
        console.log("Fin");
        if (this.rayonInitial*Math.cos(this.tetaInitial)+jeu.largeurZoneJeu/2 > jeu.largeurZoneJeu
            || this.rayonInitial*Math.sin(this.tetaInitial)+jeu.hauteurZoneJeu/2 > jeu.hauteurZoneJeu
        ) {
            console.log('------------------------------------');
        }

        this.enVie=true; 
        this.sprite = document.createElement("img");
        this.sprite.width = this.largeur;
        this.sprite.height = this.hauteur;
        this.sprite.style.position = "absolute";
        this.sprite.src = "Images/" + this.image;
        this.sprite.style.opacity = this.opacitéProgressive(0);
        this.sprite.style.transform = `translate(${this.position.x}px, ${this.position.y}px)`;
        const zoneJeu = document.querySelector("#zone-jeu");
        zoneJeu.appendChild(this.sprite);
    }
    disparaitre() {
        this.sprite.remove();
        this.enVie=false;
    }
    // Fonction qui renvoit la valeur d'opacité de l'ennemi en fonction du temps depuis lequel
    // il est apparu. 0.3 au début, et 1 à la fin
    opacitéProgressive(temps_écoulé_ms) {
        const temps_écoulé_sec = temps_écoulé_ms / 1000;
        let nouvelleOpacité = null;

        switch (jeu.difficulté) {
            case 'Facile':
                nouvelleOpacité = temps_écoulé_sec + 0.3;
                break;
            case 'Moyen':
                nouvelleOpacité = 1.7*temps_écoulé_sec + 0.3;
                break;
            default:
                nouvelleOpacité = 1.3*temps_écoulé_sec + 0.3;
                break;
        }
        if (nouvelleOpacité > 1) {
            return 1.0;
        }
        else {
            return nouvelleOpacité;
        }
    }
    actualiser(temps_ms_écoulé_depuis_dernière_frame) { //Recracher depuis les déplacement du joueur
        let x;
        let y;

        // On met à jour l'opacité du sprite de l'ennemi en fonction du temps depuis son apparition
        this.sprite.style.opacity = this.opacitéProgressive(Date.now() - this.dateApparition);
        // L'ennemi aura un comportement différent selon son patterne
        switch (this.patterne) {
            case 'spirale':
                const temps_sec = (Date.now() - this.dateApparition) / 1000;
                
                // conversion en coordonnées polaires
                // À terminer
                const r = this.rayonInitial * (Math.abs(7 - temps_sec) / 7);
                const teta = (temps_sec * Math.PI/8) % 2*Math.PI;
                this.position.x = r*Math.cos(teta) + jeu.largeurZoneJeu / 2 - this.largeur / 2;
                this.position.y = r*Math.sin(teta) + jeu.hauteurZoneJeu / 2 - this.hauteur / 2;


                break;
            
            default:
                x = this.vitx * (temps_ms_écoulé_depuis_dernière_frame / 1000);
                y = this.vity * (temps_ms_écoulé_depuis_dernière_frame / 1000);
                // On met à jour la position de l'ennemi
                this.position.x += x;
                this.position.y += y;
                //on met a jour la vitesse de l'ennemi en fonction de l'accélération
                this.vitx += this.accx
                this.vity += this.accy

                break;
        }
        
        // Cas où l'ennemi dépasse la zone de jeu
        const horsZone = this.position.x < 0
            || this.position.x > jeu.largeurZoneJeu - this.sprite.width
            || this.position.y < 0
            || this.position.y > jeu.hauteurZoneJeu - this.sprite.height;
        if (horsZone && Number(this.sprite.style.opacity) >= 1) {
            this.disparaitre();
        }
        // Enfin, la phase de mise à jour du sélecteur du DOM
        this.sprite.style.transform = `translate(${this.position.x}px, ${this.position.y}px)`;
    }
    modifierAccélération(accx, accy) {
        this.accx = accx;
        this.accy = accy;
    }
    modifierVitesse(vitx, vity) {
        this.vitx = vitx;
        this.vity = vity;
    }
}

// Boss hérite d'Ennemi
class Boss extends Ennemi {
    constructor(image, vitx, vity, patterne = null) {
        // On initialise le constructeur parent avant
        super(image, vitx, vity, patterne);
        // Le boss est plus gros, ajout par rapport à la classe parente
        this.largeur = 2.25*this.largeur;
        this.hauteur = 2.25*this.hauteur;
    }
}

function max(a,b) {
    if (a > b) {
        return a;
    }
    else {
        return b;
    }
}

// Fonction d'interclassement récursive de tableaux pour trier les tentatives dans la table de classement
// Comme en Algo :)
function Interclassement(tableau1, tableau2) {
    let tab_classé = [];

    while (tableau1.length > 0 || tableau2.length > 0) {

        if (tableau1.length > 0 && tableau2.length > 0) {

            // Le score est la 3ème cellule d'une table
            if (Number(tableau1[0].cells[2].textContent) > Number(tableau2[0].cells[2].textContent)) {
                tab_classé.push(tableau1.shift());
            }
            else {
                tab_classé.push(tableau2.shift());
            }

        }
        else if (tableau1.length > 0) {
            tab_classé.push(tableau1.shift());
        }
        else {
            tab_classé.push(tableau2.shift());
        }
    }

    return tab_classé;
}

// Fonction de tri fusion pour trier les tentatives dans la table de classement
// Comme en Algo :)
function TriFusionPourClassement(lignes) {

    const taille_tableau = lignes.length;

    if (taille_tableau <= 1) {
        return lignes;
    }

    // Partie Diviser

    const milieu = Math.floor(taille_tableau / 2);

    const tableau1 = TriFusionPourClassement(lignes.slice(0, milieu));
    const tableau2 = TriFusionPourClassement(lignes.slice(milieu));

    // Partie Régner

    return Interclassement(tableau1, tableau2);
}

// Fonction pour réordonner le classement dans la table HTML
function reordonnerClassement() {

    const table = document.querySelector("#table-classement tbody");

    const lignes = Array.from(table.querySelectorAll("tr"));

    const lignes_triées = TriFusionPourClassement(lignes);

    for (let i = 0; i < lignes_triées.length; i++) {
        table.appendChild(lignes_triées[i]);
    }
}


class Tentative {
    constructor(joueur) {
        this.pseudo = joueur.pseudo;
        this.temps = chronoFormatPrésentable(joueur.valeur_chrono);
        this.score = Math.floor(joueur.valeur_score);
        this.numeroTentative = joueur.recupererProchaineTentative();
    }
    ajouter() {
        // Ajout d'une nouvelle ligne de tentative dans la table de classement
        const tableTentatives = document.querySelector("#table-classement tbody");
        const nouvelleLigne = document.createElement("tr");
        const colonnePseudo = document.createElement("td");
        const colonneNumTentative = document.createElement("td");
        const colonneScore = document.createElement("td");
        const colonneTemps = document.createElement("td");

        colonnePseudo.textContent = this.pseudo;
        colonneNumTentative.textContent = this.numeroTentative;
        colonneTemps.textContent = this.temps;
        colonneScore.textContent = this.score;

        // Il faut bien respecter l'ordre des colonnes : Pseudo, Numéro tentative, Score, Temps
        nouvelleLigne.appendChild(colonnePseudo);
        nouvelleLigne.appendChild(colonneNumTentative);
        nouvelleLigne.appendChild(colonneScore);
        nouvelleLigne.appendChild(colonneTemps);
        

        tableTentatives.appendChild(nouvelleLigne);

        // On réordonne les tentatives dans le classement après l'ajout d'une nouvelle tentative en fonction du score
        reordonnerClassement();
    }
}

// -------------------------------------------------------------------------------------------------------------------------
// SCRIPT PAGE ACCUEIL JOUEUR ET PRISE DE SON PSEUDO
// -------------------------------------------------------------------------------------------------------------------------

// PARTIE ACCUEIL DU JOUEUR ET PRISE DE SON PSEUDO
// On cache la partie main jusqu'à qu'il ait rentré son pseudo
const main = document.querySelector('main');
main.style.display = 'none';

// On crée un nouveau Jeu GLOBAL
let jeu = new Jeu;

function nommerJoueur(event) {
    // Pour éviter que la page se recharge automatiquement
    event.preventDefault();
    
    // On récupère le formulaire
    const réponseFormulaire = document.querySelector('#accueil-joueur form input');
    const pseudoJoueur = réponseFormulaire.value;

    // On actualise dans l'objet global jeu
    jeu.modifierJoueurActuel(pseudoJoueur);

    // Maintenant on ajoute un texte de bienvenue qui appelle le joueur par son pseudo
    const nouveauTexteBienvenue = document.createElement('p');
    nouveauTexteBienvenue.textContent = `Hey ${jeu.recupererPseudoJoueurActuel()} ! `; // Je fais un récupérerPseudo pour débugger
    nouveauTexteBienvenue.id="acceuil_joueur"
    const articleDescriptionJeu = document.querySelector('#zone-description');
    articleDescriptionJeu.prepend(nouveauTexteBienvenue); // prepend permet d'ajouter cette balise p au début de l'article

    // Maintenant on peut afficher le VRAI JEU
    const divAccueil = document.querySelector('#accueil-joueur');
    divAccueil.remove(); // On supprime la section d'accueil qui ne sert plus à rien
    main.style.display = 'grid'; // On rétablit le style de main

    // Et on change la couleur aussi tant qu'à faire
    document.body.style.background = "radial-gradient(circle, #4400ff, #bebeba)";
}
const coordonneecanvas = document.querySelector("#canvas-jeu");

const formAccueilJoueur = document.querySelector('#accueil-joueur form');
formAccueilJoueur.addEventListener("submit", nommerJoueur);

// -------------------------------------------------------------------------------------------------------------------------
// SCRIPT PAGE PRINCIPALE DU JEU
// -------------------------------------------------------------------------------------------------------------------------

// Gestion des boutons
const boutonStart = document.querySelector("#bouton-start");
const gameOver = document.querySelector("#game_over");
const txtDifficulte = document.querySelector("#txt_difficulte");
const clickType = "click";
const appuiToucheType = "keydown";
const relâchementToucheType = "keyup";
const touchesAppuyées = new Set(); // On utilise un Set pour stocker les touches appuyées, ce qui permet d'éviter les doublons
const formDifficulté = document.querySelector("#form-difficulte");
const formPseudo = document.querySelector("#form-changer-joueur");

// Fonction appelée quand on clique sur le bouton de démarrage
function startGame() {
    // Au cas où, pour débugger, on affiche un message dans la console
    console.log("Le jeu a commencé !");
    boutonStart.removeEventListener(clickType, startGame); // On retire l'EventListener pour éviter de démarrer le jeu plusieurs fois
    boutonStart.style.display = "none"; // On cache le bouton de démarrage
    boutonStart.classList.add("re_start"); // On prépare affichage du bouton pour écran de Game Over
    boutonStart.classList.remove("premier_start"); // On retire le style du bouton initial
    gameOver.style.display = "none"; // On cache le texte Game Over (si il était affiché)
    txtDifficulte.style.display = "none"; // On cache l'affichage de la difficulté sur la zone de jeu
    
    // On désactive tout les boutons, on ne va pas changer de joueur ou de difficulté en pleine partie
    const boutons = document.querySelectorAll("button");
    for (const bouton of boutons) {
        bouton.setAttribute('disabled', 'true');
        bouton.classList.add('rien-si-hover');
    }
    jeu.commencer(); // On indique que le jeu a commencé pour que la zone de jeu s'actualise
}

// Fonction appelée quand on change le niveau de difficulté
function changerDifficulté(event) {
    // Pour éviter que la page se recharge automatiquement
    event.preventDefault();
    
    // On récupère le champ du form de difficulté qui a été sélectionné
    const réponseFormulaire = document.querySelector('#form-difficulte input[name="difficulte"]:checked');
    const difficulté = réponseFormulaire.value;

    // On met à jour le style et le texte de difficulté avec la réponse du formulaire
    switch (difficulté) {
        case "Facile":
            txtDifficulte.classList.add("couleur_Facile");
            txtDifficulte.classList.remove(`couleur_${txtDifficulte.textContent}`);
            txtDifficulte.textContent = difficulté;
            break;
        case "Moyen":
            txtDifficulte.classList.add("couleur_Moyen");
            txtDifficulte.classList.remove(`couleur_${txtDifficulte.textContent}`);
            txtDifficulte.textContent = difficulté;
            break;
        case "Difficile":
            txtDifficulte.classList.add("couleur_Difficile");
            txtDifficulte.classList.remove(`couleur_${txtDifficulte.textContent}`);
            txtDifficulte.textContent = difficulté;
            break;
        default:
            break;
    }
    // On affiche la bonne difficulté sur la zone de jeu
    txtDifficulte.textContent = difficulté;

    // Et on modifie la difficulté du jeu
    jeu.modifier_difficulté(difficulté);

}

function changerJoueur(event) {
    // Pour éviter que la page se recharge automatiquement
    event.preventDefault();
    
    // On récupère le champ du form qui a été sélectionné
    const réponseFormulaire = document.querySelector('#form-changer-joueur input[id="pseudo"]');
    const pseudo = réponseFormulaire.value;

    //on met a jour le nom
    jeu.modifierJoueurActuel(pseudo);

    // On affiche le bon nom
    const txtnom=document.querySelector('#acceuil_joueur');
    let nouvnom=`Hey ${jeu.recupererPseudoJoueurActuel()} ! `;
    txtnom.textContent=nouvnom;
}

// Fonction appelée quand on appuie sur une touche du clavier
function gestionToucheClavier(event) { 
    const touchesPourLeJeu = [
        "ArrowUp", 
        "ArrowDown", 
        "ArrowLeft", 
        "ArrowRight",
        "Space",
        "ShiftRight"
    ]
    // On supprime le comportement par défaut des touches réservées au jeu pour éviter des actions involontaires sur la page
    if (touchesPourLeJeu.includes(event.code) && jeu.renvoyerEtatCommencé() === true) {
        event.preventDefault();
    }
    if (event.type === appuiToucheType) {
        touchesAppuyées.add(event.code); // On ajoute la touche appuyée au Set
    } else if (event.type === relâchementToucheType) {
        touchesAppuyées.delete(event.code); // On supprime la touche relâchée du Set
    }
}

// Eventlistener du form de difficulté
formDifficulté.addEventListener("input", changerDifficulté);
//Eventlistener du form de pseudo
formPseudo.addEventListener("submit",changerJoueur);
// Eventlistener du bouton start
boutonStart.addEventListener(clickType, startGame);
// Eventlistener pour les touches du clavier
document.addEventListener(appuiToucheType, gestionToucheClavier);
document.addEventListener(relâchementToucheType, gestionToucheClavier);

// -------------------------------------------------------------------------------------------------------------------------
// SCRIPT DU CANEVAS
// -------------------------------------------------------------------------------------------------------------------------

// Fonction appellée dans la game loop à chaque frame pour s'occuper des inputs, n'est pas affiliée à un EventListener
function gérerEntréesClavier(temps_ms_écoulé_depuis_dernière_frame) { 
    // On itère sur les touches appuyées pour gérer les mouvements du joueur
    touchesAppuyées.forEach(touche => {
        const vitesseJoueur = jeu.vitesseJoueur; // On récupère la vitesse du joueur depuis l'objet global jeu
        switch (touche) {
            case "ArrowUp":
                jeu.incrémenterPostionJoueur(0, -vitesseJoueur, temps_ms_écoulé_depuis_dernière_frame); // Déplacement vers le haut
                break;
            case "ArrowDown":
                jeu.incrémenterPostionJoueur(0, vitesseJoueur, temps_ms_écoulé_depuis_dernière_frame); // Déplacement vers le bas
                break;
            case "ArrowLeft":
                jeu.incrémenterPostionJoueur(-vitesseJoueur, 0, temps_ms_écoulé_depuis_dernière_frame); // Déplacement vers la gauche
                break;
            case "ArrowRight":
                jeu.incrémenterPostionJoueur(vitesseJoueur, 0, temps_ms_écoulé_depuis_dernière_frame); // Déplacement vers la droite
                break;
            case "Space":
                jeu.sauter();
                break;
            case "ShiftRight":
                break;
            default:
                break;
        }
    });
}


function actualiserZoneJeu() {

    // On vérifie si le jeu a commencé, sinon on ne fait rien
    if (jeu.renvoyerEtatCommencé() === false) {
        window.requestAnimationFrame(actualiserZoneJeu); // On rappelle la fonction pour la prochaine frame
        return;
    }
    
    // Mesure du temps écoulé en ms depuis la dernière frame pour gérer les mouvements du joueur
    const temps_écoulé = jeu.actualiserTempsDepuisDernièreFrame();
    // On gère les entrées clavier pour déplacer le joueur
    gérerEntréesClavier(temps_écoulé);
    // Puis on gère les ennemis et leurs éventuelles collisions avec le joueur
    jeu.gérerSaut();
    jeu.gérerInvulnérabilité();

    // Utilisation d'un timeout pour réduire la fréquence d'affichage et améliorer les perf
    // Car contrairement aux ennemis, on n'a pas besoin d'actualiser le temps et le score toutes les frames
    setTimeout(() => {
        // Pour être sûr que le Timeout ne soit pas rappelé après un gameover
        if (jeu.renvoyerEtatCommencé() === true) {
            jeu.afficherChrono();
            jeu.afficherScore(temps_écoulé);
        }
        
    }, 250)
    
    jeu.actualiserEnnemis(temps_écoulé);
    jeu.apparitionEnnemis(temps_écoulé);

    window.requestAnimationFrame(actualiserZoneJeu); // On rappelle la fonction pour la prochaine frame
}

actualiserZoneJeu(); // On lance la boucle d'actualisation de la zone de jeu
