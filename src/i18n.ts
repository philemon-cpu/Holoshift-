export type Lang = 'fr' | 'en';

const fr = {
  'nav.guide': 'Pyramide',
  'home.tagline': 'Vos photos et vidéos flottent en 3D au-dessus de votre téléphone.',
  'home.cta': 'Créer un hologramme',
  'home.demo': 'Essayer la démo',
  'home.private': '100 % sur votre téléphone : rien n’est envoyé sur Internet.',
  'home.s1': 'Une photo ou une vidéo, depuis la galerie ou l’appareil photo.',
  'home.s2': 'Le sujet est détouré automatiquement puis disposé en croix sur fond noir.',
  'home.s3': 'Plein écran, posez la pyramide au centre… et l’hologramme apparaît.',
  'home.pyr.title': 'Pas encore de pyramide ?',
  'home.pyr.text': 'Fabriquez-la en 10 minutes avec un boîtier de CD ou une feuille de plastique transparent.',
  'home.pyr.link': 'Voir le guide et le patron →',
  'home.install': 'Installer l’application',
  'step.import': 'Importer',
  'step.adjust': 'Ajuster',
  'step.project': 'Projeter',
  'import.title': 'Choisissez une photo ou une vidéo',
  'import.gallery': 'Galerie',
  'import.galleryHint': 'Photo ou vidéo',
  'import.photo': 'Prendre une photo',
  'import.photoHint': 'Appareil photo',
  'import.video': 'Filmer',
  'import.videoHint': '30 secondes max',
  'import.demoTitle': 'Ou essayez un exemple',
  'import.tip': 'Astuce : un sujet bien éclairé, sur un fond simple, donne le meilleur hologramme.',
  'demo.photo': 'Photo : cristal',
  'demo.video': 'Vidéo : atome lumineux',
  'trim.title': 'Vidéo trop longue : choisissez un passage (30 s max)',
  'trim.start': 'Début',
  'trim.end': 'Fin',
  'trim.ok': 'Utiliser ce passage',
  'common.cancel': 'Annuler',
  'common.done': 'Terminé',
  'common.back': '← Retour',
  'adjust.previewNote': 'Aperçu de l’écran du téléphone',
  'adjust.next': 'Projeter →',
  'tab.cut': 'Détourage',
  'tab.look': 'Réglages',
  'tab.anim': 'Animation',
  'cut.ai': 'Automatique',
  'cut.aiHint': 'IA, tout sujet',
  'cut.key': 'Fond uni',
  'cut.keyHint': 'noir, vert…',
  'cut.none': 'Sans détourage',
  'cut.noneHint': 'image entière',
  'cut.videoQuality': 'Qualité du détourage vidéo',
  'cut.person': 'Rapide',
  'cut.personHint': 'personnes',
  'cut.hq': 'Haute qualité',
  'cut.hqHint': 'tout sujet, lent',
  'cut.bgColor': 'Couleur du fond',
  'cut.tolerance': 'Tolérance',
  'cut.softness': 'Douceur des bords',
  'cut.retouch': 'Retoucher (gomme / restaurer)',
  'cut.hintAiPhoto': 'L’IA sépare le sujet de l’arrière-plan, directement sur votre téléphone.',
  'cut.hintAiVideo': 'Chaque image de la vidéo est détourée à l’avance (barre de progression).',
  'cut.hintKey': 'Idéal pour une vidéo filmée devant un fond noir ou uni : instantané.',
  'cut.hintNone': 'L’image est utilisée telle quelle. Les zones noires restent invisibles dans la pyramide.',
  'look.size': 'Taille du sujet',
  'look.gap': 'Distance au centre',
  'look.brightness': 'Luminosité',
  'look.contrast': 'Contraste',
  'look.glow': 'Lueur',
  'look.clip': 'Découpe en croix (évite les reflets parasites)',
  'look.mirror': 'Correction miroir (texte lisible dans la pyramide)',
  'look.invert': 'Inverser haut / bas',
  'look.reset': 'Réinitialiser',
  'anim.title': 'Animation de la photo',
  'anim.none': 'Aucune',
  'anim.float': 'Flottement',
  'anim.swing': 'Balancement',
  'anim.spin': 'Rotation',
  'project.launch': 'Lancer l’hologramme',
  'project.c1': '☀️ Mettez la luminosité de l’écran au maximum',
  'project.c2': '🌑 Baissez la lumière de la pièce',
  'project.c3': '🔺 Posez la pyramide, petit côté en bas, au centre de la croix',
  'project.c4': '👀 Regardez la pyramide de côté, à hauteur des yeux',
  'project.guide': 'Guide pyramide',
  'ios.title': 'Sur iPhone : passez en plein écran',
  'ios.text': 'Safari ne permet pas le vrai plein écran. Ajoutez HoloShift à l’écran d’accueil, puis ouvrez-le depuis l’icône :',
  'ios.s1': 'Touchez le bouton Partager de Safari',
  'ios.s2': 'Choisissez « Sur l’écran d’accueil »',
  'ios.s3': 'Ouvrez HoloShift depuis la nouvelle icône',
  'export.title': 'Enregistrer et partager',
  'export.png': 'Image PNG',
  'export.video': 'Vidéo',
  'export.shareSite': 'Partager HoloShift',
  'export.recording': 'Enregistrement de la vidéo… {p} %',
  'export.saved': 'Fichier prêt !',
  'export.noVideo': 'Votre navigateur ne sait pas enregistrer de vidéo.',
  'export.format': 'Format : {f}',
  'export.shareText': 'Mon hologramme créé avec HoloShift',
  'display.hint': 'Touchez l’écran pour masquer / afficher les commandes',
  'display.bright': '☀️ Mettez la luminosité au maximum pour un hologramme éclatant',
  'display.iosNoFs': 'Pour le plein écran sur iPhone, ajoutez HoloShift à l’écran d’accueil.',
  'rt.title': 'Retouche',
  'rt.erase': 'Gomme',
  'rt.restore': 'Restaurer',
  'rt.brush': 'Taille du pinceau',
  'rt.undo': '↶ Annuler le dernier trait',
  'rt.show': 'Voir les zones retirées',
  'busy.loadingAi': 'Chargement de l’IA… {p} %',
  'busy.loadingAiOnce': 'Téléchargé une seule fois, puis disponible hors ligne.',
  'busy.cutting': 'Détourage du sujet…',
  'busy.video': 'Détourage de la vidéo… {p} %',
  'busy.videoEta': 'Environ {s} s restantes',
  'busy.loadingMedia': 'Chargement…',
  'err.ai': 'Le détourage automatique a échoué sur cet appareil. Essayez « Fond uni » ou « Sans détourage ».',
  'err.file': 'Ce fichier n’a pas pu être ouvert. Essayez une autre photo ou vidéo.',
  'err.webgl': 'Votre navigateur ne gère pas l’affichage 3D (WebGL).',
  'guide.title': 'Fabriquer la pyramide',
  'guide.lead': 'Une petite pyramide transparente posée sur l’écran reflète les 4 images : le sujet semble flotter en 3D à l’intérieur. C’est l’illusion du « fantôme de Pepper ».',
  'guide.need': 'Matériel',
  'guide.m1': 'Un boîtier de CD transparent, ou une feuille de plastique rigide transparent (rhodoïd, couvercle de boîte, intercalaire transparent)',
  'guide.m2': 'Une feuille de papier, une imprimante (ou une règle et un crayon)',
  'guide.m3': 'Un cutter et une règle métallique (demandez l’aide d’un adulte)',
  'guide.m4': 'Du ruban adhésif transparent',
  'guide.size': '1. Votre patron sur mesure',
  'guide.diag': 'Diagonale de l’écran (pouces)',
  'guide.diagHint': 'Vous la trouvez dans les caractéristiques de votre téléphone (ex. 6,1″).',
  'guide.small': 'petit côté',
  'guide.large': 'grand côté',
  'guide.slant': 'hauteur de face',
  'guide.download': 'Télécharger le patron (SVG)',
  'guide.print': 'Imprimer',
  'guide.printHint': 'Imprimez à 100 % (« taille réelle ») et vérifiez la règle de 5 cm.',
  'guide.steps': '2. Découper et assembler',
  'guide.g1': 'Posez le patron sous le plastique et tracez les 4 trapèzes au feutre (ou scotchez le patron dessus).',
  'guide.g2': 'Rayez plusieurs fois le long de la règle avec le cutter, puis pliez : le plastique se casse net. Retirez les bords coupants.',
  'guide.g3': 'Assemblez les 4 faces bord à bord avec l’adhésif : vous obtenez une pyramide sans sommet.',
  'guide.g4': 'Lancez l’hologramme, posez la pyramide petit côté vers le bas, au centre de la croix. Regardez de côté !',
  'guide.tipsTitle': 'Astuces',
  'guide.t1': 'Plus la pièce est sombre, plus l’effet est spectaculaire.',
  'guide.t2': 'Réglez « Distance au centre » pour que le bas du sujet touche le petit côté de la pyramide.',
  'guide.t3': 'Un sujet clair et coloré sur fond noir donne le meilleur résultat.',
  'tpl.title': 'HoloShift — patron de pyramide',
  'tpl.cut': 'découper les traits noirs',
  'tpl.fold': 'pointillés = arêtes à scotcher',
  'tpl.glue': 'languette grise = collage',
  'tpl.check': 'Vérification : ce trait doit mesurer 5 cm',
  'legal.title': 'Mentions légales',
  'privacy.title': 'Confidentialité',
  'footer.legal': 'Mentions légales',
  'footer.privacy': 'Confidentialité',
  'footer.source': 'Code source',
  'legal.body': `<h2>Éditeur</h2><p>HoloShift est un projet personnel, non commercial. Contact : via la page du projet où vous avez obtenu ce lien.</p>
<h2>Hébergement</h2><p>GitHub Pages — GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis — github.com.</p>
<h2>Fonctionnement</h2><p>HoloShift est un site statique : il n’a ni serveur applicatif, ni base de données, ni compte utilisateur. Tous les traitements (détourage, composition, export) sont réalisés dans votre navigateur.</p>
<h2>Logiciels libres</h2><p>HoloShift utilise notamment <b>@imgly/background-removal</b> (licence AGPL-3.0), <b>ONNX Runtime Web</b> (MIT), <b>MediaPipe</b> (Apache-2.0), les polices <b>Orbitron</b> et <b>Space Grotesk</b> (SIL OFL). En conséquence, le code source complet de HoloShift est distribué sous licence AGPL-3.0 et téléchargeable via le lien « Code source » en bas de page.</p>
<h2>Contenus</h2><p>Vous restez seul propriétaire et responsable des photos et vidéos que vous utilisez. Les exemples de démonstration ont été générés par ordinateur pour ce site.</p>`,
  'privacy.body': `<h2>En résumé : rien ne quitte votre téléphone.</h2>
<p>Vos photos et vidéos sont ouvertes et traitées <b>uniquement dans votre navigateur</b>. Elles ne sont jamais envoyées, stockées ni analysées sur un serveur.</p>
<h2>Aucune collecte</h2><p>Pas de compte, pas de cookie, pas de statistiques de visite, pas de publicité, pas de traceur. Nous ne connaissons pas votre identité.</p>
<h2>Ce qui est téléchargé</h2><p>Le site télécharge ses propres fichiers (pages, styles, modèles d’intelligence artificielle) depuis son hébergeur, comme tout site web. Ils sont gardés en cache sur votre appareil pour fonctionner hors ligne. L’hébergeur peut conserver des journaux techniques (adresse IP, date) pour la sécurité, comme pour tout site web.</p>
<h2>Stockage local</h2><p>Seul votre choix de langue est mémorisé sur votre appareil. Vous pouvez l’effacer en vidant les données du site dans votre navigateur.</p>
<h2>Partage</h2><p>Quand vous utilisez « Partager », c’est votre téléphone qui envoie le fichier vers l’application que vous choisissez ; HoloShift n’y a pas accès.</p>`,
};

type Dict = typeof fr;
export type Key = keyof Dict;

const en: Dict = {
  'nav.guide': 'Pyramid',
  'home.tagline': 'Your photos and videos float in 3D above your phone.',
  'home.cta': 'Create a hologram',
  'home.demo': 'Try the demo',
  'home.private': '100% on your phone: nothing is sent to the Internet.',
  'home.s1': 'A photo or a video, from your gallery or your camera.',
  'home.s2': 'The subject is cut out automatically and arranged in a cross on a black background.',
  'home.s3': 'Go full screen, place the pyramid in the middle… and the hologram appears.',
  'home.pyr.title': 'No pyramid yet?',
  'home.pyr.text': 'Build one in 10 minutes from a CD case or a clear plastic sheet.',
  'home.pyr.link': 'See the guide and template →',
  'home.install': 'Install the app',
  'step.import': 'Import',
  'step.adjust': 'Adjust',
  'step.project': 'Project',
  'import.title': 'Choose a photo or a video',
  'import.gallery': 'Gallery',
  'import.galleryHint': 'Photo or video',
  'import.photo': 'Take a photo',
  'import.photoHint': 'Camera',
  'import.video': 'Record',
  'import.videoHint': '30 seconds max',
  'import.demoTitle': 'Or try an example',
  'import.tip': 'Tip: a well-lit subject on a plain background makes the best hologram.',
  'demo.photo': 'Photo: crystal',
  'demo.video': 'Video: glowing atom',
  'trim.title': 'Video too long: pick a section (30 s max)',
  'trim.start': 'Start',
  'trim.end': 'End',
  'trim.ok': 'Use this section',
  'common.cancel': 'Cancel',
  'common.done': 'Done',
  'common.back': '← Back',
  'adjust.previewNote': 'Phone screen preview',
  'adjust.next': 'Project →',
  'tab.cut': 'Cut-out',
  'tab.look': 'Settings',
  'tab.anim': 'Animation',
  'cut.ai': 'Automatic',
  'cut.aiHint': 'AI, any subject',
  'cut.key': 'Plain background',
  'cut.keyHint': 'black, green…',
  'cut.none': 'No cut-out',
  'cut.noneHint': 'whole image',
  'cut.videoQuality': 'Video cut-out quality',
  'cut.person': 'Fast',
  'cut.personHint': 'people',
  'cut.hq': 'High quality',
  'cut.hqHint': 'any subject, slow',
  'cut.bgColor': 'Background color',
  'cut.tolerance': 'Tolerance',
  'cut.softness': 'Edge softness',
  'cut.retouch': 'Touch up (erase / restore)',
  'cut.hintAiPhoto': 'The AI separates the subject from the background, right on your phone.',
  'cut.hintAiVideo': 'Every frame of the video is cut out in advance (progress bar).',
  'cut.hintKey': 'Ideal for videos filmed in front of a black or plain background: instant.',
  'cut.hintNone': 'The image is used as is. Black areas stay invisible in the pyramid.',
  'look.size': 'Subject size',
  'look.gap': 'Distance from center',
  'look.brightness': 'Brightness',
  'look.contrast': 'Contrast',
  'look.glow': 'Glow',
  'look.clip': 'Cross clipping (avoids stray reflections)',
  'look.mirror': 'Mirror correction (readable text in the pyramid)',
  'look.invert': 'Flip up / down',
  'look.reset': 'Reset',
  'anim.title': 'Photo animation',
  'anim.none': 'None',
  'anim.float': 'Float',
  'anim.swing': 'Swing',
  'anim.spin': 'Spin',
  'project.launch': 'Start the hologram',
  'project.c1': '☀️ Turn screen brightness all the way up',
  'project.c2': '🌑 Dim the lights in the room',
  'project.c3': '🔺 Place the pyramid, small side down, in the middle of the cross',
  'project.c4': '👀 Look at the pyramid from the side, at eye level',
  'project.guide': 'Pyramid guide',
  'ios.title': 'On iPhone: go full screen',
  'ios.text': 'Safari does not allow true full screen. Add HoloShift to your Home Screen, then open it from the icon:',
  'ios.s1': 'Tap Safari’s Share button',
  'ios.s2': 'Choose “Add to Home Screen”',
  'ios.s3': 'Open HoloShift from the new icon',
  'export.title': 'Save and share',
  'export.png': 'PNG image',
  'export.video': 'Video',
  'export.shareSite': 'Share HoloShift',
  'export.recording': 'Recording video… {p}%',
  'export.saved': 'File ready!',
  'export.noVideo': 'Your browser cannot record video.',
  'export.format': 'Format: {f}',
  'export.shareText': 'My hologram made with HoloShift',
  'display.hint': 'Tap the screen to hide / show the controls',
  'display.bright': '☀️ Turn brightness all the way up for a bright hologram',
  'display.iosNoFs': 'For full screen on iPhone, add HoloShift to your Home Screen.',
  'rt.title': 'Touch up',
  'rt.erase': 'Erase',
  'rt.restore': 'Restore',
  'rt.brush': 'Brush size',
  'rt.undo': '↶ Undo last stroke',
  'rt.show': 'Show removed areas',
  'busy.loadingAi': 'Loading the AI… {p}%',
  'busy.loadingAiOnce': 'Downloaded once, then available offline.',
  'busy.cutting': 'Cutting out the subject…',
  'busy.video': 'Cutting out the video… {p}%',
  'busy.videoEta': 'About {s} s left',
  'busy.loadingMedia': 'Loading…',
  'err.ai': 'Automatic cut-out failed on this device. Try “Plain background” or “No cut-out”.',
  'err.file': 'This file could not be opened. Try another photo or video.',
  'err.webgl': 'Your browser does not support 3D display (WebGL).',
  'guide.title': 'Build the pyramid',
  'guide.lead': 'A small clear pyramid placed on the screen reflects the 4 images: the subject seems to float in 3D inside. This is the “Pepper’s ghost” illusion.',
  'guide.need': 'You will need',
  'guide.m1': 'A clear CD case, or a sheet of rigid clear plastic (acetate, box lid, clear divider)',
  'guide.m2': 'A sheet of paper and a printer (or a ruler and a pencil)',
  'guide.m3': 'A craft knife and a metal ruler (ask an adult for help)',
  'guide.m4': 'Clear tape',
  'guide.size': '1. Your custom template',
  'guide.diag': 'Screen diagonal (inches)',
  'guide.diagHint': 'You can find it in your phone’s specifications (e.g. 6.1″).',
  'guide.small': 'small side',
  'guide.large': 'large side',
  'guide.slant': 'face height',
  'guide.download': 'Download the template (SVG)',
  'guide.print': 'Print',
  'guide.printHint': 'Print at 100% (“actual size”) and check the 5 cm ruler.',
  'guide.steps': '2. Cut and assemble',
  'guide.g1': 'Put the template under the plastic and trace the 4 trapezoids with a marker (or tape the template on top).',
  'guide.g2': 'Score several times along the ruler with the knife, then bend: the plastic snaps cleanly. Remove sharp edges.',
  'guide.g3': 'Tape the 4 faces edge to edge: you get a pyramid without a tip.',
  'guide.g4': 'Start the hologram, place the pyramid small side down in the middle of the cross. Look from the side!',
  'guide.tipsTitle': 'Tips',
  'guide.t1': 'The darker the room, the more spectacular the effect.',
  'guide.t2': 'Adjust “Distance from center” so the bottom of the subject touches the small side of the pyramid.',
  'guide.t3': 'A bright, colorful subject on black gives the best result.',
  'tpl.title': 'HoloShift — pyramid template',
  'tpl.cut': 'cut the black lines',
  'tpl.fold': 'dashed = edges to tape',
  'tpl.glue': 'grey tab = glue',
  'tpl.check': 'Check: this line must measure 5 cm',
  'legal.title': 'Legal notice',
  'privacy.title': 'Privacy',
  'footer.legal': 'Legal notice',
  'footer.privacy': 'Privacy',
  'footer.source': 'Source code',
  'legal.body': `<h2>Publisher</h2><p>HoloShift is a personal, non-commercial project. Contact: through the project page where you got this link.</p>
<h2>Hosting</h2><p>GitHub Pages — GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA — github.com.</p>
<h2>How it works</h2><p>HoloShift is a static website: no application server, no database, no user account. All processing (cut-out, composition, export) happens in your browser.</p>
<h2>Open source</h2><p>HoloShift uses <b>@imgly/background-removal</b> (AGPL-3.0), <b>ONNX Runtime Web</b> (MIT), <b>MediaPipe</b> (Apache-2.0), and the <b>Orbitron</b> and <b>Space Grotesk</b> fonts (SIL OFL). Accordingly, HoloShift’s complete source code is distributed under the AGPL-3.0 license and can be downloaded via the “Source code” link at the bottom of the page.</p>
<h2>Content</h2><p>You remain the sole owner of and responsible for the photos and videos you use. The demo examples were computer-generated for this site.</p>`,
  'privacy.body': `<h2>In short: nothing leaves your phone.</h2>
<p>Your photos and videos are opened and processed <b>only in your browser</b>. They are never uploaded, stored or analysed on a server.</p>
<h2>No data collection</h2><p>No account, no cookies, no analytics, no ads, no trackers. We do not know who you are.</p>
<h2>What gets downloaded</h2><p>The site downloads its own files (pages, styles, artificial intelligence models) from its host, like any website. They are cached on your device so it works offline. The host may keep technical logs (IP address, date) for security, as for any website.</p>
<h2>Local storage</h2><p>Only your language choice is remembered on your device. You can erase it by clearing the site’s data in your browser.</p>
<h2>Sharing</h2><p>When you use “Share”, your phone sends the file to the app you choose; HoloShift has no access to it.</p>`,
};

const dicts: Record<Lang, Dict> = { fr, en };
let current: Lang = 'fr';
const listeners: Array<() => void> = [];

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem('holoshift.lang');
    if (saved === 'fr' || saved === 'en') return saved;
  } catch { /* stockage indisponible */ }
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const l of langs) {
    const p = (l || '').toLowerCase().slice(0, 2);
    if (p === 'fr') return 'fr';
    if (p === 'en') return 'en';
  }
  return 'en';
}

export function getLang(): Lang { return current; }

export function t(key: Key, vars?: Record<string, string | number>): string {
  let s: string = dicts[current][key] ?? dicts.fr[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

export function setLang(l: Lang, persist = true): void {
  current = l;
  if (persist) {
    try { localStorage.setItem('holoshift.lang', l); } catch { /* ignore */ }
  }
  document.documentElement.lang = l;
  applyI18n(document);
  listeners.forEach((f) => f());
}

export function onLangChange(f: () => void): void { listeners.push(f); }

export function applyI18n(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as Key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml as Key);
  });
}

export function hasKey(k: string): k is Key { return k in fr; }
