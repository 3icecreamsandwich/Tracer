import { publicSetMessages } from './public-sets'
import type { AppLanguage } from './locales'

type Messages = Record<string, string>

const en: Messages = {
  'app.name': 'Tracer',
  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.change': 'Change',
  'common.close': 'Close',
  'common.create': 'Create',
  'common.current': 'Current:',
  'common.delete': 'Delete',
  'common.dismiss': 'Dismiss',
  'common.edit': 'Edit',
  'common.export': 'Export',
  'common.import': 'Import',
  'common.loading': 'Loading…',
  'common.none': 'None',
  'common.off': 'Off',
  'common.on': 'On',
  'common.remove': 'Remove',
  'common.restart': 'Restart',
  'common.save': 'Save',
  'common.set': 'Set',
  'common.update': 'Update',
  'common.user': 'User',
  'nav.home': 'Home',
  'nav.search': 'Search',
  'nav.searchPlaceholder': 'Search sets and study guides…',
  'nav.searchResults': 'Search results',
  'nav.noResults': 'No results.',
  'nav.settings': 'Settings',
  'settings.title': 'Settings',
  'settings.actionRequired': 'Action required',
  'settings.profile': 'Profile',
  'settings.theme': 'Theme',
  'settings.darkMode': 'Dark mode',
  'settings.darkModeDescription': 'Turns screen dark.',
  'settings.language': 'Language',
  'settings.languageDescription': 'Changes Tracer system text. Your study content is not translated.',
  'settings.chooseLanguage': 'Choose language',
  'settings.defaultModel': 'Default AI Model',
  'settings.defaultModelDescription': 'Required for Synthesize, Generate, and Chat.',
  'settings.learnHybrid': 'Practice · Hybrid (AI-augmented)',
  'settings.learnHybridDescription': 'Adds AI-generated questions in addition to the deterministic baseline.',
  'settings.smartReview': 'Spaced repetition',
  'settings.smartReviewDescription': 'Use spaced review scheduling by default for every flashcard set. Individual sets can override this setting.',
  'settings.chooseModelFirst': 'Add an AI model to enable this.',
  'settings.providers': 'Providers',
  'settings.providersDescription': 'Provider keys and tokens are stored in the vault.',
  'settings.apiKey': 'API key',
  'settings.startupLock': 'Require password on startup',
  'settings.startupLockDescription': 'When disabled, Tracer will auto-unlock using your OS keychain.',
  'settings.dangerZone': 'Danger zone',
  'settings.preferences': 'Preferences', 'settings.resetDescription': 'Clears local data in this browser and signs you out. Your cloud data stays intact.',
  'settings.resetTracer': 'Delete local data',
  'home.sets': 'Sets',
  'home.subtitle': 'Your flashcard sets and study guides',
  'home.create': 'Create',
  'set.reviewAllTerms': 'All terms',
  'set.reviewEmptyDue': "You don't have any unknown concepts. Good job!",
  'set.reviewEmptyLearning': "You don't have any weak concepts. Aim for mastery!",
  'set.reviewEmptyStrong': "You didn't master any concepts. Keep practicing!",
  'set.reviewReady': 'Review now',
  'set.reviewReadyNow': 'Ready now',
  'set.nothingReady': 'Nothing ready',
  'set.nextReview': 'Next',
  'home.chooseMode': 'Choose a mode',
  'home.noItems': 'No sets or study guides yet; use Create to get started',
  'home.basic': 'Basic',
  'home.basicHint': 'Start from scratch',
  'home.synthesize': 'Synthesize',
  'home.synthesizeHint': 'Combine sets',
  'home.generate': 'Generate',
  'home.generateHint': 'Create from a prompt',
  'home.studyGuide': 'Study guide',
  'home.setKind': 'Set',
  'create.title': 'Title',
  'create.description': 'Description',
  'create.cards': 'Cards',
  'create.card': 'Card {number}',
  'create.addCard': 'Add card',
  'create.term': 'Term',
  'create.definition': 'Definition',
  'create.addImage': 'Add Image',
  'create.basicTitle': 'Create · Basic',
  'create.basicDescription': 'Add cards manually. Use Tab to move between text boxes; Ctrl/⌘ + Enter adds a new card.',
  'create.synthesizeTitle': 'Create · Synthesize',
  'create.synthesizeDescription': 'Combine existing sets into a new set.',
  'create.generateTitle': 'Create · Generate',
  'create.generateDescription': 'Generate a study guide and flashcards from your sources.',
  'set.studyModes': 'Study modes',
  'set.flashcards': 'Flashcards',
  'set.flashcardsHint': 'Quick review',
  'set.learn': 'Practice',
  'set.learnHint': 'Quiz yourself',
  'set.match': 'Match',
  'set.matchHint': 'Find pairs under pressure',
  'set.chat': 'Chat',
  'set.chatHint': 'Chat with Tracer Assistant',
  'set.studyGuide': 'Study guide',
  'set.studyGuideHint': 'Markdown',
  'set.terms': 'Terms',
  'set.learning': 'Learning',
  'set.gettingBetter': 'Improving',
  'set.mastered': 'Mastered',
  'set.resumeIncorrect': 'Resume missed cards',
  'set.shuffle': 'Shuffle',
  'set.fullscreen': 'Fullscreen',
  'set.starredOnly': 'Starred only',
  'set.previous': 'Prev',
  'set.next': 'Next',
  'set.missed': 'Missed it',
  'set.gotIt': 'Got it',
  'set.ready': 'Ready, set, match',
  'set.start': 'Start',
  'set.memory': 'Memory',
  'set.backToSet': 'Back to set',
  'studyGuide.title': 'Study guide',
  'studyGuide.linkedTo': 'Linked to set {title}',
  'studyGuide.goToSet': 'Go to set',
  'auth.unlockTitle': 'Unlock Tracer',
  'auth.password': 'Password',
  'auth.unlock': 'Unlock',
  'auth.firstRunTitle': 'Setup Tracer',
  'auth.name': 'Name',
  'auth.email': 'Email',
  'auth.emailOrHandle': 'Email or handle',
  'auth.confirmPassword': 'Confirm password',
}

const es: Messages = {
  'common.back': 'Atrás', 'common.cancel': 'Cancelar', 'common.change': 'Cambiar', 'common.close': 'Cerrar', 'common.create': 'Crear', 'common.current': 'Actual:', 'common.delete': 'Eliminar', 'common.dismiss': 'Descartar', 'common.edit': 'Editar', 'common.export': 'Exportar', 'common.import': 'Importar', 'common.loading': 'Cargando…', 'common.none': 'Ninguno', 'common.off': 'Desactivado', 'common.on': 'Activado', 'common.remove': 'Quitar', 'common.restart': 'Reiniciar', 'common.save': 'Guardar', 'common.set': 'Establecer', 'common.update': 'Actualizar', 'common.user': 'Usuario',
  'nav.home': 'Inicio', 'nav.search': 'Buscar', 'nav.searchPlaceholder': 'Buscar conjuntos y guías de estudio…', 'nav.searchResults': 'Resultados de búsqueda', 'nav.noResults': 'Sin resultados.', 'nav.settings': 'Configuración',
  'settings.title': 'Configuración', 'settings.actionRequired': 'Acción necesaria', 'settings.profile': 'Perfil', 'settings.theme': 'Tema', 'settings.darkMode': 'Modo oscuro', 'settings.darkModeDescription': 'Afecta a toda la aplicación y se conserva al reiniciar.', 'settings.language': 'Idioma', 'settings.languageDescription': 'Cambia el texto del sistema de Tracer. Tu contenido de estudio no se traduce.', 'settings.chooseLanguage': 'Elegir idioma', 'settings.defaultModel': 'Modelo de IA predeterminado', 'settings.defaultModelDescription': 'Necesario para Sintetizar, Generar y Chat.', 'settings.learnHybrid': 'Aprender · Híbrido (con IA)', 'settings.learnHybridDescription': 'Añade preguntas generadas por IA a la base determinista.', 'settings.chooseModelFirst': 'Elige un modelo de IA predeterminado para activarlo.', 'settings.providers': 'Proveedores', 'settings.providersDescription': 'Las claves y tokens se guardan en la bóveda.', 'settings.apiKey': 'Clave API', 'settings.startupLock': 'Solicitar contraseña al iniciar', 'settings.startupLockDescription': 'Si se desactiva, Tracer se desbloqueará con el llavero del sistema.', 'settings.dangerZone': 'Zona de peligro', 'settings.preferences': 'Preferencias', 'settings.resetDescription': 'Borra los datos locales de este navegador y cierra tu sesión. Tus datos en la nube se conservan.', 'settings.resetTracer': 'Eliminar datos locales',
  'home.sets': 'Conjuntos', 'home.subtitle': 'Tus conjuntos de tarjetas y guías de estudio.', 'home.create': 'Crear', 'home.chooseMode': 'Elige un modo', 'home.noItems': 'Aún no hay conjuntos ni guías; usa Crear para empezar', 'home.basic': 'Básico', 'home.basicHint': 'Empezar desde cero', 'home.synthesize': 'Sintetizar', 'home.synthesizeHint': 'Combinar conjuntos', 'home.generate': 'Generar', 'home.generateHint': 'Crear desde una indicación', 'home.studyGuide': 'Guía de estudio', 'home.setKind': 'Conjunto',
  'create.title': 'Título', 'create.description': 'Descripción', 'create.cards': 'Tarjetas', 'create.card': 'Tarjeta {number}', 'create.addCard': 'Añadir tarjeta', 'create.term': 'Término', 'create.definition': 'Definición', 'create.addImage': 'Añadir imagen', 'create.basicTitle': 'Crear · Básico', 'create.basicDescription': 'Añade tarjetas manualmente. Usa Tab para moverte y Ctrl/⌘ + Enter para añadir una tarjeta.', 'create.synthesizeTitle': 'Crear · Sintetizar', 'create.synthesizeDescription': 'Combina conjuntos existentes en uno nuevo.', 'create.generateTitle': 'Crear · Generar', 'create.generateDescription': 'Genera una guía de estudio y tarjetas desde tus fuentes.',
  'set.studyModes': 'Modos de estudio', 'set.flashcards': 'Tarjetas', 'set.flashcardsHint': 'Repaso rápido', 'set.learn': 'Aprender', 'set.learnHint': 'Ponte a prueba', 'set.match': 'Emparejar', 'set.matchHint': 'Encuentra parejas contrarreloj', 'set.chat': 'Chat', 'set.chatHint': 'Basado en este conjunto', 'set.studyGuide': 'Guía de estudio', 'set.studyGuideHint': 'Markdown', 'set.terms': 'Términos', 'set.shuffle': 'Mezclar', 'set.fullscreen': 'Pantalla completa', 'set.starredOnly': 'Solo favoritos', 'set.previous': 'Anterior', 'set.next': 'Siguiente', 'set.missed': 'No lo sabía', 'set.gotIt': 'Lo sabía', 'set.ready': 'Listo', 'set.start': 'Iniciar', 'set.memory': 'Memoria', 'set.backToSet': 'Volver al conjunto',
  'studyGuide.title': 'Guía de estudio', 'studyGuide.linkedTo': 'Vinculada al conjunto {title}.', 'studyGuide.goToSet': 'Ir al conjunto', 'auth.unlockTitle': 'Desbloquear Tracer', 'auth.password': 'Contraseña', 'auth.unlock': 'Desbloquear', 'auth.firstRunTitle': 'Configurar Tracer', 'auth.name': 'Nombre', 'auth.email': 'Correo', 'auth.confirmPassword': 'Confirmar contraseña',
}

const fr: Messages = {
  'common.back': 'Retour', 'common.cancel': 'Annuler', 'common.change': 'Modifier', 'common.close': 'Fermer', 'common.create': 'Créer', 'common.current': 'Actuel :', 'common.delete': 'Supprimer', 'common.dismiss': 'Ignorer', 'common.edit': 'Modifier', 'common.export': 'Exporter', 'common.import': 'Importer', 'common.loading': 'Chargement…', 'common.none': 'Aucun', 'common.off': 'Désactivé', 'common.on': 'Activé', 'common.remove': 'Retirer', 'common.restart': 'Recommencer', 'common.save': 'Enregistrer', 'common.set': 'Définir', 'common.update': 'Mettre à jour', 'common.user': 'Utilisateur',
  'nav.home': 'Accueil', 'nav.search': 'Rechercher', 'nav.searchPlaceholder': 'Rechercher des ensembles et des guides d’étude…', 'nav.searchResults': 'Résultats de recherche', 'nav.noResults': 'Aucun résultat.', 'nav.settings': 'Paramètres',
  'settings.title': 'Paramètres', 'settings.actionRequired': 'Action requise', 'settings.profile': 'Profil', 'settings.theme': 'Thème', 'settings.darkMode': 'Mode sombre', 'settings.darkModeDescription': 'S’applique à toute l’application et persiste après redémarrage.', 'settings.language': 'Langue', 'settings.languageDescription': 'Modifie le texte système de Tracer. Votre contenu d’étude n’est pas traduit.', 'settings.chooseLanguage': 'Choisir la langue', 'settings.defaultModel': 'Modèle IA par défaut', 'settings.defaultModelDescription': 'Requis pour Synthétiser, Générer et Chat.', 'settings.learnHybrid': 'Apprendre · Hybride (IA)', 'settings.learnHybridDescription': 'Ajoute des questions générées par IA à la base déterministe.', 'settings.chooseModelFirst': 'Choisissez un modèle IA par défaut pour activer ceci.', 'settings.providers': 'Fournisseurs', 'settings.providersDescription': 'Les clés et jetons sont stockés dans le coffre.', 'settings.apiKey': 'Clé API', 'settings.startupLock': 'Exiger un mot de passe au démarrage', 'settings.startupLockDescription': 'Si désactivé, Tracer se déverrouille avec le trousseau du système.', 'settings.dangerZone': 'Zone dangereuse', 'settings.preferences': 'Préférences', 'settings.resetDescription': 'Efface les données locales de ce navigateur et vous déconnecte. Vos données en ligne sont conservées.', 'settings.resetTracer': 'Supprimer les données locales',
  'home.sets': 'Ensembles', 'home.subtitle': 'Vos ensembles de cartes et guides d’étude.', 'home.create': 'Créer', 'home.chooseMode': 'Choisissez un mode', 'home.noItems': 'Aucun ensemble ou guide. Utilisez Créer pour commencer.', 'home.basic': 'Basique', 'home.basicHint': 'Partir de zéro', 'home.synthesize': 'Synthétiser', 'home.synthesizeHint': 'Combiner des ensembles', 'home.generate': 'Générer', 'home.generateHint': 'Créer depuis une consigne', 'home.studyGuide': 'Guide d’étude', 'home.setKind': 'Ensemble',
  'create.title': 'Titre', 'create.description': 'Description', 'create.cards': 'Cartes', 'create.card': 'Carte {number}', 'create.addCard': 'Ajouter une carte', 'create.term': 'Terme', 'create.definition': 'Définition', 'create.addImage': 'Ajouter une image', 'create.basicTitle': 'Créer · Basique', 'create.basicDescription': 'Ajoutez les cartes manuellement. Tab pour naviguer, Ctrl/⌘ + Entrée pour ajouter.', 'create.synthesizeTitle': 'Créer · Synthétiser', 'create.synthesizeDescription': 'Combinez des ensembles existants en un nouvel ensemble.', 'create.generateTitle': 'Créer · Générer', 'create.generateDescription': 'Générez un guide et des cartes à partir de vos sources.',
  'set.studyModes': 'Modes d’étude', 'set.flashcards': 'Cartes', 'set.flashcardsHint': 'Révision rapide', 'set.learn': 'Apprendre', 'set.learnHint': 'Testez-vous', 'set.match': 'Associer', 'set.matchHint': 'Trouvez les paires rapidement', 'set.chat': 'Chat', 'set.chatHint': 'Basé sur cet ensemble', 'set.studyGuide': 'Guide d’étude', 'set.studyGuideHint': 'Markdown', 'set.terms': 'Termes', 'set.shuffle': 'Mélanger', 'set.fullscreen': 'Plein écran', 'set.starredOnly': 'Favoris uniquement', 'set.previous': 'Précédent', 'set.next': 'Suivant', 'set.missed': 'Raté', 'set.gotIt': 'Trouvé', 'set.ready': 'Prêt', 'set.start': 'Démarrer', 'set.memory': 'Mémoire', 'set.backToSet': 'Retour à l’ensemble',
  'studyGuide.title': 'Guide d’étude', 'studyGuide.linkedTo': 'Lié à l’ensemble {title}.', 'studyGuide.goToSet': 'Aller à l’ensemble', 'auth.unlockTitle': 'Déverrouiller Tracer', 'auth.password': 'Mot de passe', 'auth.unlock': 'Déverrouiller', 'auth.firstRunTitle': 'Configurer Tracer', 'auth.name': 'Nom', 'auth.email': 'E-mail', 'auth.confirmPassword': 'Confirmer le mot de passe',
}

const zhCN: Messages = {
  'common.back': '返回', 'common.cancel': '取消', 'common.change': '更改', 'common.close': '关闭', 'common.create': '创建', 'common.current': '当前：', 'common.delete': '删除', 'common.dismiss': '忽略', 'common.edit': '编辑', 'common.export': '导出', 'common.import': '导入', 'common.loading': '正在加载…', 'common.none': '无', 'common.off': '关闭', 'common.on': '开启', 'common.remove': '移除', 'common.restart': '重新开始', 'common.save': '保存', 'common.set': '设置', 'common.update': '更新', 'common.user': '用户',
  'nav.home': '主页', 'nav.search': '搜索', 'nav.searchPlaceholder': '搜索卡片集和学习指南…', 'nav.searchResults': '搜索结果', 'nav.noResults': '没有结果。', 'nav.settings': '设置',
  'settings.title': '设置', 'settings.actionRequired': '需要操作', 'settings.profile': '个人资料', 'settings.theme': '主题', 'settings.darkMode': '深色模式', 'settings.darkModeDescription': '应用于整个应用，并在重启后保留。', 'settings.language': '语言', 'settings.languageDescription': '更改 Tracer 的系统文字，不会翻译学习内容。', 'settings.chooseLanguage': '选择语言', 'settings.defaultModel': '默认 AI 模型', 'settings.defaultModelDescription': '“综合”、“生成”和“聊天”功能需要此项。', 'settings.learnHybrid': '学习 · 混合（AI 增强）', 'settings.learnHybridDescription': '在确定性基础题之外添加 AI 生成的问题。', 'settings.chooseModelFirst': '请先选择默认 AI 模型。', 'settings.providers': '服务提供商', 'settings.providersDescription': '密钥和令牌保存在保险库中。', 'settings.apiKey': 'API 密钥', 'settings.startupLock': '启动时要求密码', 'settings.startupLockDescription': '关闭后，Tracer 将使用系统钥匙串自动解锁。', 'settings.dangerZone': '危险区域', 'settings.preferences': '偏好设置', 'settings.resetDescription': '清除此浏览器中的本地数据并退出登录。云端数据将保留。', 'settings.resetTracer': '删除本地数据',
  'home.sets': '卡片集', 'home.subtitle': '你的卡片集和学习指南。', 'home.create': '创建', 'home.chooseMode': '选择一种模式', 'home.noItems': '还没有卡片集或学习指南。请使用“创建”开始。', 'home.basic': '基础', 'home.basicHint': '从头开始', 'home.synthesize': '综合', 'home.synthesizeHint': '合并卡片集', 'home.generate': '生成', 'home.generateHint': '根据提示创建', 'home.studyGuide': '学习指南', 'home.setKind': '卡片集',
  'create.title': '标题', 'create.description': '描述', 'create.cards': '卡片', 'create.card': '卡片 {number}', 'create.addCard': '添加卡片', 'create.term': '术语', 'create.definition': '定义', 'create.addImage': '添加图片', 'create.basicTitle': '创建 · 基础', 'create.basicDescription': '手动添加卡片。使用 Tab 切换文本框，Ctrl/⌘ + Enter 添加新卡片。', 'create.synthesizeTitle': '创建 · 综合', 'create.synthesizeDescription': '将现有卡片集合并为一个新集合。', 'create.generateTitle': '创建 · 生成', 'create.generateDescription': '根据你的资料生成学习指南和卡片。',
  'set.studyModes': '学习模式', 'set.flashcards': '闪卡', 'set.flashcardsHint': '快速复习', 'set.learn': '学习', 'set.learnHint': '自我测验', 'set.match': '配对', 'set.matchHint': '限时寻找配对', 'set.chat': '聊天', 'set.chatHint': '基于此卡片集', 'set.studyGuide': '学习指南', 'set.studyGuideHint': 'Markdown', 'set.terms': '术语', 'set.shuffle': '随机排序', 'set.fullscreen': '全屏', 'set.starredOnly': '仅收藏', 'set.previous': '上一张', 'set.next': '下一张', 'set.missed': '没记住', 'set.gotIt': '记住了', 'set.ready': '准备就绪', 'set.start': '开始', 'set.memory': '记忆模式', 'set.backToSet': '返回卡片集',
  'studyGuide.title': '学习指南', 'studyGuide.linkedTo': '已关联卡片集 {title}。', 'studyGuide.goToSet': '前往卡片集', 'auth.unlockTitle': '解锁 Tracer', 'auth.password': '密码', 'auth.unlock': '解锁', 'auth.firstRunTitle': '设置 Tracer', 'auth.name': '姓名', 'auth.email': '电子邮件', 'auth.confirmPassword': '确认密码',
}

const hi: Messages = {
  'common.back': 'वापस', 'common.cancel': 'रद्द करें', 'common.change': 'बदलें', 'common.close': 'बंद करें', 'common.create': 'बनाएँ', 'common.current': 'वर्तमान:', 'common.delete': 'हटाएँ', 'common.dismiss': 'हटाएँ', 'common.edit': 'संपादित करें', 'common.export': 'निर्यात', 'common.import': 'आयात', 'common.loading': 'लोड हो रहा है…', 'common.none': 'कोई नहीं', 'common.off': 'बंद', 'common.on': 'चालू', 'common.remove': 'हटाएँ', 'common.restart': 'फिर शुरू करें', 'common.save': 'सहेजें', 'common.set': 'सेट करें', 'common.update': 'अपडेट करें', 'common.user': 'उपयोगकर्ता',
  'nav.home': 'होम', 'nav.search': 'खोजें', 'nav.searchPlaceholder': 'सेट और अध्ययन गाइड खोजें…', 'nav.searchResults': 'खोज परिणाम', 'nav.noResults': 'कोई परिणाम नहीं।', 'nav.settings': 'सेटिंग्स',
  'settings.title': 'सेटिंग्स', 'settings.actionRequired': 'कार्रवाई आवश्यक', 'settings.profile': 'प्रोफ़ाइल', 'settings.theme': 'थीम', 'settings.darkMode': 'डार्क मोड', 'settings.darkModeDescription': 'पूरे ऐप पर लागू होता है और रीस्टार्ट के बाद बना रहता है।', 'settings.language': 'भाषा', 'settings.languageDescription': 'Tracer के सिस्टम टेक्स्ट को बदलता है। अध्ययन सामग्री का अनुवाद नहीं होता।', 'settings.chooseLanguage': 'भाषा चुनें', 'settings.defaultModel': 'डिफ़ॉल्ट AI मॉडल', 'settings.defaultModelDescription': 'सिंथेसाइज़, जेनरेट और चैट के लिए आवश्यक।', 'settings.learnHybrid': 'सीखें · हाइब्रिड (AI-सहायित)', 'settings.learnHybridDescription': 'मूल प्रश्नों के साथ AI से बने प्रश्न जोड़ता है।', 'settings.chooseModelFirst': 'इसे चालू करने के लिए डिफ़ॉल्ट AI मॉडल चुनें।', 'settings.providers': 'प्रदाता', 'settings.providersDescription': 'कुंजियाँ और टोकन वॉल्ट में रखे जाते हैं।', 'settings.apiKey': 'API कुंजी', 'settings.startupLock': 'शुरू होने पर पासवर्ड माँगें', 'settings.startupLockDescription': 'बंद होने पर Tracer सिस्टम कीचेन से अपने आप अनलॉक होगा।', 'settings.dangerZone': 'खतरे का क्षेत्र', 'settings.preferences': 'प्राथमिकताएँ', 'settings.resetDescription': 'इस ब्राउज़र का स्थानीय डेटा मिट जाएगा और आप साइन आउट हो जाएँगे। आपका क्लाउड डेटा सुरक्षित रहेगा।', 'settings.resetTracer': 'स्थानीय डेटा मिटाएँ',
  'home.sets': 'सेट', 'home.subtitle': 'आपके फ्लैशकार्ड सेट और अध्ययन गाइड।', 'home.create': 'बनाएँ', 'home.chooseMode': 'मोड चुनें', 'home.noItems': 'अभी कोई सेट या गाइड नहीं है। शुरू करने के लिए बनाएँ चुनें।', 'home.basic': 'बेसिक', 'home.basicHint': 'शुरू से बनाएँ', 'home.synthesize': 'सिंथेसाइज़', 'home.synthesizeHint': 'सेट मिलाएँ', 'home.generate': 'जेनरेट', 'home.generateHint': 'प्रॉम्प्ट से बनाएँ', 'home.studyGuide': 'अध्ययन गाइड', 'home.setKind': 'सेट',
  'create.title': 'शीर्षक', 'create.description': 'विवरण', 'create.cards': 'कार्ड', 'create.card': 'कार्ड {number}', 'create.addCard': 'कार्ड जोड़ें', 'create.term': 'शब्द', 'create.definition': 'परिभाषा', 'create.addImage': 'चित्र जोड़ें', 'create.basicTitle': 'बनाएँ · बेसिक', 'create.basicDescription': 'कार्ड हाथ से जोड़ें। टेक्स्ट बॉक्स बदलने के लिए Tab और नया कार्ड जोड़ने के लिए Ctrl/⌘ + Enter दबाएँ।', 'create.synthesizeTitle': 'बनाएँ · सिंथेसाइज़', 'create.synthesizeDescription': 'मौजूदा सेटों को नए सेट में मिलाएँ।', 'create.generateTitle': 'बनाएँ · जेनरेट', 'create.generateDescription': 'अपने स्रोतों से अध्ययन गाइड और फ्लैशकार्ड बनाएँ।',
  'set.studyModes': 'अध्ययन मोड', 'set.flashcards': 'फ्लैशकार्ड', 'set.flashcardsHint': 'त्वरित अभ्यास', 'set.learn': 'सीखें', 'set.learnHint': 'खुद को जाँचें', 'set.match': 'मिलान', 'set.matchHint': 'समय में जोड़ियाँ खोजें', 'set.chat': 'चैट', 'set.chatHint': 'इस सेट पर आधारित', 'set.studyGuide': 'अध्ययन गाइड', 'set.studyGuideHint': 'Markdown', 'set.terms': 'शब्द', 'set.shuffle': 'फेंटें', 'set.fullscreen': 'पूर्ण स्क्रीन', 'set.starredOnly': 'केवल पसंदीदा', 'set.previous': 'पिछला', 'set.next': 'अगला', 'set.missed': 'नहीं आया', 'set.gotIt': 'आ गया', 'set.ready': 'तैयार', 'set.start': 'शुरू करें', 'set.memory': 'मेमोरी', 'set.backToSet': 'सेट पर वापस',
  'studyGuide.title': 'अध्ययन गाइड', 'studyGuide.linkedTo': 'सेट {title} से जुड़ा है।', 'studyGuide.goToSet': 'सेट पर जाएँ', 'auth.unlockTitle': 'Tracer अनलॉक करें', 'auth.password': 'पासवर्ड', 'auth.unlock': 'अनलॉक', 'auth.firstRunTitle': 'Tracer सेट करें', 'auth.name': 'नाम', 'auth.email': 'ईमेल', 'auth.confirmPassword': 'पासवर्ड की पुष्टि करें',
}

const supplementalMessages: Record<AppLanguage, Messages> = {
  en: {
    'common.add': 'Add', 'common.results': 'Results', 'common.optional': 'optional', 'common.status': 'Status:', 'common.authenticated': 'Authenticated', 'common.notAuthenticated': 'Not authenticated', 'common.invalid': 'Token invalid', 'common.locked': 'Vault locked', 'common.retry': 'Retry', 'common.continue': 'Continue', 'common.true': 'True', 'common.false': 'False',
    'common.clear': 'Clear', 'common.copy': 'Copy', 'common.download': 'Download', 'common.selectAll': 'Select all', 'common.confirm': 'Confirm', 'common.authenticate': 'Authenticate', 'common.signOut': 'Sign out', 'set.noStarred': 'No starred cards', 'set.comingSoon': 'Coming soon', 'set.notImplemented': 'This mode is not implemented yet.', 'set.noCards': 'No cards.', 'auth.firstRunDescription': 'Create your profile and set an app password.',
    'create.sourceSets': 'Source sets', 'create.searchSetsPlaceholder': 'Search sets…', 'create.searchAndSelect': 'Search and select one or more sets to merge.', 'create.selected': 'Selected', 'create.theme': 'Theme', 'create.aiOutput': 'AI output', 'create.rawOutput': 'Raw output', 'create.sources': 'Sources', 'create.instructions': 'Instructions', 'create.pdfPages': 'PDF pages', 'create.images': 'Images', 'create.files': 'Files',
    'set.flashcardInstructions': 'Space to flip · ←/→ to browse · Mark correct/incorrect to progress', 'set.learnInstructions': 'Answer questions · Results tracked per run', 'set.matchInstructions': 'Match the pairs as quickly as possible', 'set.accuracy': 'Accuracy:', 'set.correct': 'Correct:', 'set.attempted': 'Attempted:', 'set.matched': 'Matched:', 'set.attempts': 'Attempts:', 'set.time': 'Time:', 'set.playAgain': 'Play again', 'set.noQuestions': 'No questions available.', 'set.question': 'Question', 'set.tile': 'Tile',
    'settings.githubAuthenticate': 'Authenticate to use GitHub Models.', 'settings.clearApiKey': 'Clear API key?', 'settings.deviceCode': 'Device code', 'edit.deleteSet': 'Delete set?',
  },
  es: {
    'set.learning': 'Aprendiendo', 'set.mastered': 'Dominadas', 'set.resumeIncorrect': 'Reanudar tarjetas falladas',
    'common.add': 'Añadir', 'common.results': 'Resultados', 'common.optional': 'opcional', 'common.status': 'Estado:', 'common.authenticated': 'Autenticado', 'common.notAuthenticated': 'Sin autenticar', 'common.invalid': 'Token no válido', 'common.locked': 'Bóveda bloqueada', 'common.retry': 'Reintentar', 'common.continue': 'Continuar', 'common.true': 'Verdadero', 'common.false': 'Falso',
    'common.clear': 'Limpiar', 'common.copy': 'Copiar', 'common.download': 'Descargar', 'common.selectAll': 'Seleccionar todo', 'common.confirm': 'Confirmar', 'common.authenticate': 'Autenticar', 'common.signOut': 'Cerrar sesión', 'set.noStarred': 'No hay tarjetas favoritas', 'set.comingSoon': 'Próximamente', 'set.notImplemented': 'Este modo aún no está implementado.', 'set.noCards': 'No hay tarjetas.', 'auth.firstRunDescription': 'Crea tu perfil y establece una contraseña para la aplicación.',
    'create.sourceSets': 'Conjuntos de origen', 'create.searchSetsPlaceholder': 'Buscar conjuntos…', 'create.searchAndSelect': 'Busca y selecciona uno o más conjuntos para combinar.', 'create.selected': 'Seleccionados', 'create.theme': 'Tema', 'create.aiOutput': 'Salida de IA', 'create.rawOutput': 'Salida sin procesar', 'create.sources': 'Fuentes', 'create.instructions': 'Instrucciones', 'create.pdfPages': 'Páginas PDF', 'create.images': 'Imágenes', 'create.files': 'Archivos',
    'set.flashcardInstructions': 'Espacio para girar · ←/→ para navegar · Marca correcto o incorrecto', 'set.learnInstructions': 'Responde preguntas · Resultados por sesión', 'set.matchInstructions': 'Empareja las parejas', 'set.accuracy': 'Precisión:', 'set.correct': 'Correctas:', 'set.attempted': 'Intentos:', 'set.matched': 'Emparejadas:', 'set.attempts': 'Intentos:', 'set.time': 'Tiempo:', 'set.playAgain': 'Jugar de nuevo', 'set.noQuestions': 'No hay preguntas disponibles.', 'set.question': 'Pregunta', 'set.tile': 'Ficha',
    'settings.githubAuthenticate': 'Autentícate para usar GitHub Models.', 'settings.clearApiKey': '¿Borrar la clave API?', 'settings.deviceCode': 'Código del dispositivo', 'edit.deleteSet': '¿Eliminar el conjunto?',
  },
  fr: {
    'set.learning': 'En apprentissage', 'set.mastered': 'Maîtrisées', 'set.resumeIncorrect': 'Reprendre les cartes manquées',
    'common.add': 'Ajouter', 'common.results': 'Résultats', 'common.optional': 'facultatif', 'common.status': 'État :', 'common.authenticated': 'Authentifié', 'common.notAuthenticated': 'Non authentifié', 'common.invalid': 'Jeton invalide', 'common.locked': 'Coffre verrouillé', 'common.retry': 'Réessayer', 'common.continue': 'Continuer', 'common.true': 'Vrai', 'common.false': 'Faux',
    'common.clear': 'Effacer', 'common.copy': 'Copier', 'common.download': 'Télécharger', 'common.selectAll': 'Tout sélectionner', 'common.confirm': 'Confirmer', 'common.authenticate': 'S’authentifier', 'common.signOut': 'Se déconnecter', 'set.noStarred': 'Aucune carte favorite', 'set.comingSoon': 'Bientôt disponible', 'set.notImplemented': 'Ce mode n’est pas encore disponible.', 'set.noCards': 'Aucune carte.', 'auth.firstRunDescription': 'Créez votre profil et définissez un mot de passe.',
    'create.sourceSets': 'Ensembles sources', 'create.searchSetsPlaceholder': 'Rechercher des ensembles…', 'create.searchAndSelect': 'Recherchez et sélectionnez les ensembles à fusionner.', 'create.selected': 'Sélectionnés', 'create.theme': 'Thème', 'create.aiOutput': 'Sortie IA', 'create.rawOutput': 'Sortie brute', 'create.sources': 'Sources', 'create.instructions': 'Instructions', 'create.pdfPages': 'Pages PDF', 'create.images': 'Images', 'create.files': 'Fichiers',
    'set.flashcardInstructions': 'Espace pour retourner · ←/→ pour naviguer · Marquez juste ou faux', 'set.learnInstructions': 'Répondez aux questions · Résultats par session', 'set.matchInstructions': 'Associez les paires', 'set.accuracy': 'Précision :', 'set.correct': 'Correct :', 'set.attempted': 'Tentatives :', 'set.matched': 'Associées :', 'set.attempts': 'Tentatives :', 'set.time': 'Temps :', 'set.playAgain': 'Rejouer', 'set.noQuestions': 'Aucune question disponible.', 'set.question': 'Question', 'set.tile': 'Tuile',
    'settings.githubAuthenticate': 'Authentifiez-vous pour utiliser GitHub Models.', 'settings.clearApiKey': 'Effacer la clé API ?', 'settings.deviceCode': 'Code appareil', 'edit.deleteSet': 'Supprimer l’ensemble ?',
  },
  'zh-CN': {
    'set.learning': '学习中', 'set.mastered': '已掌握', 'set.resumeIncorrect': '继续复习错题',
    'common.add': '添加', 'common.results': '结果', 'common.optional': '可选', 'common.status': '状态：', 'common.authenticated': '已认证', 'common.notAuthenticated': '未认证', 'common.invalid': '令牌无效', 'common.locked': '保险库已锁定', 'common.retry': '重试', 'common.continue': '继续', 'common.true': '正确', 'common.false': '错误',
    'common.clear': '清除', 'common.copy': '复制', 'common.download': '下载', 'common.selectAll': '全选', 'common.confirm': '确认', 'common.authenticate': '认证', 'common.signOut': '退出登录', 'set.noStarred': '没有收藏的卡片', 'set.comingSoon': '即将推出', 'set.notImplemented': '此模式尚未实现。', 'set.noCards': '没有卡片。', 'auth.firstRunDescription': '创建个人资料并设置应用密码。',
    'create.sourceSets': '来源卡片集', 'create.searchSetsPlaceholder': '搜索卡片集…', 'create.searchAndSelect': '搜索并选择一个或多个要合并的卡片集。', 'create.selected': '已选择', 'create.theme': '主题', 'create.aiOutput': 'AI 输出', 'create.rawOutput': '原始输出', 'create.sources': '资料来源', 'create.instructions': '说明', 'create.pdfPages': 'PDF 页数', 'create.images': '图片', 'create.files': '文件',
    'set.flashcardInstructions': '空格翻面 · ←/→ 浏览 · 标记正确或错误', 'set.learnInstructions': '回答问题 · 每轮记录结果', 'set.matchInstructions': '匹配成对内容 · 使用记忆模式切换', 'set.accuracy': '正确率：', 'set.correct': '正确：', 'set.attempted': '已答：', 'set.matched': '已匹配：', 'set.attempts': '尝试：', 'set.time': '时间：', 'set.playAgain': '再玩一次', 'set.noQuestions': '没有可用问题。', 'set.question': '问题', 'set.tile': '方块',
    'settings.githubAuthenticate': '认证后使用 GitHub Models。', 'settings.clearApiKey': '清除 API 密钥？', 'settings.deviceCode': '设备代码', 'edit.deleteSet': '删除卡片集？',
  },
  hi: {
    'set.learning': 'सीख रहे हैं', 'set.mastered': 'महारत हासिल', 'set.resumeIncorrect': 'छूटे कार्ड फिर से देखें',
    'common.add': 'जोड़ें', 'common.results': 'परिणाम', 'common.optional': 'वैकल्पिक', 'common.status': 'स्थिति:', 'common.authenticated': 'प्रमाणित', 'common.notAuthenticated': 'प्रमाणित नहीं', 'common.invalid': 'टोकन अमान्य', 'common.locked': 'वॉल्ट लॉक है', 'common.retry': 'फिर प्रयास करें', 'common.continue': 'जारी रखें', 'common.true': 'सही', 'common.false': 'गलत',
    'common.clear': 'साफ़ करें', 'common.copy': 'कॉपी करें', 'common.download': 'डाउनलोड', 'common.selectAll': 'सभी चुनें', 'common.confirm': 'पुष्टि करें', 'common.authenticate': 'प्रमाणित करें', 'common.signOut': 'साइन आउट', 'set.noStarred': 'कोई पसंदीदा कार्ड नहीं', 'set.comingSoon': 'जल्द आ रहा है', 'set.notImplemented': 'यह मोड अभी उपलब्ध नहीं है।', 'set.noCards': 'कोई कार्ड नहीं।', 'auth.firstRunDescription': 'अपनी प्रोफ़ाइल बनाएँ और ऐप पासवर्ड सेट करें।',
    'create.sourceSets': 'स्रोत सेट', 'create.searchSetsPlaceholder': 'सेट खोजें…', 'create.searchAndSelect': 'मिलाने के लिए एक या अधिक सेट चुनें।', 'create.selected': 'चुने गए', 'create.theme': 'विषय', 'create.aiOutput': 'AI आउटपुट', 'create.rawOutput': 'मूल आउटपुट', 'create.sources': 'स्रोत', 'create.instructions': 'निर्देश', 'create.pdfPages': 'PDF पृष्ठ', 'create.images': 'चित्र', 'create.files': 'फ़ाइलें',
    'set.flashcardInstructions': 'पलटने के लिए Space · देखने के लिए ←/→ · सही या गलत चिह्नित करें', 'set.learnInstructions': 'प्रश्नों के उत्तर दें · हर दौर के परिणाम', 'set.matchInstructions': 'जोड़ियाँ मिलाएँ', 'set.accuracy': 'सटीकता:', 'set.correct': 'सही:', 'set.attempted': 'प्रयास:', 'set.matched': 'मिले:', 'set.attempts': 'प्रयास:', 'set.time': 'समय:', 'set.playAgain': 'फिर खेलें', 'set.noQuestions': 'कोई प्रश्न उपलब्ध नहीं।', 'set.question': 'प्रश्न', 'set.tile': 'टाइल',
    'settings.githubAuthenticate': 'GitHub Models के लिए प्रमाणित करें।', 'settings.clearApiKey': 'API कुंजी साफ़ करें?', 'settings.deviceCode': 'डिवाइस कोड', 'edit.deleteSet': 'सेट हटाएँ?',
  },
}

const detailMessages: Record<AppLanguage, Messages> = {
  en: {
    'common.choose': 'Choose', 'common.select': 'Select', 'common.enter': 'Enter',
    'create.themeHint': 'A hint for the synthesis focus (for example: exam 2, core concepts, definitions only).', 'create.themePlaceholder': 'Theme…', 'create.generatedSetPlaceholder': 'Generated set…', 'create.instructionsPlaceholder': 'For example: focus on key definitions and common exam questions', 'create.sourceLimits': 'Limits: up to {pages} PDF pages total and {images} images.', 'create.chooseFiles': 'Choose files', 'create.checking': 'Checking…', 'create.parsing': 'Parsing…', 'create.generating': 'Generating…',
    'set.synthesizedFrom': 'Synthesized from:', 'set.termLabel': 'Term:', 'set.definitionLabel': 'Definition:', 'set.filterTerms': 'Filter terms', 'set.filterAll': 'All', 'set.filterStarred': 'Starred', 'set.filterUnstarred': 'Unstarred', 'set.flashcardSettings': 'Flashcard settings', 'set.definitionAtFront': 'Definition at front', 'set.termAtFront': 'Term at front',
    'settings.compatible': 'Compatible', 'settings.advanced': 'Advanced', 'settings.baseUrl': 'Base URL', 'settings.configured': 'configured', 'settings.apiKeySet': 'API key set', 'settings.models': 'Models', 'settings.backToProviders': 'Back to providers',
  },
  es: {
    'common.choose': 'Elegir', 'common.select': 'Seleccionar', 'common.enter': 'Entrar',
    'create.themeHint': 'Una pista para orientar la síntesis (por ejemplo: examen 2, conceptos clave, solo definiciones).', 'create.themePlaceholder': 'Tema…', 'create.generatedSetPlaceholder': 'Conjunto generado…', 'create.instructionsPlaceholder': 'Por ejemplo: centrarse en definiciones clave y preguntas frecuentes de examen', 'create.sourceLimits': 'Límites: hasta {pages} páginas PDF en total y {images} imágenes.', 'create.chooseFiles': 'Elegir archivos', 'create.checking': 'Comprobando…', 'create.parsing': 'Analizando…', 'create.generating': 'Generando…',
    'set.synthesizedFrom': 'Sintetizado a partir de:', 'set.termLabel': 'Término:', 'set.definitionLabel': 'Definición:', 'set.filterTerms': 'Filtrar términos', 'set.filterAll': 'Todos', 'set.filterStarred': 'Favoritos', 'set.filterUnstarred': 'No favoritos', 'set.flashcardSettings': 'Configuración de tarjetas', 'set.definitionAtFront': 'Definición al frente', 'set.termAtFront': 'Término al frente',
    'settings.compatible': 'Compatible', 'settings.advanced': 'Avanzado', 'settings.baseUrl': 'URL base', 'settings.configured': 'configurado', 'settings.apiKeySet': 'Clave API configurada', 'settings.models': 'Modelos', 'settings.backToProviders': 'Volver a proveedores',
  },
  fr: {
    'common.choose': 'Choisir', 'common.select': 'Sélectionner', 'common.enter': 'Entrer',
    'create.themeHint': 'Une indication pour orienter la synthèse (par exemple : examen 2, concepts clés, définitions uniquement).', 'create.themePlaceholder': 'Thème…', 'create.generatedSetPlaceholder': 'Ensemble généré…', 'create.instructionsPlaceholder': 'Par exemple : se concentrer sur les définitions clés et les questions d’examen courantes', 'create.sourceLimits': 'Limites : jusqu’à {pages} pages PDF au total et {images} images.', 'create.chooseFiles': 'Choisir des fichiers', 'create.checking': 'Vérification…', 'create.parsing': 'Analyse…', 'create.generating': 'Génération…',
    'set.synthesizedFrom': 'Synthétisé à partir de :', 'set.termLabel': 'Terme :', 'set.definitionLabel': 'Définition :', 'set.filterTerms': 'Filtrer les termes', 'set.filterAll': 'Tous', 'set.filterStarred': 'Favoris', 'set.filterUnstarred': 'Non favoris', 'set.flashcardSettings': 'Paramètres des cartes', 'set.definitionAtFront': 'Définition au recto', 'set.termAtFront': 'Terme au recto',
    'settings.compatible': 'Compatible', 'settings.advanced': 'Avancé', 'settings.baseUrl': 'URL de base', 'settings.configured': 'configuré', 'settings.apiKeySet': 'Clé API configurée', 'settings.models': 'Modèles', 'settings.backToProviders': 'Retour aux fournisseurs',
  },
  'zh-CN': {
    'common.choose': '选择', 'common.select': '选择', 'common.enter': '进入',
    'create.themeHint': '用于指定综合重点的提示（例如：第二次考试、核心概念、仅定义）。', 'create.themePlaceholder': '主题…', 'create.generatedSetPlaceholder': '生成的卡片集…', 'create.instructionsPlaceholder': '例如：重点关注关键定义和常见考试题', 'create.sourceLimits': '限制：PDF 总计最多 {pages} 页，图片最多 {images} 张。', 'create.chooseFiles': '选择文件', 'create.checking': '正在检查…', 'create.parsing': '正在解析…', 'create.generating': '正在生成…',
    'set.synthesizedFrom': '综合自：', 'set.termLabel': '术语：', 'set.definitionLabel': '定义：', 'set.filterTerms': '筛选术语', 'set.filterAll': '全部', 'set.filterStarred': '已收藏', 'set.filterUnstarred': '未收藏', 'set.flashcardSettings': '闪卡设置', 'set.definitionAtFront': '定义在正面', 'set.termAtFront': '术语在正面',
    'settings.compatible': '兼容', 'settings.advanced': '高级', 'settings.baseUrl': '基础 URL', 'settings.configured': '已配置', 'settings.apiKeySet': '已设置 API 密钥', 'settings.models': '模型', 'settings.backToProviders': '返回服务提供商',
  },
  hi: {
    'common.choose': 'चुनें', 'common.select': 'चुनें', 'common.enter': 'दर्ज करें',
    'create.themeHint': 'सिंथेसिस के केंद्र के लिए संकेत (जैसे: परीक्षा 2, मुख्य अवधारणाएँ, केवल परिभाषाएँ)।', 'create.themePlaceholder': 'विषय…', 'create.generatedSetPlaceholder': 'जनरेट किया गया सेट…', 'create.instructionsPlaceholder': 'जैसे: मुख्य परिभाषाओं और सामान्य परीक्षा प्रश्नों पर ध्यान दें', 'create.sourceLimits': 'सीमा: कुल {pages} PDF पृष्ठ और {images} चित्र तक।', 'create.chooseFiles': 'फ़ाइलें चुनें', 'create.checking': 'जाँच हो रही है…', 'create.parsing': 'पार्स हो रहा है…', 'create.generating': 'जनरेट हो रहा है…',
    'set.synthesizedFrom': 'इनसे सिंथेसाइज़ किया गया:', 'set.termLabel': 'शब्द:', 'set.definitionLabel': 'परिभाषा:', 'set.filterTerms': 'शब्द फ़िल्टर करें', 'set.filterAll': 'सभी', 'set.filterStarred': 'पसंदीदा', 'set.filterUnstarred': 'गैर-पसंदीदा', 'set.flashcardSettings': 'फ्लैशकार्ड सेटिंग्स', 'set.definitionAtFront': 'परिभाषा सामने', 'set.termAtFront': 'शब्द सामने',
    'settings.compatible': 'संगत', 'settings.advanced': 'उन्नत', 'settings.baseUrl': 'बेस URL', 'settings.configured': 'कॉन्फ़िगर किया गया', 'settings.apiKeySet': 'API कुंजी सेट है', 'settings.models': 'मॉडल', 'settings.backToProviders': 'प्रदाताओं पर वापस जाएँ',
  },
}

const messageTargets: Record<AppLanguage, Messages> = {
  en,
  es,
  fr,
  'zh-CN': zhCN,
  hi,
}

for (const language of Object.keys(messageTargets) as AppLanguage[]) {
  Object.assign(messageTargets[language], supplementalMessages[language], detailMessages[language])
}

const localizedDemoMessages: Record<AppLanguage, Messages> = {
  en: {
    'set.tryAgain': 'Try again',
    'demo.setTitle': 'Demo set',
    'demo.setDescription': 'Web preview fallback. Full list requires desktop.',
    'demo.editDescription': 'Editing is unavailable in preview.',
    'demo.term': 'Term {number}',
    'demo.definition': 'Definition {number}',
    'studyGuide.webPreviewNotice': 'Study guides are unavailable in preview.',
    'studyGuide.demoTitle': 'Demo study guide',
    'studyGuide.demoIntro': 'This paragraph includes **bold Markdown** and _italic text_.',
    'studyGuide.demoList': 'Lists render in the study guide view.',
    'studyGuide.demoCode': 'Code blocks render without executing HTML.',
    'studyGuide.demoTopic': 'Topic',
    'studyGuide.demoStatus': 'Status',
    'studyGuide.demoTables': 'Tables',
    'studyGuide.demoRenderCorrectly': 'Render correctly',
  },
  es: {
    'set.tryAgain': 'Intentar otra vez',
    'demo.setTitle': 'Conjunto de demostracion',
    'demo.setDescription': 'Vista previa web. La lista completa requiere la app de escritorio.',
    'demo.editDescription': 'Vista previa web. Para editar se requiere la app de escritorio.',
    'demo.term': 'Termino {number}',
    'demo.definition': 'Definicion {number}',
    'studyGuide.webPreviewNotice': 'Las guías de estudio no están disponibles en la vista previa.',
    'studyGuide.demoTitle': 'Guia de estudio de demostracion',
    'studyGuide.demoIntro': 'Este parrafo incluye **Markdown en negrita** y _texto en cursiva_.',
    'studyGuide.demoList': 'Las listas se muestran en la vista de guia de estudio.',
    'studyGuide.demoCode': 'Los bloques de codigo se muestran sin ejecutar HTML.',
    'studyGuide.demoTopic': 'Tema',
    'studyGuide.demoStatus': 'Estado',
    'studyGuide.demoTables': 'Tablas',
    'studyGuide.demoRenderCorrectly': 'Se muestran correctamente',
  },
  fr: {
    'set.tryAgain': 'Reessayer',
    'demo.setTitle': 'Ensemble de demonstration',
    'demo.setDescription': 'Apercu web. La liste complete requiert l application de bureau.',
    'demo.editDescription': 'Apercu web. La modification requiert l application de bureau.',
    'demo.term': 'Terme {number}',
    'demo.definition': 'Definition {number}',
    'studyGuide.webPreviewNotice': 'Les guides sont indisponibles en mode aperçu.',
    'studyGuide.demoTitle': 'Guide d etude de demonstration',
    'studyGuide.demoIntro': 'Ce paragraphe inclut du **Markdown en gras** et du _texte en italique_.',
    'studyGuide.demoList': 'Les listes s affichent dans la vue du guide d etude.',
    'studyGuide.demoCode': 'Les blocs de code s affichent sans executer le HTML.',
    'studyGuide.demoTopic': 'Sujet',
    'studyGuide.demoStatus': 'Statut',
    'studyGuide.demoTables': 'Tableaux',
    'studyGuide.demoRenderCorrectly': 'S affichent correctement',
  },
  'zh-CN': {
    'set.tryAgain': '再试一次',
    'demo.setTitle': '演示卡片集',
    'demo.setDescription': '网页预览占位内容。完整列表需要桌面应用。',
    'demo.editDescription': '网页预览占位内容。编辑需要桌面应用。',
    'demo.term': '术语 {number}',
    'demo.definition': '定义 {number}',
    'studyGuide.webPreviewNotice': '预览模式下无法使用学习指南。',
    'studyGuide.demoTitle': '演示学习指南',
    'studyGuide.demoIntro': '这段文字包含**粗体 Markdown** 和_斜体文本_。',
    'studyGuide.demoList': '列表会显示在学习指南视图中。',
    'studyGuide.demoCode': '代码块会显示出来，但不会执行 HTML。',
    'studyGuide.demoTopic': '主题',
    'studyGuide.demoStatus': '状态',
    'studyGuide.demoTables': '表格',
    'studyGuide.demoRenderCorrectly': '正确显示',
  },
  hi: {
    'set.tryAgain': 'फिर कोशिश करें',
    'demo.setTitle': 'डेमो सेट',
    'demo.setDescription': 'वेब पूर्वावलोकन fallback. पूरी सूची के लिए डेस्कटॉप ऐप चाहिए।',
    'demo.editDescription': 'वेब पूर्वावलोकन fallback. संपादन के लिए डेस्कटॉप ऐप चाहिए।',
    'demo.term': 'शब्द {number}',
    'demo.definition': 'परिभाषा {number}',
    'studyGuide.webPreviewNotice': 'पूर्वावलोकन में अध्ययन गाइड उपलब्ध नहीं हैं।',
    'studyGuide.demoTitle': 'डेमो अध्ययन गाइड',
    'studyGuide.demoIntro': 'इस पैराग्राफ में **बोल्ड Markdown** और _इटैलिक टेक्स्ट_ है।',
    'studyGuide.demoList': 'सूचियां अध्ययन गाइड दृश्य में दिखती हैं।',
    'studyGuide.demoCode': 'कोड ब्लॉक HTML चलाए बिना दिखते हैं।',
    'studyGuide.demoTopic': 'विषय',
    'studyGuide.demoStatus': 'स्थिति',
    'studyGuide.demoTables': 'तालिकाएं',
    'studyGuide.demoRenderCorrectly': 'सही दिखती हैं',
  },
}

for (const language of Object.keys(localizedDemoMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], localizedDemoMessages[language])
}

const duplicateMessages: Record<AppLanguage, Messages> = {
  en: {
    'duplicates.title': 'Possible duplicate cards',
    'duplicates.description': 'Review duplicate terms and definitions before continuing.',
    'duplicates.cardLabel': 'Card {number}',
    'duplicates.matchesCards': 'Matches cards: {cards}',
    'duplicates.keepCard': 'Keep card {number}',
    'duplicates.removeCard': 'Remove card {number}',
    'duplicates.removeHint': 'Check keeps the flashcard. X removes that flashcard from this draft/import.',
    'duplicates.continue': 'Continue',
  },
  es: {
    'duplicates.title': 'Posibles tarjetas duplicadas',
    'duplicates.description': 'Revisa terminos y definiciones duplicados antes de continuar.',
    'duplicates.cardLabel': 'Tarjeta {number}',
    'duplicates.matchesCards': 'Coincide con tarjetas: {cards}',
    'duplicates.keepCard': 'Mantener tarjeta {number}',
    'duplicates.removeCard': 'Quitar tarjeta {number}',
    'duplicates.removeHint': 'La marca mantiene la tarjeta. La X quita esa tarjeta de este borrador/importacion.',
    'duplicates.continue': 'Continuar',
  },
  fr: {
    'duplicates.title': 'Cartes possiblement dupliquees',
    'duplicates.description': 'Verifiez les termes et definitions en double avant de continuer.',
    'duplicates.cardLabel': 'Carte {number}',
    'duplicates.matchesCards': 'Correspond aux cartes : {cards}',
    'duplicates.keepCard': 'Garder la carte {number}',
    'duplicates.removeCard': 'Retirer la carte {number}',
    'duplicates.removeHint': 'La coche garde la carte. Le X retire cette carte du brouillon/import.',
    'duplicates.continue': 'Continuer',
  },
  'zh-CN': {
    'duplicates.title': '可能重复的卡片',
    'duplicates.description': '请先检查重复的术语和定义，再继续。',
    'duplicates.cardLabel': '卡片 {number}',
    'duplicates.matchesCards': '与这些卡片重复：{cards}',
    'duplicates.keepCard': '保留卡片 {number}',
    'duplicates.removeCard': '移除卡片 {number}',
    'duplicates.removeHint': '点击勾号保留卡片，点击叉号从当前草稿或导入内容中移除卡片。',
    'duplicates.continue': '继续',
  },
  hi: {
    'duplicates.title': 'संभावित डुप्लिकेट कार्ड',
    'duplicates.description': 'जारी रखने से पहले दोहराए गए शब्दों और परिभाषाओं की समीक्षा करें।',
    'duplicates.cardLabel': 'कार्ड {number}',
    'duplicates.matchesCards': 'इन कार्डों से मेल खाता है: {cards}',
    'duplicates.keepCard': 'कार्ड {number} रखें',
    'duplicates.removeCard': 'कार्ड {number} हटाएँ',
    'duplicates.removeHint': 'कार्ड रखने के लिए सही का निशान चुनें। ड्राफ़्ट या आयात से हटाने के लिए X चुनें।',
    'duplicates.continue': 'जारी रखें',
  },
}

for (const language of Object.keys(duplicateMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], duplicateMessages[language])
}

const chatHistoryMessages: Record<AppLanguage, Messages> = {
  en: {
    'chat.history': 'History',
    'chat.new': 'New chat',
    'chat.saving': 'Saving…',
    'chat.saved': 'Chat saved',
    'chat.noHistory': 'No saved chats for this set.',
    'chat.deleteNamed': 'Delete {title}',
    'chat.deleteTitle': 'Delete saved chat?',
    'chat.deleteDescription': 'This permanently deletes “{title}”.',
    'chat.saveFailed': 'Failed to save chat.',
    'chat.historyFailed': 'Failed to load chat history.',
    'chat.openFailed': 'Failed to open saved chat.',
    'chat.deleteFailed': 'Failed to delete saved chat.'
  },
  es: {
    'chat.history': 'Historial',
    'chat.new': 'Nuevo chat',
    'chat.saving': 'Guardando…',
    'chat.saved': 'Chat guardado',
    'chat.noHistory': 'No hay chats guardados para este conjunto.',
    'chat.deleteNamed': 'Eliminar {title}',
    'chat.deleteTitle': '¿Eliminar el chat guardado?',
    'chat.deleteDescription': 'Esto eliminará permanentemente “{title}”.',
    'chat.saveFailed': 'No se pudo guardar el chat.',
    'chat.historyFailed': 'No se pudo cargar el historial de chats.',
    'chat.openFailed': 'No se pudo abrir el chat guardado.',
    'chat.deleteFailed': 'No se pudo eliminar el chat guardado.'
  },
  fr: {
    'chat.history': 'Historique',
    'chat.new': 'Nouveau chat',
    'chat.saving': 'Enregistrement…',
    'chat.saved': 'Chat enregistré',
    'chat.noHistory': 'Aucun chat enregistré pour cet ensemble.',
    'chat.deleteNamed': 'Supprimer {title}',
    'chat.deleteTitle': 'Supprimer le chat enregistré ?',
    'chat.deleteDescription': 'Cette action supprimera définitivement « {title} ».',
    'chat.saveFailed': 'Impossible d’enregistrer le chat.',
    'chat.historyFailed': 'Impossible de charger l’historique des chats.',
    'chat.openFailed': 'Impossible d’ouvrir le chat enregistré.',
    'chat.deleteFailed': 'Impossible de supprimer le chat enregistré.'
  },
  'zh-CN': {
    'chat.history': '历史记录',
    'chat.new': '新建聊天',
    'chat.saving': '正在保存…',
    'chat.saved': '聊天已保存',
    'chat.noHistory': '此卡片集没有已保存的聊天。',
    'chat.deleteNamed': '删除 {title}',
    'chat.deleteTitle': '删除已保存的聊天？',
    'chat.deleteDescription': '这将永久删除“{title}”。',
    'chat.saveFailed': '无法保存聊天。',
    'chat.historyFailed': '无法加载聊天历史记录。',
    'chat.openFailed': '无法打开已保存的聊天。',
    'chat.deleteFailed': '无法删除已保存的聊天。'
  },
  hi: {
    'chat.history': 'इतिहास',
    'chat.new': 'नई चैट',
    'chat.saving': 'सहेजा जा रहा है…',
    'chat.saved': 'चैट सहेजी गई',
    'chat.noHistory': 'इस सेट के लिए कोई सहेजी गई चैट नहीं है।',
    'chat.deleteNamed': '{title} हटाएँ',
    'chat.deleteTitle': 'सहेजी गई चैट हटाएँ?',
    'chat.deleteDescription': 'यह “{title}” को स्थायी रूप से हटा देगा।',
    'chat.saveFailed': 'चैट सहेजी नहीं जा सकी।',
    'chat.historyFailed': 'चैट इतिहास लोड नहीं हो सका।',
    'chat.openFailed': 'सहेजी गई चैट खोली नहीं जा सकी।',
    'chat.deleteFailed': 'सहेजी गई चैट हटाई नहीं जा सकी।'
  },
}

for (const language of Object.keys(chatHistoryMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], chatHistoryMessages[language])
}

const folderMessages: Record<AppLanguage, Messages> = {
  en: {
    'home.addFolder': 'Add Folder',
    'home.untitledFolder': 'Untitled Folder',
    'home.folderName': 'Folder name',
    'home.emptyFolder': 'This folder is empty.',
    'home.rootDropArea': 'Move sets out of folders',
    'home.setsSelected': '{count} set(s)',
    'home.folderCreateFailed': 'Failed to create folder.',
    'home.folderRenameFailed': 'Failed to rename folder.',
    'home.folderMoveFailed': 'Failed to move sets.'
  },
  es: {
    'home.addFolder': 'Añadir carpeta',
    'home.untitledFolder': 'Carpeta sin título',
    'home.folderName': 'Nombre de la carpeta',
    'home.emptyFolder': 'Esta carpeta está vacía.',
    'home.rootDropArea': 'Mover conjuntos fuera de las carpetas',
    'home.setsSelected': '{count} conjunto(s)',
    'home.folderCreateFailed': 'No se pudo crear la carpeta.',
    'home.folderRenameFailed': 'No se pudo cambiar el nombre de la carpeta.',
    'home.folderMoveFailed': 'No se pudieron mover los conjuntos.'
  },
  fr: {
    'home.addFolder': 'Ajouter un dossier',
    'home.untitledFolder': 'Dossier sans titre',
    'home.folderName': 'Nom du dossier',
    'home.emptyFolder': 'Ce dossier est vide.',
    'home.rootDropArea': 'Déplacer les ensembles hors des dossiers',
    'home.setsSelected': '{count} ensemble(s)',
    'home.folderCreateFailed': 'Impossible de créer le dossier.',
    'home.folderRenameFailed': 'Impossible de renommer le dossier.',
    'home.folderMoveFailed': 'Impossible de déplacer les ensembles.'
  },
  'zh-CN': {
    'home.addFolder': '添加文件夹',
    'home.untitledFolder': '未命名文件夹',
    'home.folderName': '文件夹名称',
    'home.emptyFolder': '此文件夹为空。',
    'home.rootDropArea': '将卡片集移出文件夹',
    'home.setsSelected': '{count} 个卡片集',
    'home.folderCreateFailed': '无法创建文件夹。',
    'home.folderRenameFailed': '无法重命名文件夹。',
    'home.folderMoveFailed': '无法移动卡片集。'
  },
  hi: {
    'home.addFolder': 'फ़ोल्डर जोड़ें',
    'home.untitledFolder': 'शीर्षकहीन फ़ोल्डर',
    'home.folderName': 'फ़ोल्डर का नाम',
    'home.emptyFolder': 'यह फ़ोल्डर खाली है।',
    'home.rootDropArea': 'सेट को फ़ोल्डर से बाहर ले जाएँ',
    'home.setsSelected': '{count} सेट',
    'home.folderCreateFailed': 'फ़ोल्डर नहीं बनाया जा सका।',
    'home.folderRenameFailed': 'फ़ोल्डर का नाम नहीं बदला जा सका।',
    'home.folderMoveFailed': 'सेट नहीं ले जाए जा सके।'
  },
}

for (const language of Object.keys(folderMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], folderMessages[language])
}

const factCheckMessages: Record<AppLanguage, Messages> = {
  en: {
    'factCheck.title': 'Fact Check',
    'factCheck.hint': 'Suggestions for factual corrections and important nuances.',
    'factCheck.loading': 'Loading fact-check response'
  },
  es: {
    'factCheck.title': 'Verificar hechos',
    'factCheck.hint': 'Sugerencias de correcciones factuales y matices importantes.',
    'factCheck.loading': 'Cargando la respuesta de verificación'
  },
  fr: {
    'factCheck.title': 'Vérifier les faits',
    'factCheck.hint': 'Suggestions de corrections factuelles et de nuances importantes.',
    'factCheck.loading': 'Chargement de la vérification'
  },
  'zh-CN': {
    'factCheck.title': '事实核查',
    'factCheck.hint': '针对事实错误和重要细微差别的建议。',
    'factCheck.loading': '正在加载事实核查结果'
  },
  hi: {
    'factCheck.title': 'तथ्य जाँच',
    'factCheck.hint': 'तथ्यात्मक सुधारों और महत्वपूर्ण बारीकियों के सुझाव।',
    'factCheck.loading': 'तथ्य-जाँच प्रतिक्रिया लोड हो रही है'
  },
}

for (const language of Object.keys(factCheckMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], factCheckMessages[language])
}

const linkedFolderMessages: Record<AppLanguage, Messages> = {
  en: {
    'create.linkFolder': 'Link Folder',
    'create.linkingFolder': 'Linking…',
    'linkedFolder.status.synced': 'Synced',
    'linkedFolder.status.pending': 'Pending',
    'linkedFolder.status.syncing': 'Syncing…',
    'linkedFolder.status.error': 'Error',
    'linkedFolder.syncNow': 'Sync now',
    'linkedFolder.unlink': 'Unlink'
  },
  es: {
    'create.linkFolder': 'Vincular carpeta',
    'create.linkingFolder': 'Vinculando…',
    'linkedFolder.status.synced': 'Sincronizada', 'linkedFolder.status.pending': 'Pendiente', 'linkedFolder.status.syncing': 'Sincronizando…', 'linkedFolder.status.error': 'Error', 'linkedFolder.syncNow': 'Sincronizar ahora', 'linkedFolder.unlink': 'Desvincular'
  },
  fr: {
    'create.linkFolder': 'Lier un dossier',
    'create.linkingFolder': 'Liaison…',
    'linkedFolder.status.synced': 'Synchronisé', 'linkedFolder.status.pending': 'En attente', 'linkedFolder.status.syncing': 'Synchronisation…', 'linkedFolder.status.error': 'Erreur', 'linkedFolder.syncNow': 'Synchroniser', 'linkedFolder.unlink': 'Dissocier'
  },
  'zh-CN': {
    'create.linkFolder': '链接文件夹',
    'create.linkingFolder': '正在链接…',
    'linkedFolder.status.synced': '已同步', 'linkedFolder.status.pending': '待处理', 'linkedFolder.status.syncing': '正在同步…', 'linkedFolder.status.error': '错误', 'linkedFolder.syncNow': '立即同步', 'linkedFolder.unlink': '取消链接'
  },
  hi: {
    'create.linkFolder': 'फ़ोल्डर लिंक करें',
    'create.linkingFolder': 'लिंक हो रहा है…',
    'linkedFolder.status.synced': 'सिंक किया गया', 'linkedFolder.status.pending': 'लंबित', 'linkedFolder.status.syncing': 'सिंक हो रहा है…', 'linkedFolder.status.error': 'त्रुटि', 'linkedFolder.syncNow': 'अभी सिंक करें', 'linkedFolder.unlink': 'लिंक हटाएँ'
  },
}

for (const language of Object.keys(linkedFolderMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], linkedFolderMessages[language])
}

const authAccountMessages: Record<AppLanguage, Messages> = {
  en: {
    'auth.accountDescription': 'Create or access your Tracer account, then protect this device with a separate app password.', 'auth.notConfigured': 'Account signup is not configured on this build.', 'auth.google': 'Sign up with Google', 'auth.openingBrowser': 'Opening Google…', 'auth.orEmail': 'or use email', 'auth.accountPassword': 'Password', 'auth.signUpEmail': 'Sign up with email', 'auth.signInEmail': 'Sign in', 'auth.haveAccount': 'Already have an account? Sign in', 'auth.needAccount': 'Need an account? Sign up', 'auth.copyBrowserLink': 'The browser could not be opened. Copy the secure authorization link and open it manually.', 'auth.checkEmail': 'We sent a verification link to {email}.', 'auth.waitingVerification': 'Waiting for email verification. This page will continue automatically when you return.', 'auth.resend': 'Resend verification email', 'auth.resendIn': 'Resend in {seconds}s', 'auth.returnToSignIn': 'Return to sign in', 'auth.localPasswordDescription': 'Your account is connected. Now create a separate password that encrypts secrets stored on this device.', 'auth.accountConnected': 'Google account connected', 'auth.localPassword': 'Local app password', 'auth.finishSetup': 'Finish setup', 'auth.errorName': 'Enter your name.', 'auth.errorEmailPassword': 'Enter a valid email and an account password of at least 8 characters.', 'auth.errorLocalPassword': 'The local app password must be at least 8 characters.', 'auth.errorPasswordsMatch': 'Passwords do not match.', 'auth.errorAccountMismatch': 'This installation belongs to a different account. Delete local data before switching accounts.', 'auth.errorBrowser': 'Tracer could not open your browser.', 'auth.errorTimeout': 'The authentication callback timed out. Try again.', 'auth.errorUnverified': 'Verify your email before signing in.', 'auth.errorMissingEmail': 'The provider did not return an email address.', 'auth.errorNetwork': 'Tracer could not reach the account service. Check your connection and retry.', 'auth.errorCancelled': 'Authentication was cancelled.', 'auth.errorProfile': 'Your account connected, but Tracer could not finish creating the cloud profile. Retry setup.', 'auth.errorUnknown': 'Authentication failed. Try again.', 'settings.account': 'Account', 'settings.accountOffline': 'Offline · local access available', 'settings.accountOnline': 'Connected', 'settings.reconnect': 'Reconnect', 'settings.accountSignedOut': 'Signed out · local data preserved'
  },
  es: {
    'auth.accountDescription': 'Crea o accede a tu cuenta de Tracer y protege este dispositivo con una contraseña independiente.', 'auth.notConfigured': 'El registro de cuentas no está configurado en esta versión.', 'auth.google': 'Registrarse con Google', 'auth.openingBrowser': 'Abriendo Google…', 'auth.orEmail': 'o usa el correo', 'auth.accountPassword': 'Contraseña', 'auth.signUpEmail': 'Registrarse con correo', 'auth.signInEmail': 'Iniciar sesión con correo', 'auth.haveAccount': '¿Ya tienes cuenta? Inicia sesión', 'auth.needAccount': '¿Necesitas una cuenta? Regístrate', 'auth.copyBrowserLink': 'No se pudo abrir el navegador. Copia el enlace seguro y ábrelo manualmente.', 'auth.checkEmail': 'Enviamos un enlace de verificación a {email}.', 'auth.waitingVerification': 'Esperando la verificación del correo. Esta página continuará automáticamente.', 'auth.resend': 'Reenviar correo de verificación', 'auth.resendIn': 'Reenviar en {seconds}s', 'auth.returnToSignIn': 'Volver a iniciar sesión', 'auth.localPasswordDescription': 'Tu cuenta está conectada. Crea una contraseña independiente para cifrar los secretos de este dispositivo.', 'auth.accountConnected': 'Cuenta de Google conectada', 'auth.localPassword': 'Contraseña local de la aplicación', 'auth.finishSetup': 'Finalizar configuración', 'auth.errorName': 'Introduce tu nombre.', 'auth.errorEmailPassword': 'Introduce un correo válido y una contraseña de al menos 8 caracteres.', 'auth.errorLocalPassword': 'La contraseña local debe tener al menos 8 caracteres.', 'auth.errorPasswordsMatch': 'Las contraseñas no coinciden.', 'auth.errorAccountMismatch': 'Esta instalación pertenece a otra cuenta. Restablece Tracer para cambiar.', 'auth.errorBrowser': 'Tracer no pudo abrir el navegador.', 'auth.errorTimeout': 'La autenticación agotó el tiempo. Inténtalo de nuevo.', 'auth.errorUnverified': 'Verifica tu correo antes de iniciar sesión.', 'auth.errorMissingEmail': 'El proveedor no devolvió un correo.', 'auth.errorNetwork': 'No se pudo acceder al servicio de cuentas. Revisa tu conexión.', 'auth.errorCancelled': 'Se canceló la autenticación.', 'auth.errorProfile': 'La cuenta se conectó, pero no se pudo crear el perfil. Reintenta.', 'auth.errorUnknown': 'Falló la autenticación. Inténtalo de nuevo.', 'settings.account': 'Cuenta', 'settings.accountOffline': 'Sin conexión · acceso local disponible', 'settings.accountOnline': 'Conectada', 'settings.reconnect': 'Reconectar', 'settings.accountSignedOut': 'Sesión cerrada · datos locales conservados'
  },
  fr: {
    'auth.accountDescription': 'Créez ou ouvrez votre compte Tracer, puis protégez cet appareil avec un mot de passe distinct.', 'auth.notConfigured': 'La création de compte n’est pas configurée dans cette version.', 'auth.google': 'S’inscrire avec Google', 'auth.openingBrowser': 'Ouverture de Google…', 'auth.orEmail': 'ou utiliser l’e-mail', 'auth.accountPassword': 'Mot de passe', 'auth.signUpEmail': 'S’inscrire par e-mail', 'auth.signInEmail': 'Se connecter par e-mail', 'auth.haveAccount': 'Déjà un compte ? Se connecter', 'auth.needAccount': 'Besoin d’un compte ? S’inscrire', 'auth.copyBrowserLink': 'Le navigateur n’a pas pu s’ouvrir. Copiez le lien sécurisé et ouvrez-le manuellement.', 'auth.checkEmail': 'Un lien de vérification a été envoyé à {email}.', 'auth.waitingVerification': 'En attente de la vérification. Cette page continuera automatiquement.', 'auth.resend': 'Renvoyer l’e-mail', 'auth.resendIn': 'Renvoyer dans {seconds}s', 'auth.returnToSignIn': 'Retour à la connexion', 'auth.localPasswordDescription': 'Votre compte est connecté. Créez un mot de passe distinct pour chiffrer les secrets de cet appareil.', 'auth.accountConnected': 'Compte Google connecté', 'auth.localPassword': 'Mot de passe local', 'auth.finishSetup': 'Terminer la configuration', 'auth.errorName': 'Saisissez votre nom.', 'auth.errorEmailPassword': 'Saisissez un e-mail valide et un mot de passe d’au moins 8 caractères.', 'auth.errorLocalPassword': 'Le mot de passe local doit contenir au moins 8 caractères.', 'auth.errorPasswordsMatch': 'Les mots de passe ne correspondent pas.', 'auth.errorAccountMismatch': 'Cette installation appartient à un autre compte. Réinitialisez Tracer pour changer.', 'auth.errorBrowser': 'Tracer n’a pas pu ouvrir le navigateur.', 'auth.errorTimeout': 'L’authentification a expiré. Réessayez.', 'auth.errorUnverified': 'Vérifiez votre e-mail avant de vous connecter.', 'auth.errorMissingEmail': 'Le fournisseur n’a pas renvoyé d’adresse e-mail.', 'auth.errorNetwork': 'Impossible de joindre le service de comptes. Vérifiez votre connexion.', 'auth.errorCancelled': 'Authentification annulée.', 'auth.errorProfile': 'Compte connecté, mais création du profil impossible. Réessayez.', 'auth.errorUnknown': 'Échec de l’authentification. Réessayez.', 'settings.account': 'Compte', 'settings.accountOffline': 'Hors ligne · accès local disponible', 'settings.accountOnline': 'Connecté', 'settings.reconnect': 'Reconnecter', 'settings.accountSignedOut': 'Déconnecté · données locales conservées'
  },
  'zh-CN': {
    'auth.accountDescription': '创建或登录 Tracer 帐户，然后使用单独的应用密码保护此设备。', 'auth.notConfigured': '此版本未配置帐户注册。', 'auth.google': '使用 Google 注册', 'auth.openingBrowser': '正在打开 Google…', 'auth.orEmail': '或使用电子邮件', 'auth.accountPassword': '密码', 'auth.signUpEmail': '使用电子邮件注册', 'auth.signInEmail': '使用电子邮件登录', 'auth.haveAccount': '已有帐户？登录', 'auth.needAccount': '需要帐户？注册', 'auth.copyBrowserLink': '无法打开浏览器。请复制安全授权链接并手动打开。', 'auth.checkEmail': '验证链接已发送至 {email}。', 'auth.waitingVerification': '正在等待电子邮件验证。返回后此页面会自动继续。', 'auth.resend': '重新发送验证邮件', 'auth.resendIn': '{seconds} 秒后重发', 'auth.returnToSignIn': '返回登录', 'auth.localPasswordDescription': '帐户已连接。现在创建一个单独的密码来加密此设备上的密钥。', 'auth.accountConnected': 'Google 帐户已连接', 'auth.localPassword': '本地应用密码', 'auth.finishSetup': '完成设置', 'auth.errorName': '请输入姓名。', 'auth.errorEmailPassword': '请输入有效电子邮件和至少 8 个字符的帐户密码。', 'auth.errorLocalPassword': '本地应用密码至少需要 8 个字符。', 'auth.errorPasswordsMatch': '密码不匹配。', 'auth.errorAccountMismatch': '此安装属于其他帐户。切换帐户前请重置 Tracer。', 'auth.errorBrowser': 'Tracer 无法打开浏览器。', 'auth.errorTimeout': '身份验证超时，请重试。', 'auth.errorUnverified': '登录前请验证电子邮件。', 'auth.errorMissingEmail': '提供商未返回电子邮件地址。', 'auth.errorNetwork': '无法连接帐户服务，请检查网络。', 'auth.errorCancelled': '身份验证已取消。', 'auth.errorProfile': '帐户已连接，但无法创建云端个人资料。请重试。', 'auth.errorUnknown': '身份验证失败，请重试。', 'settings.account': '帐户', 'settings.accountOffline': '离线 · 可使用本地功能', 'settings.accountOnline': '已连接', 'settings.reconnect': '重新连接', 'settings.accountSignedOut': '已退出 · 本地数据已保留'
  },
  hi: {
    'auth.accountDescription': 'Tracer खाता बनाएँ या खोलें, फिर अलग ऐप पासवर्ड से इस डिवाइस को सुरक्षित करें।', 'auth.notConfigured': 'इस बिल्ड में खाता साइनअप कॉन्फ़िगर नहीं है।', 'auth.google': 'Google से साइन अप करें', 'auth.openingBrowser': 'Google खुल रहा है…', 'auth.orEmail': 'या ईमेल का उपयोग करें', 'auth.accountPassword': 'पासवर्ड', 'auth.signUpEmail': 'ईमेल से साइन अप करें', 'auth.signInEmail': 'ईमेल से साइन इन करें', 'auth.haveAccount': 'पहले से खाता है? साइन इन करें', 'auth.needAccount': 'खाता चाहिए? साइन अप करें', 'auth.copyBrowserLink': 'ब्राउज़र नहीं खुला। सुरक्षित लिंक कॉपी करके स्वयं खोलें।', 'auth.checkEmail': '{email} पर सत्यापन लिंक भेजा गया है।', 'auth.waitingVerification': 'ईमेल सत्यापन की प्रतीक्षा है। लौटने पर यह पृष्ठ अपने आप आगे बढ़ेगा।', 'auth.resend': 'सत्यापन ईमेल फिर भेजें', 'auth.resendIn': '{seconds}से. में फिर भेजें', 'auth.returnToSignIn': 'साइन इन पर लौटें', 'auth.localPasswordDescription': 'खाता जुड़ गया है। इस डिवाइस के रहस्यों के लिए अलग पासवर्ड बनाएँ।', 'auth.accountConnected': 'Google खाता जुड़ा', 'auth.localPassword': 'स्थानीय ऐप पासवर्ड', 'auth.finishSetup': 'सेटअप पूरा करें', 'auth.errorName': 'अपना नाम दर्ज करें।', 'auth.errorEmailPassword': 'मान्य ईमेल और कम से कम 8 अक्षरों का पासवर्ड दर्ज करें।', 'auth.errorLocalPassword': 'स्थानीय पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।', 'auth.errorPasswordsMatch': 'पासवर्ड मेल नहीं खाते।', 'auth.errorAccountMismatch': 'यह इंस्टॉलेशन दूसरे खाते का है। बदलने से पहले Tracer रीसेट करें।', 'auth.errorBrowser': 'Tracer ब्राउज़र नहीं खोल सका।', 'auth.errorTimeout': 'प्रमाणीकरण का समय समाप्त हुआ। फिर प्रयास करें।', 'auth.errorUnverified': 'साइन इन से पहले ईमेल सत्यापित करें।', 'auth.errorMissingEmail': 'प्रदाता ने ईमेल नहीं दिया।', 'auth.errorNetwork': 'खाता सेवा तक नहीं पहुँच सके। कनेक्शन जाँचें।', 'auth.errorCancelled': 'प्रमाणीकरण रद्द हुआ।', 'auth.errorProfile': 'खाता जुड़ा, पर प्रोफ़ाइल नहीं बन सकी। फिर प्रयास करें।', 'auth.errorUnknown': 'प्रमाणीकरण विफल। फिर प्रयास करें।', 'settings.account': 'खाता', 'settings.accountOffline': 'ऑफ़लाइन · स्थानीय पहुँच उपलब्ध', 'settings.accountOnline': 'जुड़ा हुआ', 'settings.reconnect': 'फिर जोड़ें', 'settings.accountSignedOut': 'साइन आउट · स्थानीय डेटा सुरक्षित'
  },
}

for (const language of Object.keys(authAccountMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], authAccountMessages[language])
}

const signupRoleMessages: Record<AppLanguage, Messages> = {
  en: {
    'auth.accountType': 'Account type', 'auth.students': 'Students', 'auth.teachers': 'Teachers', 'auth.googleSignIn': 'Sign in with Google', 'auth.or': 'OR', 'auth.ageConfirmation': 'I confirm that I am at least 13 years old.', 'auth.errorAge': 'Tracer is intended for people age 13 and older.', 'auth.agreePrefix': 'I have read and agreed to Tracer’s', 'auth.termsOfService': 'Terms of Service', 'auth.and': 'and', 'auth.privacyPolicy': 'Privacy Policy', 'auth.letsGo': 'Let’s go!', 'auth.errorTerms': 'Agree to the Terms of Service and Privacy Policy to continue.'
  },
  es: {
    'auth.accountType': 'Tipo de cuenta', 'auth.students': 'Estudiantes', 'auth.teachers': 'Docentes', 'auth.googleSignIn': 'Iniciar sesión con Google', 'auth.or': 'O', 'auth.agreePrefix': 'He leído y acepto los', 'auth.termsOfService': 'Términos del servicio', 'auth.and': 'y la', 'auth.privacyPolicy': 'Política de privacidad', 'auth.letsGo': '¡Vamos!', 'auth.errorTerms': 'Acepta los Términos del servicio y la Política de privacidad para continuar.'
  },
  fr: {
    'auth.accountType': 'Type de compte', 'auth.students': 'Élèves', 'auth.teachers': 'Enseignants', 'auth.googleSignIn': 'Se connecter avec Google', 'auth.or': 'OU', 'auth.agreePrefix': 'J’ai lu et accepté les', 'auth.termsOfService': 'Conditions d’utilisation', 'auth.and': 'et la', 'auth.privacyPolicy': 'Politique de confidentialité', 'auth.letsGo': 'C’est parti !', 'auth.errorTerms': 'Acceptez les Conditions d’utilisation et la Politique de confidentialité pour continuer.'
  },
  'zh-CN': {
    'auth.accountType': '帐户类型', 'auth.students': '学生', 'auth.teachers': '教师', 'auth.googleSignIn': '使用 Google 登录', 'auth.or': '或', 'auth.agreePrefix': '我已阅读并同意 Tracer 的', 'auth.termsOfService': '服务条款', 'auth.and': '和', 'auth.privacyPolicy': '隐私政策', 'auth.letsGo': '开始吧！', 'auth.errorTerms': '请同意服务条款和隐私政策后继续。'
  },
  hi: {
    'auth.accountType': 'खाता प्रकार', 'auth.students': 'विद्यार्थी', 'auth.teachers': 'शिक्षक', 'auth.googleSignIn': 'Google से साइन इन करें', 'auth.or': 'या', 'auth.agreePrefix': 'मैंने Tracer की', 'auth.termsOfService': 'सेवा की शर्तें', 'auth.and': 'और', 'auth.privacyPolicy': 'गोपनीयता नीति', 'auth.letsGo': 'चलिए!', 'auth.errorTerms': 'जारी रखने के लिए सेवा की शर्तों और गोपनीयता नीति से सहमत हों।'
  },
}

for (const language of Object.keys(signupRoleMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], signupRoleMessages[language])
}

const roleSetupErrorMessages: Record<AppLanguage, Messages> = {
  en: { 'auth.errorRole': 'Your account and profile are connected, but Tracer could not assign the selected role. Retry setup.' },
  es: { 'auth.errorRole': 'Tu cuenta y tu perfil están conectados, pero Tracer no pudo asignar el rol seleccionado. Reintenta la configuración.' },
  fr: { 'auth.errorRole': 'Votre compte et votre profil sont connectés, mais Tracer n’a pas pu attribuer le rôle sélectionné. Réessayez la configuration.' },
  'zh-CN': { 'auth.errorRole': '你的帐户和个人资料已连接，但 Tracer 无法分配所选角色。请重试设置。' },
  hi: { 'auth.errorRole': 'आपका खाता और प्रोफ़ाइल जुड़ गए हैं, लेकिन Tracer चुनी गई भूमिका असाइन नहीं कर सका। सेटअप फिर से आज़माएँ।' },
}

for (const language of Object.keys(roleSetupErrorMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], roleSetupErrorMessages[language])
}

const settingsAccountRoleMessages: Record<AppLanguage, Messages> = {
  en: { 'settings.accountType': 'Account type', 'settings.accountRoleStudent': 'Student', 'settings.accountRoleTeacher': 'Teacher', 'settings.accountRoleSuper': 'Super' },
  es: { 'settings.accountType': 'Tipo de cuenta', 'settings.accountRoleStudent': 'Estudiante', 'settings.accountRoleTeacher': 'Docente', 'settings.accountRoleSuper': 'Super' },
  fr: { 'settings.accountType': 'Type de compte', 'settings.accountRoleStudent': 'Élève', 'settings.accountRoleTeacher': 'Enseignant', 'settings.accountRoleSuper': 'Super' },
  'zh-CN': { 'settings.accountType': '帐户类型', 'settings.accountRoleStudent': '学生', 'settings.accountRoleTeacher': '教师', 'settings.accountRoleSuper': '超级' },
  hi: { 'settings.accountType': 'खाता प्रकार', 'settings.accountRoleStudent': 'विद्यार्थी', 'settings.accountRoleTeacher': 'शिक्षक', 'settings.accountRoleSuper': 'सुपर' },
}

for (const language of Object.keys(settingsAccountRoleMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], settingsAccountRoleMessages[language])
}

const homeLibraryMessages: Record<AppLanguage, Messages> = {
  en: { 'home.libraryType': 'Library type', 'home.flashcards': 'Flashcards', 'home.studyGuides': 'Study guides', 'home.classes': 'Classes', 'home.noClasses': 'No classes yet.' },
  es: { 'home.libraryType': 'Tipo de biblioteca', 'home.flashcards': 'Tarjetas', 'home.studyGuides': 'Guías de estudio', 'home.classes': 'Clases', 'home.noClasses': 'Aún no hay clases.' },
  fr: { 'home.libraryType': 'Type de bibliothèque', 'home.flashcards': 'Cartes mémoire', 'home.studyGuides': 'Guides d’étude', 'home.classes': 'Classes', 'home.noClasses': 'Aucune classe pour le moment.' },
  'zh-CN': { 'home.libraryType': '资料库类型', 'home.flashcards': '闪卡', 'home.studyGuides': '学习指南', 'home.classes': '班级', 'home.noClasses': '还没有班级。' },
  hi: { 'home.libraryType': 'लाइब्रेरी प्रकार', 'home.flashcards': 'फ़्लैशकार्ड', 'home.studyGuides': 'अध्ययन गाइड', 'home.classes': 'कक्षाएँ', 'home.noClasses': 'अभी कोई कक्षा नहीं है।' },
}

for (const language of Object.keys(homeLibraryMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], homeLibraryMessages[language])
}

const deviceKeyVaultMessages: Record<AppLanguage, Messages> = {
  en: {
    'auth.googleAccountConnected': 'Google account connected', 'auth.emailAccountConnected': 'Email account connected', 'auth.deviceKeyTitle': 'No local password required', 'auth.deviceKeyDescription': 'Tracer will generate a unique encryption key and protect it with this device’s system keychain. The vault can unlock seamlessly, including while offline.', 'auth.deviceKeyTradeoff': 'Security tradeoff: anyone who can access your signed-in computer account may be able to open Tracer. If the system keychain entry is lost, there is no password recovery for this device-local vault and Tracer must be reset.', 'auth.continueWithoutPassword': 'Continue without a password', 'auth.errorDeviceKey': 'Tracer could not securely save the device key. Check system keychain access and retry.', 'settings.deviceKeyVaultDescription': 'This Google-linked vault unlocks with a device key protected by the system keychain. Password-required startup locking is unavailable.', 'settings.deviceKeychain': 'Keychain'
  },
  es: {
    'auth.googleAccountConnected': 'Cuenta de Google conectada', 'auth.emailAccountConnected': 'Cuenta de correo conectada', 'auth.deviceKeyTitle': 'No se requiere contraseña local', 'auth.deviceKeyDescription': 'Tracer generará una clave de cifrado única y la protegerá con el llavero del sistema de este dispositivo. La bóveda podrá abrirse sin interrupciones, incluso sin conexión.', 'auth.deviceKeyTradeoff': 'Riesgo de seguridad: quien acceda a tu cuenta del ordenador podría abrir Tracer. Si se pierde la entrada del llavero, esta bóveda local no se puede recuperar con contraseña y habrá que restablecer Tracer.', 'auth.continueWithoutPassword': 'Continuar sin contraseña', 'auth.errorDeviceKey': 'Tracer no pudo guardar la clave del dispositivo de forma segura. Revisa el acceso al llavero e inténtalo de nuevo.', 'settings.deviceKeyVaultDescription': 'Esta bóveda vinculada a Google usa una clave protegida por el llavero del sistema. No admite contraseña al iniciar.', 'settings.deviceKeychain': 'Llavero'
  },
  fr: {
    'auth.googleAccountConnected': 'Compte Google connecté', 'auth.emailAccountConnected': 'Compte e-mail connecté', 'auth.deviceKeyTitle': 'Aucun mot de passe local requis', 'auth.deviceKeyDescription': 'Tracer génère une clé de chiffrement unique protégée par le trousseau système de cet appareil. Le coffre se déverrouille sans saisie, même hors ligne.', 'auth.deviceKeyTradeoff': 'Compromis de sécurité : toute personne ayant accès à votre session ordinateur pourrait ouvrir Tracer. Si l’entrée du trousseau est perdue, aucun mot de passe ne peut récupérer ce coffre local et Tracer doit être réinitialisé.', 'auth.continueWithoutPassword': 'Continuer sans mot de passe', 'auth.errorDeviceKey': 'Tracer n’a pas pu enregistrer la clé de l’appareil. Vérifiez l’accès au trousseau et réessayez.', 'settings.deviceKeyVaultDescription': 'Ce coffre lié à Google utilise une clé protégée par le trousseau système. Le verrouillage par mot de passe au démarrage est indisponible.', 'settings.deviceKeychain': 'Trousseau'
  },
  'zh-CN': {
    'auth.googleAccountConnected': 'Google 帐户已连接', 'auth.emailAccountConnected': '电子邮件帐户已连接', 'auth.deviceKeyTitle': '无需本地密码', 'auth.deviceKeyDescription': 'Tracer 会生成唯一加密密钥，并由此设备的系统钥匙串保护。保险库可无缝解锁，也可离线使用。', 'auth.deviceKeyTradeoff': '安全权衡：能访问你已登录的电脑帐户的人可能也能打开 Tracer。如果系统钥匙串条目丢失，此设备上的本地保险库无法通过密码恢复，必须重置 Tracer。', 'auth.continueWithoutPassword': '无密码继续', 'auth.errorDeviceKey': 'Tracer 无法安全保存设备密钥。请检查系统钥匙串权限后重试。', 'settings.deviceKeyVaultDescription': '此 Google 关联保险库使用系统钥匙串保护的设备密钥，无法启用启动密码锁。', 'settings.deviceKeychain': '系统钥匙串'
  },
  hi: {
    'auth.googleAccountConnected': 'Google खाता जुड़ा', 'auth.emailAccountConnected': 'ईमेल खाता जुड़ा', 'auth.deviceKeyTitle': 'स्थानीय पासवर्ड की आवश्यकता नहीं', 'auth.deviceKeyDescription': 'Tracer एक अनूठी एन्क्रिप्शन कुंजी बनाएगा और उसे इस डिवाइस की सिस्टम कीचेन से सुरक्षित रखेगा। वॉल्ट ऑफ़लाइन भी बिना पासवर्ड खुल सकेगा।', 'auth.deviceKeyTradeoff': 'सुरक्षा समझौता: आपके साइन-इन कंप्यूटर खाते तक पहुँच रखने वाला व्यक्ति Tracer खोल सकता है। कीचेन प्रविष्टि खोने पर इस स्थानीय वॉल्ट को पासवर्ड से वापस नहीं पाया जा सकता और Tracer रीसेट करना होगा।', 'auth.continueWithoutPassword': 'बिना पासवर्ड जारी रखें', 'auth.errorDeviceKey': 'Tracer डिवाइस कुंजी सुरक्षित रूप से सहेज नहीं सका। सिस्टम कीचेन पहुँच जाँचकर फिर प्रयास करें।', 'settings.deviceKeyVaultDescription': 'यह Google-संबद्ध वॉल्ट सिस्टम कीचेन से सुरक्षित डिवाइस कुंजी से खुलता है। स्टार्टअप पासवर्ड लॉक उपलब्ध नहीं है।', 'settings.deviceKeychain': 'कीचेन'
  },
}

for (const language of Object.keys(deviceKeyVaultMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], deviceKeyVaultMessages[language])
}

const emailPasswordSetupMessages: Record<AppLanguage, Messages> = {
  en: { 'auth.emailPasswordReuse': 'Your email account password will also encrypt and unlock Tracer on this device.', 'auth.errorLocalData': 'Tracer could not access its local data. Delete local data to repair this installation, then sign in again.' },
  es: { 'auth.emailPasswordReuse': 'La contraseña de tu cuenta de correo también cifrará y desbloqueará Tracer en este dispositivo.', 'auth.errorLocalData': 'Tracer no pudo acceder a sus datos locales. Restablece Tracer para reparar esta instalación y vuelve a iniciar sesión.' },
  fr: { 'auth.emailPasswordReuse': 'Le mot de passe de votre compte e-mail chiffrera et déverrouillera aussi Tracer sur cet appareil.', 'auth.errorLocalData': 'Tracer n’a pas pu accéder à ses données locales. Réinitialisez Tracer pour réparer cette installation, puis reconnectez-vous.' },
  'zh-CN': { 'auth.emailPasswordReuse': '你的电子邮件帐户密码也将用于加密和解锁此设备上的 Tracer。', 'auth.errorLocalData': 'Tracer 无法访问本地数据。请重置 Tracer 以修复此安装，然后重新登录。' },
  hi: { 'auth.emailPasswordReuse': 'आपके ईमेल खाते का पासवर्ड इस डिवाइस पर Tracer को एन्क्रिप्ट और अनलॉक भी करेगा।', 'auth.errorLocalData': 'Tracer अपने स्थानीय डेटा तक नहीं पहुँच सका। इस इंस्टॉलेशन को ठीक करने के लिए Tracer रीसेट करें, फिर दोबारा साइन इन करें।' },
}

for (const language of Object.keys(emailPasswordSetupMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], emailPasswordSetupMessages[language])
}

const authFailureMessages: Record<AppLanguage, Messages> = {
  en: { 'auth.errorEmailRateLimit': 'Too many verification emails were requested. Wait before trying again, or configure custom SMTP and a higher email rate limit in Supabase.', 'auth.errorInvalidCredentials': 'The email or password is incorrect.' },
  es: { 'auth.errorEmailRateLimit': 'Se solicitaron demasiados correos de verificación. Espera antes de intentarlo de nuevo o configura SMTP personalizado y un límite mayor en Supabase.', 'auth.errorInvalidCredentials': 'El correo o la contraseña son incorrectos.' },
  fr: { 'auth.errorEmailRateLimit': 'Trop d’e-mails de vérification ont été demandés. Attendez avant de réessayer ou configurez un SMTP personnalisé et une limite supérieure dans Supabase.', 'auth.errorInvalidCredentials': 'L’adresse e-mail ou le mot de passe est incorrect.' },
  'zh-CN': { 'auth.errorEmailRateLimit': '请求的验证邮件过多。请稍后重试，或在 Supabase 中配置自定义 SMTP 并提高邮件速率限制。', 'auth.errorInvalidCredentials': '电子邮件或密码不正确。' },
  hi: { 'auth.errorEmailRateLimit': 'बहुत अधिक सत्यापन ईमेल माँगे गए हैं। फिर कोशिश करने से पहले प्रतीक्षा करें, या Supabase में कस्टम SMTP और अधिक ईमेल दर सीमा सेट करें।', 'auth.errorInvalidCredentials': 'ईमेल या पासवर्ड गलत है।' },
}

for (const language of Object.keys(authFailureMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], authFailureMessages[language])
}

const passwordVisibilityMessages: Record<AppLanguage, Messages> = {
  en: { 'auth.showPassword': 'Show password', 'auth.hidePassword': 'Hide password' },
  es: { 'auth.showPassword': 'Mostrar contraseña', 'auth.hidePassword': 'Ocultar contraseña' },
  fr: { 'auth.showPassword': 'Afficher le mot de passe', 'auth.hidePassword': 'Masquer le mot de passe' },
  'zh-CN': { 'auth.showPassword': '显示密码', 'auth.hidePassword': '隐藏密码' },
  hi: { 'auth.showPassword': 'पासवर्ड दिखाएँ', 'auth.hidePassword': 'पासवर्ड छिपाएँ' },
}

for (const language of Object.keys(passwordVisibilityMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], passwordVisibilityMessages[language])
}

const classroomEnglish: Messages = {
  'classroom.dashboard': 'Dashboard',
  'classroom.teacherDashboard': 'Teacher dashboard',
  'classroom.dashboardTitle': 'Your Classes',
  'classroom.createClass': 'Create Class',
  'classroom.createDescription': 'Add the class details. Tracer will generate a unique join code.',
  'classroom.className': 'Class name',
  'classroom.classNamePlaceholder': 'Calculus AB',
  'classroom.subject': 'Subject',
  'classroom.subjectPlaceholder': 'Mathematics',
  'classroom.section': 'Section',
  'classroom.sectionPlaceholder': 'Period 2',
  'classroom.schoolYear': 'School year',
  'classroom.schoolYearPlaceholder': '2026–2027',
  'classroom.addMembers': 'Add members',
  'classroom.classCode': 'Class code',
  'classroom.codeCopied': 'Class code copied.',
  'classroom.copyFailed': 'Could not copy the code. Select and copy it manually.',
  'classroom.copyCode': 'Copy',
  'classroom.addClass': 'Add Class',
  'classroom.joinDescription': 'Enter the code your teacher shared with you.',
  'classroom.codePlaceholder': 'ENTER CODE',
  'classroom.joinClass': 'Join class',
  'classroom.retry': 'Retry',
  'classroom.noClassesTitle': 'Create your first class',
  'classroom.noClassesDescription': 'Classes give you one place to invite students and view their learning activity.',
  'classroom.class': 'Class',
  'classroom.students': 'Students',
  'classroom.assignments': 'Assignments',
  'classroom.progress': 'Progress',
  'classroom.comingSoon': 'Coming soon',
  'classroom.recentActivity': 'Recent activity',
  'classroom.noActivity': 'Student activity and progress will appear here in a future update.',
  'classroom.classActions': 'Class actions',
  'classroom.createSets': 'Create Sets',
  'classroom.detailedView': 'Details',
  'classroom.noClassDetails': 'No additional class details',
  'classroom.backToDashboard': 'Back to dashboard',
  'classroom.searchStudents': 'Search students',
  'classroom.sortStudents': 'Sort students',
  'classroom.sortByName': 'Sort by name',
  'classroom.sortByJoined': 'Sort by join date',
  'classroom.studentRoster': 'Student roster',
  'classroom.studentCount': '{count} students', 'classroom.studentTotal': '{count} total', 'classroom.notStarted': 'Not started', 'classroom.unrated': 'Unrated',
  'classroom.noMatchingStudents': 'No students match this search.',
  'classroom.noStudents': 'No students have joined this class yet.',
  'classroom.student': 'Student',
  'classroom.joined': 'Joined',
  'classroom.totalScore': 'Total score',
  'classroom.mostRecent': 'Most recent',
  'classroom.consistency': 'Consistency',
  'classroom.progressNotTracked': 'Scores and study progress are not tracked in this first dashboard version.',
  'classroom.errorOffline': 'Classroom features need an internet connection. Your local library is still available.',
  'classroom.errorSignedOut': 'Reconnect your account in Settings to use classroom features.',
  'classroom.errorForbidden': 'This account does not have permission to perform that classroom action.',
  'classroom.errorCodeNotFound': 'That class code is invalid or no longer active.',
  'classroom.errorInvalidInput': 'Check the class details and try again.',
  'classroom.errorUnknown': 'Tracer could not update the classroom. Try again.',
}

function classroomCopy(overrides: Messages): Messages {
  return { ...classroomEnglish, ...overrides }
}

const classroomMessages: Record<AppLanguage, Messages> = {
  en: classroomEnglish,
  es: classroomCopy({
    'classroom.dashboard': 'Panel', 'classroom.teacherDashboard': 'Panel docente', 'classroom.dashboardTitle': 'Tus clases', 'classroom.createClass': 'Crear clase', 'classroom.createDescription': 'Añade los datos de la clase. Tracer generará un código único.', 'classroom.className': 'Nombre de la clase', 'classroom.classNamePlaceholder': 'Cálculo AB', 'classroom.subject': 'Asignatura', 'classroom.subjectPlaceholder': 'Matemáticas', 'classroom.section': 'Sección', 'classroom.sectionPlaceholder': 'Periodo 2', 'classroom.schoolYear': 'Curso escolar', 'classroom.schoolYearPlaceholder': '2026–2027', 'classroom.addMembers': 'Añadir miembros', 'classroom.shareCodeDescription': 'Comparte este código con quienes se unan a {name}.', 'classroom.classCode': 'Código de clase', 'classroom.codeCopied': 'Código copiado.', 'classroom.copyFailed': 'No se pudo copiar. Selecciona el código y cópialo manualmente.', 'classroom.copyCode': 'Copiar código', 'classroom.addClass': 'Añadir clase', 'classroom.joinDescription': 'Introduce el código que compartió tu docente.', 'classroom.codePlaceholder': 'INTRODUCE EL CÓDIGO', 'classroom.joinClass': 'Unirse a la clase', 'classroom.retry': 'Reintentar', 'classroom.noClassesTitle': 'Crea tu primera clase', 'classroom.noClassesDescription': 'Invita estudiantes y consulta su actividad desde un solo lugar.', 'classroom.class': 'Clase', 'classroom.students': 'Estudiantes', 'classroom.assignments': 'Tareas', 'classroom.progress': 'Progreso', 'classroom.comingSoon': 'Próximamente', 'classroom.recentActivity': 'Actividad reciente', 'classroom.noActivity': 'La actividad y el progreso aparecerán aquí en una futura actualización.', 'classroom.classActions': 'Acciones de clase', 'classroom.createSets': 'Crear conjuntos', 'classroom.detailedView': 'Vista detallada', 'classroom.noClassDetails': 'Sin detalles adicionales', 'classroom.backToDashboard': 'Volver al panel', 'classroom.searchStudents': 'Buscar estudiantes', 'classroom.sortStudents': 'Ordenar estudiantes', 'classroom.sortByName': 'Ordenar por nombre', 'classroom.sortByJoined': 'Ordenar por fecha de ingreso', 'classroom.studentRoster': 'Lista de estudiantes', 'classroom.studentCount': '{count} estudiantes', 'classroom.studentTotal': '{count} en total', 'classroom.notStarted': 'Sin empezar', 'classroom.unrated': 'Sin calificar', 'classroom.noMatchingStudents': 'Ningún estudiante coincide.', 'classroom.noStudents': 'Aún no se ha unido ningún estudiante.', 'classroom.student': 'Estudiante', 'classroom.joined': 'Se unió', 'classroom.totalScore': 'Puntuación total', 'classroom.mostRecent': 'Más reciente', 'classroom.consistency': 'Constancia', 'classroom.progressNotTracked': 'Las puntuaciones y el progreso no se registran en esta primera versión.', 'classroom.errorOffline': 'Las clases necesitan internet. Tu biblioteca local sigue disponible.', 'classroom.errorSignedOut': 'Reconecta tu cuenta en Configuración para usar las clases.', 'classroom.errorForbidden': 'Esta cuenta no tiene permiso para esa acción.', 'classroom.errorCodeNotFound': 'El código no es válido o ya no está activo.', 'classroom.errorInvalidInput': 'Revisa los datos de la clase e inténtalo de nuevo.', 'classroom.errorUnknown': 'Tracer no pudo actualizar la clase. Inténtalo de nuevo.'
  }),
  fr: classroomCopy({
    'classroom.dashboard': 'Tableau de bord', 'classroom.teacherDashboard': 'Tableau enseignant', 'classroom.dashboardTitle': 'Vos classes', 'classroom.createClass': 'Créer une classe', 'classroom.createDescription': 'Ajoutez les informations. Tracer générera un code unique.', 'classroom.className': 'Nom de la classe', 'classroom.classNamePlaceholder': 'Calcul AB', 'classroom.subject': 'Matière', 'classroom.subjectPlaceholder': 'Mathématiques', 'classroom.section': 'Section', 'classroom.sectionPlaceholder': 'Période 2', 'classroom.schoolYear': 'Année scolaire', 'classroom.schoolYearPlaceholder': '2026–2027', 'classroom.addMembers': 'Ajouter des membres', 'classroom.shareCodeDescription': 'Partagez ce code avec les élèves qui rejoignent {name}.', 'classroom.classCode': 'Code de classe', 'classroom.codeCopied': 'Code copié.', 'classroom.copyFailed': 'Impossible de copier le code. Copiez-le manuellement.', 'classroom.copyCode': 'Copier le code', 'classroom.addClass': 'Ajouter une classe', 'classroom.joinDescription': 'Saisissez le code partagé par votre enseignant.', 'classroom.codePlaceholder': 'SAISIR LE CODE', 'classroom.joinClass': 'Rejoindre la classe', 'classroom.retry': 'Réessayer', 'classroom.noClassesTitle': 'Créez votre première classe', 'classroom.noClassesDescription': 'Invitez des élèves et consultez leur activité au même endroit.', 'classroom.class': 'Classe', 'classroom.students': 'Élèves', 'classroom.assignments': 'Devoirs', 'classroom.progress': 'Progression', 'classroom.comingSoon': 'Bientôt disponible', 'classroom.recentActivity': 'Activité récente', 'classroom.noActivity': 'L’activité et la progression apparaîtront ici prochainement.', 'classroom.classActions': 'Actions de classe', 'classroom.createSets': 'Créer des ensembles', 'classroom.detailedView': 'Vue détaillée', 'classroom.noClassDetails': 'Aucun détail supplémentaire', 'classroom.backToDashboard': 'Retour au tableau de bord', 'classroom.searchStudents': 'Rechercher des élèves', 'classroom.sortStudents': 'Trier les élèves', 'classroom.sortByName': 'Trier par nom', 'classroom.sortByJoined': 'Trier par date d’arrivée', 'classroom.studentRoster': 'Liste des élèves', 'classroom.studentCount': '{count} élèves', 'classroom.studentTotal': '{count} au total', 'classroom.notStarted': 'Non commencé', 'classroom.unrated': 'Non noté', 'classroom.noMatchingStudents': 'Aucun élève ne correspond.', 'classroom.noStudents': 'Aucun élève n’a encore rejoint cette classe.', 'classroom.student': 'Élève', 'classroom.joined': 'Arrivée', 'classroom.totalScore': 'Score total', 'classroom.mostRecent': 'Plus récent', 'classroom.consistency': 'Régularité', 'classroom.progressNotTracked': 'Les scores et la progression ne sont pas suivis dans cette première version.', 'classroom.errorOffline': 'Les classes nécessitent Internet. Votre bibliothèque locale reste disponible.', 'classroom.errorSignedOut': 'Reconnectez votre compte dans Paramètres.', 'classroom.errorForbidden': 'Ce compte n’est pas autorisé à effectuer cette action.', 'classroom.errorCodeNotFound': 'Ce code est invalide ou n’est plus actif.', 'classroom.errorInvalidInput': 'Vérifiez les informations et réessayez.', 'classroom.errorUnknown': 'Tracer n’a pas pu mettre la classe à jour.'
  }),
  'zh-CN': classroomCopy({
    'classroom.dashboard': '教学面板', 'classroom.teacherDashboard': '教师面板', 'classroom.dashboardTitle': '你的班级', 'classroom.createClass': '创建班级', 'classroom.createDescription': '填写班级信息，Tracer 将生成唯一加入代码。', 'classroom.className': '班级名称', 'classroom.classNamePlaceholder': '微积分 AB', 'classroom.subject': '科目', 'classroom.subjectPlaceholder': '数学', 'classroom.section': '班次', 'classroom.sectionPlaceholder': '第 2 节', 'classroom.schoolYear': '学年', 'classroom.schoolYearPlaceholder': '2026–2027', 'classroom.addMembers': '添加成员', 'classroom.shareCodeDescription': '将此代码分享给要加入 {name} 的学生。', 'classroom.classCode': '班级代码', 'classroom.codeCopied': '班级代码已复制。', 'classroom.copyFailed': '无法复制代码，请手动选择并复制。', 'classroom.copyCode': '复制代码', 'classroom.addClass': '添加班级', 'classroom.joinDescription': '输入教师分享的代码。', 'classroom.codePlaceholder': '输入代码', 'classroom.joinClass': '加入班级', 'classroom.retry': '重试', 'classroom.noClassesTitle': '创建第一个班级', 'classroom.noClassesDescription': '在一个地方邀请学生并查看学习活动。', 'classroom.class': '班级', 'classroom.students': '学生', 'classroom.assignments': '作业', 'classroom.progress': '进度', 'classroom.comingSoon': '即将推出', 'classroom.recentActivity': '最近活动', 'classroom.noActivity': '学生活动和进度将在后续更新中显示。', 'classroom.classActions': '班级操作', 'classroom.createSets': '创建卡片集', 'classroom.detailedView': '详细视图', 'classroom.noClassDetails': '没有其他班级信息', 'classroom.backToDashboard': '返回教学面板', 'classroom.searchStudents': '搜索学生', 'classroom.sortStudents': '排序学生', 'classroom.sortByName': '按姓名排序', 'classroom.sortByJoined': '按加入日期排序', 'classroom.studentRoster': '学生名单', 'classroom.studentCount': '{count} 名学生', 'classroom.studentTotal': '共 {count} 人', 'classroom.notStarted': '未开始', 'classroom.unrated': '未评分', 'classroom.noMatchingStudents': '没有匹配的学生。', 'classroom.noStudents': '尚无学生加入此班级。', 'classroom.student': '学生', 'classroom.joined': '加入时间', 'classroom.totalScore': '总分', 'classroom.mostRecent': '最近成绩', 'classroom.consistency': '持续性', 'classroom.progressNotTracked': '此首版面板暂不跟踪分数和学习进度。', 'classroom.errorOffline': '班级功能需要网络连接，本地资料库仍可使用。', 'classroom.errorSignedOut': '请在设置中重新连接帐户。', 'classroom.errorForbidden': '此帐户无权执行该班级操作。', 'classroom.errorCodeNotFound': '班级代码无效或已停用。', 'classroom.errorInvalidInput': '请检查班级信息后重试。', 'classroom.errorUnknown': 'Tracer 无法更新班级，请重试。'
  }),
  hi: classroomCopy({
    'classroom.dashboard': 'डैशबोर्ड', 'classroom.teacherDashboard': 'शिक्षक डैशबोर्ड', 'classroom.dashboardTitle': 'आपकी कक्षाएँ', 'classroom.createClass': 'कक्षा बनाएँ', 'classroom.createDescription': 'कक्षा की जानकारी भरें। Tracer एक अनूठा कोड बनाएगा।', 'classroom.className': 'कक्षा का नाम', 'classroom.classNamePlaceholder': 'कैलकुलस AB', 'classroom.subject': 'विषय', 'classroom.subjectPlaceholder': 'गणित', 'classroom.section': 'सेक्शन', 'classroom.sectionPlaceholder': 'पीरियड 2', 'classroom.schoolYear': 'शैक्षणिक वर्ष', 'classroom.schoolYearPlaceholder': '2026–2027', 'classroom.addMembers': 'सदस्य जोड़ें', 'classroom.shareCodeDescription': '{name} में शामिल होने वाले विद्यार्थियों से यह कोड साझा करें।', 'classroom.classCode': 'कक्षा कोड', 'classroom.codeCopied': 'कक्षा कोड कॉपी हुआ।', 'classroom.copyFailed': 'कोड कॉपी नहीं हुआ। इसे चुनकर मैन्युअल रूप से कॉपी करें।', 'classroom.copyCode': 'कोड कॉपी करें', 'classroom.addClass': 'कक्षा जोड़ें', 'classroom.joinDescription': 'शिक्षक द्वारा साझा किया गया कोड दर्ज करें।', 'classroom.codePlaceholder': 'कोड दर्ज करें', 'classroom.joinClass': 'कक्षा में शामिल हों', 'classroom.retry': 'फिर कोशिश करें', 'classroom.noClassesTitle': 'अपनी पहली कक्षा बनाएँ', 'classroom.noClassesDescription': 'विद्यार्थियों को आमंत्रित करें और उनकी गतिविधि एक जगह देखें।', 'classroom.class': 'कक्षा', 'classroom.students': 'विद्यार्थी', 'classroom.assignments': 'असाइनमेंट', 'classroom.progress': 'प्रगति', 'classroom.comingSoon': 'जल्द उपलब्ध', 'classroom.recentActivity': 'हाल की गतिविधि', 'classroom.noActivity': 'विद्यार्थी गतिविधि और प्रगति भविष्य के अपडेट में यहाँ दिखेगी।', 'classroom.classActions': 'कक्षा कार्रवाइयाँ', 'classroom.createSets': 'सेट बनाएँ', 'classroom.detailedView': 'विस्तृत दृश्य', 'classroom.noClassDetails': 'कोई अतिरिक्त विवरण नहीं', 'classroom.backToDashboard': 'डैशबोर्ड पर वापस', 'classroom.searchStudents': 'विद्यार्थी खोजें', 'classroom.sortStudents': 'विद्यार्थी क्रमित करें', 'classroom.sortByName': 'नाम से क्रमित करें', 'classroom.sortByJoined': 'जुड़ने की तारीख से क्रमित करें', 'classroom.studentRoster': 'विद्यार्थी सूची', 'classroom.studentCount': '{count} विद्यार्थी', 'classroom.studentTotal': 'कुल {count}', 'classroom.notStarted': 'शुरू नहीं किया', 'classroom.unrated': 'अंक नहीं दिए गए', 'classroom.noMatchingStudents': 'कोई विद्यार्थी नहीं मिला।', 'classroom.noStudents': 'अभी कोई विद्यार्थी इस कक्षा में नहीं जुड़ा।', 'classroom.student': 'विद्यार्थी', 'classroom.joined': 'जुड़ने की तारीख', 'classroom.totalScore': 'कुल अंक', 'classroom.mostRecent': 'सबसे हाल का', 'classroom.consistency': 'निरंतरता', 'classroom.progressNotTracked': 'इस पहले संस्करण में अंक और प्रगति ट्रैक नहीं होते।', 'classroom.errorOffline': 'कक्षा सुविधाओं के लिए इंटरनेट चाहिए। स्थानीय लाइब्रेरी उपलब्ध है।', 'classroom.errorSignedOut': 'कक्षा सुविधाओं के लिए सेटिंग्स में खाता दोबारा जोड़ें।', 'classroom.errorForbidden': 'इस खाते को यह कार्रवाई करने की अनुमति नहीं है।', 'classroom.errorCodeNotFound': 'कक्षा कोड अमान्य है या सक्रिय नहीं है।', 'classroom.errorInvalidInput': 'कक्षा विवरण जाँचकर फिर कोशिश करें।', 'classroom.errorUnknown': 'Tracer कक्षा अपडेट नहीं कर सका।'
  }),
}

for (const language of Object.keys(classroomMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], classroomMessages[language])
}

const classroomManagementEnglish: Messages = {
  'classroom.manageClass': 'Manage',
  'classroom.manageDescription': 'Manage students, assigned material, and class deletion.',
  'classroom.manageStudents': 'Students',
  'classroom.manageStudentsDescription': 'Removing a student removes them from this class and its assignments.',
  'classroom.assignedMaterials': 'Assigned materials',
  'classroom.assignedMaterialsDescription': 'Removing an assignment also removes its class progress.',
  'classroom.noAssignedMaterials': 'No sets or material are assigned to this class.',
  'classroom.removeStudent': 'Remove student',
  'classroom.removeMaterial': 'Remove material',
  'classroom.deleteClass': 'Delete class',
  'classroom.deleteClassDescription': 'Permanently delete this class, its roster, assignments, and class-specific attempt history. Reusable source sets are preserved.',
  'classroom.removeStudentTitle': 'Remove this student?',
  'classroom.removeMaterialTitle': 'Remove this material?',
  'classroom.removeStudentConfirmation': 'Remove {name} from this class and revoke their assignment access?',
  'classroom.removeMaterialConfirmation': 'Remove {name} and its class-specific attempt history? The source set will remain in your library.',
  'classroom.deleteClassConfirmation': 'This permanently deletes {name}, its roster, assignments, and class-specific attempt history.',
  'classroom.typeClassName': 'Type “{name}” to confirm.',
  'classroom.manageItemNotFound': 'That classroom item no longer exists. Reload the page and try again.',
  'classroom.assignmentStatus.draft': 'Draft',
  'classroom.assignmentStatus.published': 'Published',
  'classroom.assignmentStatus.closed': 'Closed',
}

function classroomManagementCopy(overrides: Messages): Messages {
  return { ...classroomManagementEnglish, ...overrides }
}

const classroomManagementMessages: Record<AppLanguage, Messages> = {
  en: classroomManagementEnglish,
  es: classroomManagementCopy({
    'classroom.manageClass': 'Gestionar clase', 'classroom.manageDescription': 'Gestiona estudiantes, material asignado y la eliminación de la clase.', 'classroom.manageStudents': 'Estudiantes', 'classroom.manageStudentsDescription': 'Quitar a un estudiante revoca su acceso a la clase y a las tareas.', 'classroom.assignedMaterials': 'Materiales asignados', 'classroom.assignedMaterialsDescription': 'Quitar una tarea conserva el conjunto original, pero elimina los intentos de esta clase.', 'classroom.noAssignedMaterials': 'No hay conjuntos ni material asignado a esta clase.', 'classroom.removeStudent': 'Quitar estudiante', 'classroom.removeMaterial': 'Quitar material', 'classroom.deleteClass': 'Eliminar clase', 'classroom.deleteClassDescription': 'Elimina permanentemente la clase, la lista, las tareas y los intentos de la clase. Los conjuntos originales se conservan.', 'classroom.removeStudentTitle': '¿Quitar a este estudiante?', 'classroom.removeMaterialTitle': '¿Quitar este material?', 'classroom.removeStudentConfirmation': '¿Quitar a {name} de esta clase y revocar su acceso a las tareas?', 'classroom.removeMaterialConfirmation': '¿Quitar {name} y sus intentos de esta clase? El conjunto original seguirá en tu biblioteca.', 'classroom.deleteClassConfirmation': 'Esto elimina permanentemente {name}, su lista, sus tareas y los intentos de la clase.', 'classroom.typeClassName': 'Escribe “{name}” para confirmar.', 'classroom.manageItemNotFound': 'Ese elemento ya no existe. Recarga la página e inténtalo de nuevo.', 'classroom.assignmentStatus.draft': 'Borrador', 'classroom.assignmentStatus.published': 'Publicada', 'classroom.assignmentStatus.closed': 'Cerrada'
  }),
  fr: classroomManagementCopy({
    'classroom.manageClass': 'Gérer la classe', 'classroom.manageDescription': 'Gérez les élèves, le matériel attribué et la suppression de la classe.', 'classroom.manageStudents': 'Élèves', 'classroom.manageStudentsDescription': 'Retirer un élève révoque son accès à la classe et aux devoirs.', 'classroom.assignedMaterials': 'Ressources attribuées', 'classroom.assignedMaterialsDescription': 'Retirer un devoir conserve l’ensemble source, mais supprime les tentatives propres à la classe.', 'classroom.noAssignedMaterials': 'Aucun ensemble ou matériel n’est attribué à cette classe.', 'classroom.removeStudent': 'Retirer l’élève', 'classroom.removeMaterial': 'Retirer le matériel', 'classroom.deleteClass': 'Supprimer la classe', 'classroom.deleteClassDescription': 'Supprime définitivement la classe, ses élèves, ses devoirs et l’historique des tentatives. Les ensembles sources sont conservés.', 'classroom.removeStudentTitle': 'Retirer cet élève ?', 'classroom.removeMaterialTitle': 'Retirer ce matériel ?', 'classroom.removeStudentConfirmation': 'Retirer {name} de cette classe et révoquer son accès aux devoirs ?', 'classroom.removeMaterialConfirmation': 'Retirer {name} et l’historique de ses tentatives dans la classe ? L’ensemble source restera dans votre bibliothèque.', 'classroom.deleteClassConfirmation': 'Cette action supprime définitivement {name}, ses élèves, ses devoirs et l’historique des tentatives.', 'classroom.typeClassName': 'Saisissez « {name} » pour confirmer.', 'classroom.manageItemNotFound': 'Cet élément n’existe plus. Rechargez la page et réessayez.', 'classroom.assignmentStatus.draft': 'Brouillon', 'classroom.assignmentStatus.published': 'Publié', 'classroom.assignmentStatus.closed': 'Fermé'
  }),
  'zh-CN': classroomManagementCopy({
    'classroom.manageClass': '管理班级', 'classroom.manageDescription': '管理学生、已分配材料和班级删除。', 'classroom.manageStudents': '学生', 'classroom.manageStudentsDescription': '移除学生将撤销其班级和作业访问权限。', 'classroom.assignedMaterials': '已分配的材料', 'classroom.assignedMaterialsDescription': '移除作业会保留可重复使用的源卡片集，但会删除该班级的作答记录。', 'classroom.noAssignedMaterials': '此班级尚未分配卡片集或材料。', 'classroom.removeStudent': '移除学生', 'classroom.removeMaterial': '移除材料', 'classroom.deleteClass': '删除班级', 'classroom.deleteClassDescription': '永久删除此班级、学生名单、作业和班级作答记录。可重复使用的源卡片集会保留。', 'classroom.removeStudentTitle': '移除此学生？', 'classroom.removeMaterialTitle': '移除此材料？', 'classroom.removeStudentConfirmation': '将 {name} 移出此班级并撤销其作业访问权限？', 'classroom.removeMaterialConfirmation': '移除 {name} 及其班级作答记录？源卡片集仍会保留在资料库中。', 'classroom.deleteClassConfirmation': '这将永久删除 {name}、学生名单、作业和班级作答记录。', 'classroom.typeClassName': '输入“{name}”以确认。', 'classroom.manageItemNotFound': '该班级项目已不存在。请重新加载页面后重试。', 'classroom.assignmentStatus.draft': '草稿', 'classroom.assignmentStatus.published': '已发布', 'classroom.assignmentStatus.closed': '已关闭'
  }),
  hi: classroomManagementCopy({
    'classroom.manageClass': 'कक्षा प्रबंधित करें', 'classroom.manageDescription': 'विद्यार्थियों, सौंपे गए अध्ययन-सामग्री और कक्षा हटाने का प्रबंधन करें।', 'classroom.manageStudents': 'विद्यार्थी', 'classroom.manageStudentsDescription': 'विद्यार्थी को हटाने पर कक्षा और असाइनमेंट की पहुँच समाप्त हो जाती है।', 'classroom.assignedMaterials': 'सौंपी गई सामग्री', 'classroom.assignedMaterialsDescription': 'असाइनमेंट हटाने पर मूल सेट सुरक्षित रहता है, लेकिन कक्षा-विशिष्ट प्रयास हट जाते हैं।', 'classroom.noAssignedMaterials': 'इस कक्षा को कोई सेट या सामग्री नहीं सौंपी गई है।', 'classroom.removeStudent': 'विद्यार्थी हटाएँ', 'classroom.removeMaterial': 'सामग्री हटाएँ', 'classroom.deleteClass': 'कक्षा हटाएँ', 'classroom.deleteClassDescription': 'इस कक्षा, विद्यार्थियों, असाइनमेंट और कक्षा-विशिष्ट प्रयासों को स्थायी रूप से हटाएँ। मूल सेट सुरक्षित रहेंगे।', 'classroom.removeStudentTitle': 'इस विद्यार्थी को हटाएँ?', 'classroom.removeMaterialTitle': 'यह सामग्री हटाएँ?', 'classroom.removeStudentConfirmation': '{name} को कक्षा से हटाकर असाइनमेंट की पहुँच रद्द करें?', 'classroom.removeMaterialConfirmation': '{name} और उसके कक्षा-विशिष्ट प्रयास हटाएँ? मूल सेट लाइब्रेरी में रहेगा।', 'classroom.deleteClassConfirmation': 'यह {name}, उसके विद्यार्थी, असाइनमेंट और कक्षा-विशिष्ट प्रयास स्थायी रूप से हटा देगा।', 'classroom.typeClassName': 'पुष्टि के लिए “{name}” लिखें।', 'classroom.manageItemNotFound': 'वह कक्षा आइटम अब मौजूद नहीं है। पेज फिर लोड करके कोशिश करें।', 'classroom.assignmentStatus.draft': 'ड्राफ़्ट', 'classroom.assignmentStatus.published': 'प्रकाशित', 'classroom.assignmentStatus.closed': 'बंद'
  }),
}

for (const language of Object.keys(classroomManagementMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], classroomManagementMessages[language])
}

const classroomRefinementMessages: Record<AppLanguage, Messages> = {
  en: {
    'classroom.dashboardDescription': 'View your classes, invite students, and see progress.',
    'classroom.manageDescription': 'Update class information and manage the student roster.',
    'classroom.classInformation': 'Class information',
    'classroom.classInformationDescription': 'Update the name and details shown to students.',
    'classroom.saveClassChanges': 'Save changes',
    'classroom.classChangesSaved': 'Class information saved.',
  },
  es: {
    'classroom.dashboardDescription': 'View your classes, invite students, and see progress.',
    'classroom.manageDescription': 'Actualiza la información de la clase y gestiona la lista de estudiantes.',
    'classroom.classInformation': 'Información de la clase',
    'classroom.classInformationDescription': 'Actualiza el nombre y los datos que ven los estudiantes.',
    'classroom.saveClassChanges': 'Guardar cambios',
    'classroom.classChangesSaved': 'Información de la clase guardada.',
  },
  fr: {
    'classroom.dashboardDescription': 'View your classes, invite students, and see progress.',
    'classroom.manageDescription': 'Modifiez les informations de la classe et gérez la liste des élèves.',
    'classroom.classInformation': 'Informations de la classe',
    'classroom.classInformationDescription': 'Modifiez le nom et les informations affichées aux élèves.',
    'classroom.saveClassChanges': 'Enregistrer les modifications',
    'classroom.classChangesSaved': 'Informations de la classe enregistrées.',
  },
  'zh-CN': {
    'classroom.dashboardDescription': 'View your classes, invite students, and see progress.',
    'classroom.manageDescription': '更新班级信息并管理学生名单。',
    'classroom.classInformation': '班级信息',
    'classroom.classInformationDescription': '更新学生可见的名称和详细信息。',
    'classroom.saveClassChanges': '保存更改',
    'classroom.classChangesSaved': '班级信息已保存。',
  },
  hi: {
    'classroom.dashboardDescription': 'View your classes, invite students, and see progress.',
    'classroom.manageDescription': 'कक्षा की जानकारी अपडेट करें और विद्यार्थियों की सूची प्रबंधित करें।',
    'classroom.classInformation': 'कक्षा की जानकारी',
    'classroom.classInformationDescription': 'विद्यार्थियों को दिखने वाला नाम और विवरण अपडेट करें।',
    'classroom.saveClassChanges': 'बदलाव सहेजें',
    'classroom.classChangesSaved': 'कक्षा की जानकारी सहेजी गई।',
  },
}

for (const language of Object.keys(classroomRefinementMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], classroomRefinementMessages[language])
}

const classroomAssignmentMessages: Record<AppLanguage, Messages> = {
  en: {
    'classroom.assignSet': 'Assign Materials',
    'classroom.assign': 'Assign',
    'classroom.alreadyAssigned': 'Already assigned',
    'classroom.assignSetDescription': 'Choose a set or study guide to upload and assign to this class.',
    'classroom.chooseAssignment': 'Choose a set or study guide',
    'classroom.noAssignableItems': 'There are no items in this part of your library yet.',
    'classroom.cardCount': '{count} cards',
    'classroom.assignmentDesktopRequired': 'Assigning sets requires the Tracer app.',
    'classroom.localSetMissing': 'The selected set is no longer available.',
    'classroom.assignedSuccess': '{name} was assigned to {className}.',
    'classroom.backToHome': 'Back to home',
    'classroom.recentSets': 'Recent Sets',
    'classroom.recentSetsDescription': 'Sets and study guides assigned by your teacher appear here.',
    'classroom.noRecentSets': 'No sets have been assigned to this class yet.',
  },
  es: {
    'classroom.alreadyAssigned': 'Ya asignado',
    'classroom.assignSet': 'Asignar materiales', 'classroom.assign': 'Asignar', 'classroom.assignSetDescription': 'Elige un conjunto o una guía de estudio para subirla y asignarla a esta clase.', 'classroom.chooseAssignment': 'Elige un conjunto o una guía de estudio', 'classroom.noAssignableItems': 'Todavía no hay elementos en esta parte de tu biblioteca.', 'classroom.cardCount': '{count} tarjetas', 'classroom.assignmentDesktopRequired': 'Para asignar conjuntos se necesita la aplicación de escritorio de Tracer.', 'classroom.localSetMissing': 'El conjunto local seleccionado ya no está disponible.', 'classroom.assignedSuccess': 'Se asignó {name} a {className}.', 'classroom.backToHome': 'Volver al inicio', 'classroom.recentSets': 'Conjuntos recientes', 'classroom.recentSetsDescription': 'Aquí aparecen los conjuntos y guías de estudio que asigna tu profesor.', 'classroom.noRecentSets': 'Todavía no se asignaron conjuntos a esta clase.',
  },
  fr: {
    'classroom.alreadyAssigned': 'Déjà attribué',
    'classroom.assignSet': 'Attribuer des ressources', 'classroom.assign': 'Attribuer', 'classroom.assignSetDescription': 'Choisissez un ensemble ou un guide d’étude à téléverser et à attribuer à cette classe.', 'classroom.chooseAssignment': 'Choisir un ensemble ou un guide d’étude', 'classroom.noAssignableItems': 'Cette partie de votre bibliothèque est encore vide.', 'classroom.cardCount': '{count} cartes', 'classroom.assignmentDesktopRequired': 'L’attribution d’ensembles nécessite l’application de bureau Tracer.', 'classroom.localSetMissing': 'L’ensemble local sélectionné n’est plus disponible.', 'classroom.assignedSuccess': '{name} a été attribué à {className}.', 'classroom.backToHome': 'Retour à l’accueil', 'classroom.recentSets': 'Ensembles récents', 'classroom.recentSetsDescription': 'Les ensembles et guides d’étude attribués par votre enseignant apparaissent ici.', 'classroom.noRecentSets': 'Aucun ensemble n’a encore été attribué à cette classe.',
  },
  'zh-CN': {
    'classroom.alreadyAssigned': '已分配',
    'classroom.assignSet': '分配材料', 'classroom.assign': '分配', 'classroom.assignSetDescription': '选择卡片集或学习指南，上传并分配给此班级。', 'classroom.chooseAssignment': '选择卡片集或学习指南', 'classroom.noAssignableItems': '资料库的这一部分还没有内容。', 'classroom.cardCount': '{count} 张卡片', 'classroom.assignmentDesktopRequired': '分配卡片集需要 Tracer 桌面应用。', 'classroom.localSetMissing': '所选本地卡片集已不可用。', 'classroom.assignedSuccess': '已将 {name} 分配给 {className}。', 'classroom.backToHome': '返回首页', 'classroom.recentSets': '最近的卡片集', 'classroom.recentSetsDescription': '老师分配的卡片集和学习指南会显示在这里。', 'classroom.noRecentSets': '此班级尚未分配任何卡片集。',
  },
  hi: {
    'classroom.alreadyAssigned': 'पहले से असाइन किया गया',
    'classroom.assignSet': 'सामग्री असाइन करें', 'classroom.assign': 'असाइन करें', 'classroom.assignSetDescription': 'इस कक्षा में अपलोड और असाइन करने के लिए कोई सेट या अध्ययन गाइड चुनें।', 'classroom.chooseAssignment': 'सेट या अध्ययन गाइड चुनें', 'classroom.noAssignableItems': 'आपकी लाइब्रेरी के इस हिस्से में अभी कोई आइटम नहीं है।', 'classroom.cardCount': '{count} कार्ड', 'classroom.assignmentDesktopRequired': 'सेट असाइन करने के लिए Tracer डेस्कटॉप ऐप आवश्यक है।', 'classroom.localSetMissing': 'चुना गया स्थानीय सेट अब उपलब्ध नहीं है।', 'classroom.assignedSuccess': '{name} को {className} में असाइन किया गया।', 'classroom.backToHome': 'होम पर वापस जाएँ', 'classroom.recentSets': 'हाल के सेट', 'classroom.recentSetsDescription': 'आपके शिक्षक द्वारा असाइन किए गए सेट और अध्ययन गाइड यहाँ दिखाई देते हैं।', 'classroom.noRecentSets': 'इस कक्षा को अभी कोई सेट असाइन नहीं किया गया है।',
  },
}

for (const language of Object.keys(classroomAssignmentMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], classroomAssignmentMessages[language])
}

const classroomProgressMessages: Record<AppLanguage, Messages> = {
  en: { 'classroom.meanAccuracy': 'Average accuracy', 'classroom.scoreSpread': 'Score range', 'classroom.participation': 'Completed sessions', 'classroom.completedAssignments': 'Sets completed', 'classroom.bestScore': 'Best score', 'classroom.points': '{count} pts', 'classroom.testMode': 'Test', 'classroom.noActivity': 'Completed student sessions will appear here.' },
  es: { 'classroom.meanAccuracy': 'Precisión media', 'classroom.scoreSpread': 'Rango de puntuación', 'classroom.participation': 'Sesiones completadas', 'classroom.completedAssignments': 'Conjuntos completados', 'classroom.bestScore': 'Mejor puntuación', 'classroom.points': '{count} ptos.', 'classroom.testMode': 'Prueba', 'classroom.noActivity': 'Las sesiones completadas aparecerán aquí.' },
  fr: { 'classroom.meanAccuracy': 'Précision moyenne', 'classroom.scoreSpread': 'Étendue des scores', 'classroom.participation': 'Sessions terminées', 'classroom.completedAssignments': 'Ensembles terminés', 'classroom.bestScore': 'Meilleur score', 'classroom.points': '{count} pts', 'classroom.testMode': 'Test', 'classroom.noActivity': 'Les sessions terminées apparaîtront ici.' },
  'zh-CN': { 'classroom.meanAccuracy': '平均准确率', 'classroom.scoreSpread': '分数范围', 'classroom.participation': '已完成学习', 'classroom.completedAssignments': '已完成卡片集', 'classroom.bestScore': '最高分', 'classroom.points': '{count} 分', 'classroom.testMode': '测试', 'classroom.noActivity': '学生完成的学习记录会显示在这里。' },
  hi: { 'classroom.meanAccuracy': 'औसत सटीकता', 'classroom.scoreSpread': 'स्कोर विस्तार', 'classroom.participation': 'पूरे किए सत्र', 'classroom.completedAssignments': 'पूरे किए सेट', 'classroom.bestScore': 'सर्वश्रेष्ठ स्कोर', 'classroom.points': '{count} अंक', 'classroom.testMode': 'टेस्ट', 'classroom.noActivity': 'विद्यार्थियों के पूरे किए सत्र यहाँ दिखेंगे।' },
}

for (const language of Object.keys(classroomProgressMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], classroomProgressMessages[language])
}

const matchLeaderboardMessages: Record<AppLanguage, Messages> = {
  en: { 'matchLeaderboard.title': 'Leaderboard', 'matchLeaderboard.description': 'Fastest completed times', 'matchLeaderboard.loading': 'Loading leaderboard…', 'matchLeaderboard.empty': 'Be the first student on the leaderboard.', 'matchLeaderboard.unavailable': 'The leaderboard is unavailable right now.' },
  es: { 'matchLeaderboard.title': 'Clasificación', 'matchLeaderboard.description': 'Tiempos completados más rápidos', 'matchLeaderboard.loading': 'Cargando clasificación…', 'matchLeaderboard.empty': 'Sé el primer estudiante en la clasificación.', 'matchLeaderboard.unavailable': 'La clasificación no está disponible ahora.' },
  fr: { 'matchLeaderboard.title': 'Classement', 'matchLeaderboard.description': 'Temps terminés les plus rapides', 'matchLeaderboard.loading': 'Chargement du classement…', 'matchLeaderboard.empty': 'Soyez le premier élève du classement.', 'matchLeaderboard.unavailable': 'Le classement est indisponible pour le moment.' },
  'zh-CN': { 'matchLeaderboard.title': '排行榜', 'matchLeaderboard.description': '最快完成时间', 'matchLeaderboard.loading': '正在加载排行榜…', 'matchLeaderboard.empty': '成为排行榜上的第一位学生。', 'matchLeaderboard.unavailable': '排行榜暂时不可用。' },
  hi: { 'matchLeaderboard.title': 'लीडरबोर्ड', 'matchLeaderboard.description': 'सबसे तेज़ पूरे किए गए समय', 'matchLeaderboard.loading': 'लीडरबोर्ड लोड हो रहा है…', 'matchLeaderboard.empty': 'लीडरबोर्ड पर पहले विद्यार्थी बनें।', 'matchLeaderboard.unavailable': 'लीडरबोर्ड अभी उपलब्ध नहीं है।' },
}

for (const language of Object.keys(matchLeaderboardMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], matchLeaderboardMessages[language])
}

for (const locale of Object.keys(messageTargets) as AppLanguage[]) {
  Object.assign(messageTargets[locale], publicSetMessages.en, publicSetMessages[locale])
}

const smartReviewTranslations: Record<string, [string, string]> = {
  "es": [
    "Repetición espaciada",
    "Usa la repetición espaciada de forma predeterminada en todos los conjuntos de tarjetas. Cada conjunto puede cambiar este ajuste."
  ],
  "fr": [
    "Répétition espacée",
    "Utilisez par défaut la répétition espacée pour tous les jeux de cartes. Chaque jeu peut modifier ce réglage."
  ],
  "zh-CN": [
    "间隔复习",
    "默认对所有闪卡集使用间隔复习。每个卡片集可以单独更改此设置。"
  ],
  "hi": [
    "अंतराल पर पुनरावृत्ति",
    "सभी फ़्लैशकार्ड सेट के लिए डिफ़ॉल्ट रूप से अंतराल पर पुनरावृत्ति करें। हर सेट में यह सेटिंग अलग से बदली जा सकती है।"
  ],
}
for (const [locale, [title, description]] of Object.entries(smartReviewTranslations)) {
  Object.assign(messageTargets[locale as AppLanguage], { 'settings.smartReview': title, 'settings.smartReviewDescription': description })
}

const reviewReadyTranslations: Record<string, string[]> = {
  "es": [
    "Repasar ahora",
    "Listo ahora",
    "Nada listo",
    "Siguiente"
  ],
  "fr": [
    "Réviser maintenant",
    "Prêt maintenant",
    "Rien de prêt",
    "Suivant"
  ],
  "zh-CN": [
    "立即复习",
    "现在可复习",
    "暂无可复习内容",
    "下一次"
  ],
  "hi": [
    "अभी दोहराएँ",
    "अभी तैयार",
    "कुछ भी तैयार नहीं",
    "अगला"
  ],
}
for (const [locale, labels] of Object.entries(reviewReadyTranslations)) {
  for (const [index, key] of ['set.reviewReady', 'set.reviewReadyNow', 'set.nothingReady', 'set.nextReview'].entries()) messageTargets[locale as AppLanguage][key] = labels[index]!
}

const accountDeletionMessages: Record<AppLanguage, Messages> = {
  en: {
    'settings.deleteAccount': 'Delete account',
    'settings.deleteAccountDescription': 'Permanently deletes your account and Tracer data. Published sets stay available with the author shown as <unknown>.',
    'settings.deleteAccountConfirm': 'Type DELETE to confirm.',
    'settings.deleteAccountError': 'Failed to delete account',
  },
  es: {
    'settings.deleteAccount': 'Eliminar cuenta',
    'settings.deleteAccountDescription': 'Elimina permanentemente tu cuenta y tus datos de Tracer. Los conjuntos publicados seguirán disponibles con <unknown> como autor.',
    'settings.deleteAccountConfirm': 'Escribe DELETE para confirmar.',
    'settings.deleteAccountError': 'No se pudo eliminar la cuenta',
  },
  fr: {
    'settings.deleteAccount': 'Supprimer le compte',
    'settings.deleteAccountDescription': 'Supprime définitivement votre compte et vos données Tracer. Les ensembles publiés restent accessibles avec la mention <unknown> comme auteur.',
    'settings.deleteAccountConfirm': 'Saisissez DELETE pour confirmer.',
    'settings.deleteAccountError': 'Impossible de supprimer le compte',
  },
  'zh-CN': {
    'settings.deleteAccount': '删除账户',
    'settings.deleteAccountDescription': '永久删除你的帐户和 Tracer 数据。已发布的卡片集仍可访问，作者将显示为 <unknown>。',
    'settings.deleteAccountConfirm': '输入 DELETE 以确认。',
    'settings.deleteAccountError': '无法删除账户',
  },
  hi: {
    'settings.deleteAccount': 'खाता हटाएँ',
    'settings.deleteAccountDescription': 'आपका खाता और Tracer डेटा हमेशा के लिए मिट जाएँगे। प्रकाशित सेट उपलब्ध रहेंगे और लेखक का नाम <unknown> दिखेगा।',
    'settings.deleteAccountConfirm': 'पुष्टि करने के लिए DELETE लिखें।',
    'settings.deleteAccountError': 'खाता हटाया नहीं जा सका',
  },
}

for (const language of Object.keys(accountDeletionMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], accountDeletionMessages[language])
}


const captchaMessages: Record<AppLanguage, Messages> = {
  en: {
    'auth.errorCaptcha': 'Complete the security check and try again.',
    'auth.captchaUnauthorizedHost': 'The security check is not configured for this address (110200). Contact Tracer support.',
    'auth.captchaPending': 'Waiting for the security check…',
    'auth.captchaUnavailable': 'The security check could not load or finish. Check your connection or allow challenges.cloudflare.com, then retry.',
    'auth.captchaRejected': 'The security check was rejected. Wait for a new check to finish, then try again.',
    'auth.errorRequestRateLimit': 'Too many attempts. Wait a few minutes and try again.',
    'auth.errorMissingCredentials': 'Enter your email or handle and password.',
  },
  es: { 'auth.errorCaptcha': 'Completa la verificación de seguridad e inténtalo de nuevo.' },
  fr: { 'auth.errorCaptcha': 'Effectuez la vérification de sécurité et réessayez.' },
  'zh-CN': { 'auth.errorCaptcha': '请完成安全验证后重试。' },
  hi: { 'auth.errorCaptcha': 'सुरक्षा जाँच पूरी करके फिर से कोशिश करें।' },
}

const ageConfirmationMessages: Partial<Record<AppLanguage, Messages>> = {
  es: { 'auth.ageConfirmation': 'Confirmo que tengo al menos 13 años.', 'auth.errorAge': 'Tracer está destinado a personas de 13 años o más.' },
  fr: { 'auth.ageConfirmation': 'Je confirme avoir au moins 13 ans.', 'auth.errorAge': 'Tracer est destiné aux personnes âgées de 13 ans et plus.' },
  'zh-CN': { 'auth.ageConfirmation': '我确认自己已年满 13 周岁。', 'auth.errorAge': 'Tracer 仅供年满 13 周岁的人使用。' },
  hi: { 'auth.ageConfirmation': 'मैं पुष्टि करता/करती हूँ कि मेरी उम्र कम से कम 13 वर्ष है।', 'auth.errorAge': 'Tracer केवल 13 वर्ष या उससे अधिक उम्र के लोगों के लिए है।' },
}

for (const [language, translations] of Object.entries(ageConfirmationMessages)) {
  Object.assign(messageTargets[language as AppLanguage], translations)
}

for (const language of Object.keys(captchaMessages) as AppLanguage[]) {
  Object.assign(messageTargets[language], captchaMessages[language])
}

const recallLabels: Record<AppLanguage, string[]> = {
  en: ['Rate your recall', '1 = Missed completely · 5 = Mastered', 'Missed', 'Hard', 'Okay', 'Easy', 'Mastered'],
  es: ['Valora tu recuerdo', '1 = No lo recordé · 5 = Dominado', 'Olvidado', 'Difícil', 'Regular', 'Fácil', 'Dominado'],
  fr: ['Évaluez votre rappel', '1 = Tout oublié · 5 = Maîtrisé', 'Oublié', 'Difficile', 'Moyen', 'Facile', 'Maîtrisé'],
  'zh-CN': ['评价记忆程度', '1 = 完全忘记 · 5 = 完全掌握', '忘记', '困难', '一般', '简单', '掌握'],
  hi: ['याद करने का आकलन', '1 = बिल्कुल याद नहीं · 5 = पूरी तरह याद', 'भूला', 'कठिन', 'ठीक', 'आसान', 'महारत'],
}
for (const language of Object.keys(recallLabels) as AppLanguage[]) {
  const [group, hint, ...grades] = recallLabels[language]
  Object.assign(messageTargets[language], {
    'set.recallRating': group, 'set.recallHint': hint,
    ...Object.fromEntries(grades.map((label, index) => [`set.recallGrade${index + 1}`, label])),
  })
}

for (const target of Object.values(messageTargets)) {
  target['set.gettingBetter'] ??= en['set.gettingBetter']
  target['settings.smartReview'] ??= en['settings.smartReview']
  target['settings.smartReviewDescription'] ??= en['settings.smartReviewDescription']
}

const aiSettingsLabels: Record<AppLanguage, [string, string]> = {
  en: ['Configure', 'Allowance unavailable. Open Configure for details.'],
  es: ['Configurar', 'Cupo no disponible. Abre Configurar para ver detalles.'],
  fr: ['Configurer', 'Quota indisponible. Ouvrez Configurer pour plus de détails.'],
  'zh-CN': ['配置', '额度不可用。打开配置以查看详情。'],
  hi: ['कॉन्फ़िगर करें', 'सीमा उपलब्ध नहीं है। विवरण के लिए कॉन्फ़िगर करें खोलें।'],
}
for (const language of Object.keys(aiSettingsLabels) as AppLanguage[]) {
  const [configure, unavailable] = aiSettingsLabels[language]
  Object.assign(messageTargets[language], { 'ai.configure': configure, 'ai.allowanceUnavailable': unavailable })
}

const aiUiCopy: Record<AppLanguage, string[]> = {
  "en": [
    "Built-in AI",
    "My API keys",
    "Temporarily unavailable.",
    "Monthly allowance",
    "AI service",
    "Other settings",
    "Refresh allowance",
    "Checking\u2026",
    "Loading AI settings\u2026",
    "Using your own models and API keys."
  ],
  "es": [
    "IA integrada",
    "Mis claves API",
    "No disponible temporalmente.",
    "Cupo mensual",
    "Servicio de IA",
    "Otros ajustes",
    "Actualizar cupo",
    "Comprobando\u2026",
    "Cargando ajustes de IA\u2026",
    "Usando tus propios modelos y claves API."
  ],
  "fr": [
    "IA int\u00e9gr\u00e9e",
    "Mes cl\u00e9s API",
    "Temporairement indisponible.",
    "Quota mensuel",
    "Service IA",
    "Autres param\u00e8tres",
    "Actualiser le quota",
    "V\u00e9rification\u2026",
    "Chargement des param\u00e8tres IA\u2026",
    "Utilisation de vos mod\u00e8les et cl\u00e9s API."
  ],
  "zh-CN": [
    "\u5185\u7f6e AI",
    "\u6211\u7684 API \u5bc6\u94a5",
    "\u6682\u65f6\u4e0d\u53ef\u7528\u3002",
    "\u6bcf\u6708\u989d\u5ea6",
    "AI \u670d\u52a1",
    "\u5176\u4ed6\u8bbe\u7f6e",
    "\u5237\u65b0\u989d\u5ea6",
    "\u6b63\u5728\u68c0\u67e5\u2026",
    "\u6b63\u5728\u52a0\u8f7d AI \u8bbe\u7f6e\u2026",
    "\u6b63\u5728\u4f7f\u7528\u60a8\u81ea\u5df1\u7684\u6a21\u578b\u548c API \u5bc6\u94a5\u3002"
  ],
  "hi": [
    "\u092c\u093f\u0932\u094d\u091f-\u0907\u0928 AI",
    "\u092e\u0947\u0930\u0940 API \u0915\u0941\u0902\u091c\u093f\u092f\u093e\u0901",
    "\u0905\u0938\u094d\u0925\u093e\u092f\u0940 \u0930\u0942\u092a \u0938\u0947 \u0905\u0928\u0941\u092a\u0932\u092c\u094d\u0927\u0964",
    "\u092e\u093e\u0938\u093f\u0915 \u0938\u0940\u092e\u093e",
    "AI \u0938\u0947\u0935\u093e",
    "\u0905\u0928\u094d\u092f \u0938\u0947\u091f\u093f\u0902\u0917\u094d\u0938",
    "\u0938\u0940\u092e\u093e \u0930\u0940\u092b\u093c\u094d\u0930\u0947\u0936 \u0915\u0930\u0947\u0902",
    "\u091c\u093e\u0901\u091a \u0939\u094b \u0930\u0939\u0940 \u0939\u0948\u2026",
    "AI \u0938\u0947\u091f\u093f\u0902\u0917\u094d\u0938 \u0932\u094b\u0921 \u0939\u094b \u0930\u0939\u0940 \u0939\u0948\u0902\u2026",
    "\u0906\u092a\u0915\u0947 \u092e\u0949\u0921\u0932 \u0914\u0930 API \u0915\u0941\u0902\u091c\u093f\u092f\u093e\u0901 \u0909\u092a\u092f\u094b\u0917 \u0939\u094b \u0930\u0939\u0940 \u0939\u0948\u0902\u0964"
  ],
}
const aiUiKeys = ["builtin", "myKeys", "temporarilyUnavailable", "monthlyAllowance", "service", "otherSettings", "refresh", "checking", "loading", "usingOwn"]
for (const language of Object.keys(aiUiCopy) as AppLanguage[]) {
  aiUiKeys.forEach((key, index) => { messageTargets[language][`ai.${key}`] = aiUiCopy[language][index] })
}

const aiExtraCopy: Record<AppLanguage, string[]> = {"en": ["65 shared AI actions each month for chat, generation, Fact Check, and optional AI grading. No API keys needed.", "Local grading and file scanning use no AI actions. Internal retries count as part of one action.", "Monthly allowance used \u00b7 resets {date} UTC.", "{remaining} of {limit} actions left \u00b7 resets {date} UTC.", "Built-in AI setup incomplete.", "Checking allowance\u2026", "65 AI actions per month. No API keys needed.", "Unavailable", "Could not save the AI service choice. Try again.", "Could not load the AI service choice."], "es": ["65 acciones de IA al mes para chat, generaci\u00f3n, verificaci\u00f3n y evaluaci\u00f3n opcional. No necesitas claves API.", "La evaluaci\u00f3n local y el escaneo no consumen acciones. Los reintentos cuentan como una acci\u00f3n.", "Cupo agotado \u00b7 se restablece el {date} UTC.", "Quedan {remaining} de {limit} \u00b7 se restablece el {date} UTC.", "Configuraci\u00f3n de IA integrada incompleta.", "Comprobando cupo\u2026", "65 acciones al mes. No necesitas claves API.", "No disponible", "No se pudo guardar la selecci\u00f3n. Int\u00e9ntalo de nuevo.", "No se pudo cargar la selecci\u00f3n."], "fr": ["65 actions IA par mois pour le chat, la g\u00e9n\u00e9ration, la v\u00e9rification et l\u2019\u00e9valuation facultative. Aucune cl\u00e9 API n\u00e9cessaire.", "L\u2019\u00e9valuation locale et le scan ne consomment aucune action. Les tentatives comptent pour une seule action.", "Quota \u00e9puis\u00e9 \u00b7 renouvellement le {date} UTC.", "{remaining} sur {limit} restantes \u00b7 renouvellement le {date} UTC.", "Configuration de l\u2019IA int\u00e9gr\u00e9e incompl\u00e8te.", "V\u00e9rification du quota\u2026", "65 actions par mois. Aucune cl\u00e9 API n\u00e9cessaire.", "Indisponible", "Impossible d\u2019enregistrer le choix. R\u00e9essayez.", "Impossible de charger le choix."], "zh-CN": ["\u6bcf\u6708 65 \u6b21\u5171\u4eab AI \u64cd\u4f5c\uff0c\u53ef\u7528\u4e8e\u804a\u5929\u3001\u751f\u6210\u3001\u4e8b\u5b9e\u6838\u67e5\u548c\u53ef\u9009\u8bc4\u5206\uff0c\u65e0\u9700 API \u5bc6\u94a5\u3002", "\u672c\u5730\u8bc4\u5206\u548c\u6587\u4ef6\u626b\u63cf\u4e0d\u6d88\u8017\u6b21\u6570\uff0c\u5185\u90e8\u91cd\u8bd5\u8ba1\u4e3a\u4e00\u6b21\u64cd\u4f5c\u3002", "\u672c\u6708\u989d\u5ea6\u5df2\u7528\u5b8c \u00b7 {date} UTC \u91cd\u7f6e\u3002", "\u5269\u4f59 {remaining} / {limit} \u6b21 \u00b7 {date} UTC \u91cd\u7f6e\u3002", "\u5185\u7f6e AI \u8bbe\u7f6e\u5c1a\u672a\u5b8c\u6210\u3002", "\u6b63\u5728\u68c0\u67e5\u989d\u5ea6\u2026", "\u6bcf\u6708 65 \u6b21 AI \u64cd\u4f5c\uff0c\u65e0\u9700 API \u5bc6\u94a5\u3002", "\u4e0d\u53ef\u7528", "\u65e0\u6cd5\u4fdd\u5b58\u9009\u62e9\uff0c\u8bf7\u91cd\u8bd5\u3002", "\u65e0\u6cd5\u52a0\u8f7d\u9009\u62e9\u3002"], "hi": ["\u091a\u0948\u091f, \u091c\u0928\u0930\u0947\u0936\u0928, \u0924\u0925\u094d\u092f \u091c\u093e\u0901\u091a \u0914\u0930 \u0935\u0948\u0915\u0932\u094d\u092a\u093f\u0915 \u092e\u0942\u0932\u094d\u092f\u093e\u0902\u0915\u0928 \u0915\u0947 \u0932\u093f\u090f \u0939\u0930 \u092e\u0939\u0940\u0928\u0947 65 AI \u0915\u094d\u0930\u093f\u092f\u093e\u090f\u0901\u0964 API \u0915\u0941\u0902\u091c\u0940 \u0915\u0940 \u0906\u0935\u0936\u094d\u092f\u0915\u0924\u093e \u0928\u0939\u0940\u0902\u0964", "\u0938\u094d\u0925\u093e\u0928\u0940\u092f \u092e\u0942\u0932\u094d\u092f\u093e\u0902\u0915\u0928 \u0914\u0930 \u0938\u094d\u0915\u0948\u0928\u093f\u0902\u0917 \u0928\u093f\u0903\u0936\u0941\u0932\u094d\u0915 \u0939\u0948\u0902\u0964 \u0906\u0902\u0924\u0930\u093f\u0915 \u092a\u0941\u0928\u0903 \u092a\u094d\u0930\u092f\u093e\u0938 \u090f\u0915 \u0915\u094d\u0930\u093f\u092f\u093e \u092e\u0947\u0902 \u0917\u093f\u0928\u0947 \u091c\u093e\u0924\u0947 \u0939\u0948\u0902\u0964", "\u092e\u093e\u0938\u093f\u0915 \u0938\u0940\u092e\u093e \u0938\u092e\u093e\u092a\u094d\u0924 \u00b7 {date} UTC \u0915\u094b \u0930\u0940\u0938\u0947\u091f\u0964", "{limit} \u092e\u0947\u0902 \u0938\u0947 {remaining} \u0936\u0947\u0937 \u00b7 {date} UTC \u0915\u094b \u0930\u0940\u0938\u0947\u091f\u0964", "\u092c\u093f\u0932\u094d\u091f-\u0907\u0928 AI \u0938\u0947\u091f\u0905\u092a \u0905\u0927\u0942\u0930\u093e \u0939\u0948\u0964", "\u0938\u0940\u092e\u093e \u091c\u093e\u0901\u091a\u0940 \u091c\u093e \u0930\u0939\u0940 \u0939\u0948\u2026", "\u092e\u0939\u0940\u0928\u0947 \u092e\u0947\u0902 65 AI \u0915\u094d\u0930\u093f\u092f\u093e\u090f\u0901\u0964 API \u0915\u0941\u0902\u091c\u0940 \u0906\u0935\u0936\u094d\u092f\u0915 \u0928\u0939\u0940\u0902\u0964", "\u0905\u0928\u0941\u092a\u0932\u092c\u094d\u0927", "\u091a\u092f\u0928 \u0938\u0939\u0947\u091c\u093e \u0928\u0939\u0940\u0902 \u091c\u093e \u0938\u0915\u093e\u0964 \u092b\u093f\u0930 \u092a\u094d\u0930\u092f\u093e\u0938 \u0915\u0930\u0947\u0902\u0964", "\u091a\u092f\u0928 \u0932\u094b\u0921 \u0928\u0939\u0940\u0902 \u0939\u094b \u0938\u0915\u093e\u0964"],}
const aiExtraKeys = ["description", "localDescription", "used", "remaining", "setupIncomplete", "checkingAllowance", "noKeys", "unavailable", "saveFailed", "loadFailed"]
for (const language of Object.keys(aiExtraCopy) as AppLanguage[]) {
  aiExtraKeys.forEach((key, index) => { messageTargets[language][`ai.${key}`] = aiExtraCopy[language][index] })
}

const sidebarLabels: Record<AppLanguage, string[]> = {"en": ["Library", "Classes", "Request a set", "Dashboard", "Insights", "Public sets", "Open navigation", "Study navigation"], "es": ["Biblioteca", "Clases", "Solicitar un conjunto", "Panel", "Estad\u00edsticas", "Conjuntos p\u00fablicos", "Abrir navegaci\u00f3n", "Navegaci\u00f3n de estudio"], "fr": ["Biblioth\u00e8que", "Classes", "Demander un ensemble", "Tableau de bord", "Statistiques", "Ensembles publics", "Ouvrir la navigation", "Navigation d\u2019\u00e9tude"], "zh-CN": ["\u8d44\u6599\u5e93", "\u73ed\u7ea7", "\u8bf7\u6c42\u5361\u7247\u96c6", "\u4eea\u8868\u677f", "\u5b66\u4e60\u5206\u6790", "\u516c\u5f00\u5361\u7247\u96c6", "\u6253\u5f00\u5bfc\u822a", "\u5b66\u4e60\u5bfc\u822a"], "hi": ["\u0932\u093e\u0907\u092c\u094d\u0930\u0947\u0930\u0940", "\u0915\u0915\u094d\u0937\u093e\u090f\u0901", "\u0938\u0947\u091f \u0915\u093e \u0905\u0928\u0941\u0930\u094b\u0927 \u0915\u0930\u0947\u0902", "\u0921\u0948\u0936\u092c\u094b\u0930\u094d\u0921", "\u0905\u0902\u0924\u0930\u094d\u0926\u0943\u0937\u094d\u091f\u093f", "\u0938\u093e\u0930\u094d\u0935\u091c\u0928\u093f\u0915 \u0938\u0947\u091f", "\u0928\u0947\u0935\u093f\u0917\u0947\u0936\u0928 \u0916\u094b\u0932\u0947\u0902", "\u0905\u0927\u094d\u092f\u092f\u0928 \u0928\u0947\u0935\u093f\u0917\u0947\u0936\u0928"],}
const sidebarKeys = ["library", "classes", "requestSet", "dashboard", "insights", "publicSets", "openNavigation", "studyNavigation"]
for (const language of Object.keys(sidebarLabels) as AppLanguage[]) sidebarKeys.forEach((key, index) => { messageTargets[language][`nav.${key}`] = sidebarLabels[language][index] })

// Fill untranslated entries from English so every locale has a complete catalog.
for (const target of Object.values(messageTargets)) {
  for (const [key, value] of Object.entries(en)) target[key] ??= value
}

export const messages: Record<AppLanguage, Messages> = messageTargets
