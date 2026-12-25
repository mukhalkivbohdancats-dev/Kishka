// =====================================================================
// SCP: Laboratory — світ лабораторії. Один файл і для гри (браузер / WebView), і для сервера (Node): так сервер перевіряє дії гравців
// за тими самими правилами, за якими гру будує клієнт (двері, кнопки, куди можна телепортуватись).
//
// Лабораторія містить рівно 100 000 об'єктів SCP (SCP-00001 ... SCP-100000), кожен у власній камері зі скляним вікном і дверима.
// Нічого не зберігається: усе обчислюється з номера (детермінований генератор), тому 100 000 камер займають кілька кілобайтів коду.
//
//   10 рівнів (поверхів) x 50 рядів блоків x 10 секторів x 10 модулів x 2 камери (по обидва боки коридору) = 10 000 камер на рівень.
//   Номер n -> (рівень, ряд, сектор, модуль, бік) і назад: cellOf(n), numberAt(...). Між секторами — вузли (хаби): широкі проспекти з
//   терміналом «Індекс SCP» (телепорт до будь-якого номера), ліфтами між рівнями й воротами в коридори секторів.
//
// ДВЕРІ: у кожної камери є двері (id «c<номер>»), у кожного коридору — ворота на обох кінцях (id «g<рівень>.<ряд>.<сектор>.<0|1>»).
// Поруч на стіні — ЗЕЛЕНА КНОПКА: натиснули — двері відкрились, натиснули ще — закрились. Стан дверей спільний для всіх гравців (сервер).
//
// Координати: 1 стад ~ 0.35 м. Висота поверху H = 14. Початок координат (0,0) — центр вестибюля на рівні 0 (там з'являються гравці).
// =====================================================================
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.ScpWorld = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var C = {
        LEVELS: 10, ROWS: 50, SECTORS: 10, MODULES: 10, CELLS_PER_LEVEL: 10000, TOTAL: 100000,
        H: 14,                 // висота приміщення (від підлоги до стелі)
        LEVEL_PITCH: 40,       // відстань по вертикалі між поверхами
        T: 1.5,                // товщина стін між камерою й коридором
        W: 2,                  // товщина стін між камерами
        MODULE_W: 34,          // ширина модуля (стіна 2 + камера 32)
        CELL_D: 30,            // глибина камери (разом із фронтальною стіною)
        CORR_W: 14,            // ширина коридору
        HUB_W: 30,             // ширина вузла (проспекту між секторами)
        ROW_PITCH: 76,         // крок рядів по z
        SECTOR_W: 342,         // довжина сектора по x (10 модулів + кінцева стіна)
        DOOR_W: 6, DOOR_H: 9,  // двері камери
        GATE_W: 14, GATE_H: 10,// ворота коридору
        WIN_W: 12, WIN_Y0: 2.5, WIN_Y1: 8, // вікно камери
        REF_ROW: 25,           // ряд, у якому знаходиться вестибюль (початок координат)
        HUB_PERIOD: 372        // 30 + 342
    };
    C.CORR_Z0 = 30;            // коридор: від zs+30 до zs+44
    C.SOUTH_Z0 = 44;           // південні камери: від zs+44

    var CLASSES = ['Safe', 'Euclid', 'Keter', 'Thaumiel', 'Apollyon'];

    // ---------------------------------------------------------------- геометрія розкладки
    function pad(n) { var s = String(n); while (s.length < 5) s = '0' + s; return s; }
    function levelY(L) { return L * C.LEVEL_PITCH; }
    function hubStart(h) { return -C.HUB_W / 2 + h * C.HUB_PERIOD; }
    function sectorStart(s) { return hubStart(s) + C.HUB_W; }
    function rowStart(r) { return (r - C.REF_ROW) * C.ROW_PITCH - 37; }       // у ряду REF_ROW коридор проходить через z = 0
    function corridorZ(r) { return rowStart(r) + C.CORR_Z0 + C.CORR_W / 2; }
    var X_MIN = hubStart(0), X_MAX = hubStart(C.SECTORS) + C.HUB_W;
    var Z_MIN = rowStart(0), Z_MAX = rowStart(C.ROWS - 1) + C.ROW_PITCH;

    // номер SCP (1..100000) -> положення в лабораторії
    function cellOf(n) {
        n = Math.floor(Number(n));
        if (!(n >= 1 && n <= C.TOTAL)) return null;
        var k = n - 1;
        var L = Math.floor(k / C.CELLS_PER_LEVEL); k -= L * C.CELLS_PER_LEVEL;
        var r = Math.floor(k / 200); k -= r * 200;
        var mod = Math.floor(k / 2), side = k - mod * 2;                // side 0 — північний бік коридору, 1 — південний
        var s = Math.floor(mod / C.MODULES), m = mod - s * C.MODULES;
        var xm = sectorStart(s) + m * C.MODULE_W;                       // початок модуля (ліва стіна 2 стади)
        var cx = xm + C.W + (C.MODULE_W - C.W) / 2;                     // центр камери по x
        var zs = rowStart(r);
        var d = {
            n: n, L: L, r: r, s: s, m: m, side: side, y: levelY(L),
            xm: xm, cx: cx, zs: zs,
            // внутрішність камери
            ix0: xm + C.W, ix1: xm + C.MODULE_W,
            iz0: side === 0 ? zs + C.T : zs + C.SOUTH_Z0 + C.T,
            iz1: side === 0 ? zs + C.CELL_D - C.T : zs + C.SOUTH_Z0 + C.CELL_D - C.T,
            wallZ: side === 0 ? zs + C.CELL_D : zs + C.SOUTH_Z0,         // площина стіни з боку коридору
            dir: side === 0 ? 1 : -1                                    // куди дивиться вихід у коридор (+z для північних)
        };
        d.cz = (d.iz0 + d.iz1) / 2;
        d.doorX = cx - 8;                                               // центр дверей по x
        d.winX = cx + 7;                                                // центр вікна по x
        d.id = 'c' + n;
        return d;
    }
    function numberAt(L, r, s, m, side) {
        return L * C.CELLS_PER_LEVEL + r * 200 + (s * C.MODULES + m) * 2 + side + 1;
    }

    // Двері камери: центр отвору на підлозі, кнопки з обох боків стіни (коридор і камера)
    function cellDoor(n) {
        var c = cellOf(n); if (!c) return null;
        var face = c.wallZ + (c.side === 0 ? C.T : -C.T) * 0;          // зовнішня грань стіни — у площині wallZ з боку коридору
        var bx = c.doorX + 5;                                          // кнопка праворуч від дверей (з боку коридору)
        return {
            id: c.id, kind: 'cell', n: n, L: c.L, y: c.y,
            axis: 'x',                                                // панель займає ширину по x, рухається по y
            x: c.doorX, z: c.side === 0 ? c.wallZ - C.T / 2 : c.wallZ + C.T / 2, w: C.DOOR_W, h: C.DOOR_H, th: 0.8,
            buttons: [
                { x: bx, y: c.y + 4.2, z: c.side === 0 ? c.wallZ + 0.3 : c.wallZ - 0.3, nx: 0, nz: c.side === 0 ? 1 : -1, side: 'corridor' },
                { x: c.doorX + 5, y: c.y + 4.2, z: c.side === 0 ? c.wallZ - C.T - 0.3 : c.wallZ + C.T + 0.3, nx: 0, nz: c.side === 0 ? -1 : 1, side: 'cell' }
            ],
            face: face
        };
    }
    // Ворота коридору: end 0 — західний кінець (з боку вузла s), 1 — східний
    function gateDoor(L, r, s, end) {
        L = L | 0; r = r | 0; s = s | 0; end = end | 0;
        if (L < 0 || L >= C.LEVELS || r < 0 || r >= C.ROWS || s < 0 || s >= C.SECTORS || (end !== 0 && end !== 1)) return null;
        var xs = sectorStart(s), zc = corridorZ(r), y = levelY(L);
        var px = end === 0 ? xs + C.W / 2 : xs + C.SECTOR_W - C.W / 2;       // середина кінцевої стіни
        var outX = end === 0 ? xs - 0.3 : xs + C.SECTOR_W + 0.3;             // грань з боку вузла
        var inX = end === 0 ? xs + C.W + 0.3 : xs + C.SECTOR_W - C.W - 0.3;  // грань з боку коридору
        return {
            id: 'g' + L + '.' + r + '.' + s + '.' + end, kind: 'gate', L: L, y: y,
            axis: 'z', x: px, z: zc, w: C.GATE_W - 0.2, h: C.GATE_H, th: 1.0,
            buttons: [
                { x: outX, y: y + 4.2, z: zc - C.GATE_W / 2 - 1.8, nx: end === 0 ? -1 : 1, nz: 0, side: 'hub' },
                { x: inX, y: y + 4.2, z: zc - C.GATE_W / 2 + 1.8, nx: end === 0 ? 1 : -1, nz: 0, side: 'corridor' }
            ]
        };
    }
    // Двері за id: «c<n>» або «g<L>.<r>.<s>.<end>». Невірний id -> null.
    function doorInfo(id) {
        if (typeof id !== 'string' || id.length > 24) return null;
        var m = /^c(\d{1,6})$/.exec(id);
        if (m) { var n = parseInt(m[1], 10); return n >= 1 && n <= C.TOTAL ? cellDoor(n) : null; }
        m = /^g(\d{1,2})\.(\d{1,2})\.(\d{1,2})\.([01])$/.exec(id);
        if (m) return gateDoor(+m[1], +m[2], +m[3], +m[4]);
        return null;
    }

    // Точки для телепорту: перед дверима камери в коридорі; ліфт — на тому ж місці вузла на іншому рівні
    function cellFront(n) {
        var c = cellOf(n); if (!c) return null;
        var z = c.side === 0 ? c.wallZ + 4.5 : c.wallZ - 4.5;
        return { x: c.winX, y: c.y, z: z, ry: c.side === 0 ? Math.PI : 0, L: c.L };       // обличчям до вікна (north cell: вікно на півночі, ry = π -> дивимось на -z)
    }
    function spawnPoint() { return { x: 0, y: 0, z: 0, ry: Math.PI / 2, L: 0 }; }
    // Ліфт: поверх 0..9 -> точка у вузлі (x, z беремо від гравця, але лише всередині вузла; інакше — вестибюль)
    function liftTarget(level, x, z) {
        level = level | 0;
        if (level < 0 || level >= C.LEVELS) return null;
        var h = hubIndexAt(x);
        if (h < 0) return { x: 0, y: levelY(level), z: 0, ry: Math.PI / 2, L: level };
        var cx = hubStart(h) + C.HUB_W / 2;
        var zz = Math.max(Z_MIN + 6, Math.min(Z_MAX - 6, z));
        return { x: cx, y: levelY(level), z: zz, ry: 0, L: level };
    }
    // Номер вузла, якщо x у вузлі; інакше -1
    function hubIndexAt(x) {
        var rel = x - hubStart(0);
        if (!(rel >= 0)) return -1;
        var h = Math.floor(rel / C.HUB_PERIOD);
        if (h < 0 || h > C.SECTORS) return -1;
        return rel - h * C.HUB_PERIOD < C.HUB_W ? h : -1;
    }
    function sectorIndexAt(x) {
        var rel = x - sectorStart(0);
        if (!(rel >= 0)) return -1;
        var s = Math.floor(rel / C.HUB_PERIOD);
        if (s < 0 || s >= C.SECTORS) return -1;
        return rel - s * C.HUB_PERIOD < C.SECTOR_W ? s : -1;
    }
    function rowIndexAt(z) {
        var r = Math.floor((z - rowStart(0)) / C.ROW_PITCH);
        return r < 0 || r >= C.ROWS ? -1 : r;
    }
    function levelAt(y) { var L = Math.floor((y + 20) / C.LEVEL_PITCH); return Math.max(0, Math.min(C.LEVELS - 1, L)); }

    // Де гравець: рівень, ряд, сектор, найближча камера (для напису на екрані)
    function locate(x, y, z) {
        var L = levelAt(y), r = rowIndexAt(z), s = sectorIndexAt(x), h = hubIndexAt(x);
        var info = { L: L, r: r, s: s, h: h, n: 0 };
        if (r >= 0 && s >= 0) {
            var mod = Math.floor((x - sectorStart(s)) / C.MODULE_W);
            mod = Math.max(0, Math.min(C.MODULES - 1, mod));
            var zr = z - rowStart(r);
            var side = zr < C.CORR_Z0 + C.CORR_W / 2 ? 0 : 1;
            info.n = numberAt(L, r, s, mod, side);
        }
        return info;
    }

    // ---------------------------------------------------------------- генератор: ціле хешування, ГПВЧ
    function hash32(a, b) {
        var h = (a | 0) ^ Math.imul((b | 0) + 0x9E3779B9, 0x85EBCA6B);
        h = Math.imul(h ^ (h >>> 16), 0x7FEB352D);
        h = Math.imul(h ^ (h >>> 15), 0x846CA68B);
        return (h ^ (h >>> 16)) >>> 0;
    }
    function rng(seed) {
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            var t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // ---------------------------------------------------------------- каталог SCP
    var ARCHETYPES = ['humanoid', 'blob', 'orbs', 'crystal', 'tentacles', 'statue', 'cube', 'doll', 'spider', 'eyes', 'mask', 'beast'];

    // Справжні (відомі) об'єкти мають власні моделі й тексти. Тексти написано заново, коротко.
    var CURATED = {
        173: { arch: 'statue', cls: 1, n3: ['The Sculpture', 'Скульптура', 'Скульптура'],
            d: ['A concrete figure with rebar and paint that moves only when nobody is watching it.', 'Бетонна фігура з арматурою й фарбою, яка рухається лише тоді, коли на неї ніхто не дивиться.', 'Бетонная фигура с арматурой и краской, которая двигается только тогда, когда на неё никто не смотрит.'],
            c: ['Keep constant eye contact; enter the cell only in pairs, never blink at the same time.', 'Тримайте постійний зоровий контакт; заходьте в камеру лише парами й не кліпайте одночасно.', 'Держите постоянный зрительный контакт; входите в камеру только парами и не моргайте одновременно.'] },
        96: { arch: 'tall', cls: 2, n3: ['The Shy One', 'Сором\u2019язливий', 'Стеснительный'],
            d: ['A pale, very tall humanoid that sits with its face in its hands and becomes extremely hostile if its face is seen.', 'Бліда дуже висока людиноподібна істота, що сидить, затуливши обличчя руками, і стає надзвичайно агресивною, якщо її обличчя побачили.', 'Бледное очень высокое человекоподобное существо, сидящее с закрытым руками лицом и становящееся крайне агрессивным, если увидеть его лицо.'],
            c: ['Never look at its face, not even in photographs; the cell is lined with sound-proof walls.', 'Ніколи не дивіться на його обличчя, навіть на фото; камера обшита звукоізоляцією.', 'Никогда не смотрите на его лицо, даже на фото; камера обшита звукоизоляцией.'] },
        49: { arch: 'plague', cls: 2, n3: ['The Plague Doctor', 'Чумний лікар', 'Чумной доктор'],
            d: ['A figure in a black robe and a beaked mask who insists that it can cure a disease nobody else can detect.', 'Постать у чорному плащі й масці з дзьобом, яка стверджує, що лікує хворобу, якої ніхто інший не бачить.', 'Фигура в чёрном плаще и маске с клювом, утверждающая, что лечит болезнь, которую никто больше не видит.'],
            c: ['Approach only in full protective suits; speak politely and do not touch.', 'Підходьте лише в повних захисних костюмах; говоріть ввічливо й не торкайтесь.', 'Подходите только в полных защитных костюмах; говорите вежливо и не прикасайтесь.'] },
        999: { arch: 'jelly', cls: 0, n3: ['The Tickle Monster', 'Лоскотунчик', 'Щекотун'],
            d: ['A friendly orange gelatinous mass that cheers up everyone who plays with it.', 'Привітна помаранчева желеподібна маса, що піднімає настрій усім, хто з нею грається.', 'Дружелюбная оранжевая желеобразная масса, поднимающая настроение всем, кто с ней играет.'],
            c: ['Free visits are encouraged on stressful days; keep the cell clean and warm.', 'У важкі дні відвідування вітаються; тримайте камеру чистою й теплою.', 'В тяжёлые дни посещения приветствуются; держите камеру чистой и тёплой.'] },
        682: { arch: 'lizard', cls: 2, n3: ['The Hard-to-Destroy Reptile', 'Рептилія, яку важко знищити', 'Рептилия, которую трудно уничтожить'],
            d: ['A huge armoured reptile that adapts to everything used against it and hates all life.', 'Величезна броньована рептилія, що пристосовується до всього, що проти неї застосовують, і ненавидить усе живе.', 'Огромная бронированная рептилия, приспосабливающаяся ко всему, что против неё применяют, и ненавидящая всё живое.'],
            c: ['Held in a reinforced tank under constant guard; no direct contact.', 'Утримується в посиленому резервуарі під постійною охороною; жодного прямого контакту.', 'Содержится в усиленном резервуаре под постоянной охраной; никакого прямого контакта.'] },
        106: { arch: 'blackman', cls: 2, n3: ['The Old Man', 'Старий', 'Старик'],
            d: ['A decaying black humanoid that leaves slime behind and pulls prey into a pocket dimension through walls.', 'Чорна людиноподібна істота, що розкладається, лишає слиз і затягує здобич крізь стіни в кишенькове вимірювання.', 'Разлагающееся чёрное человекоподобное существо, оставляющее слизь и затягивающее добычу сквозь стены в карманное измерение.'],
            c: ['Kept behind a lead-and-steel door in a cell that is soaked with a fresh coat of oil.', 'Утримується за дверима зі свинцю й сталі в камері, залитій свіжою оліфою.', 'Содержится за дверью из свинца и стали в камере, залитой свежей олифой.'] },
        939: { arch: 'beast', cls: 2, n3: ['With Many Voices', 'Багатоголосі', 'Многоголосые'],
            d: ['Pale red quadrupeds without eyes that imitate human voices to lure prey.', 'Бліді червоні чотирилапі істоти без очей, що імітують людські голоси, щоб заманювати здобич.', 'Бледные красные четвероногие существа без глаз, имитирующие человеческие голоса, чтобы заманивать добычу.'],
            c: ['Isolated cells with a double airlock; never answer a voice from the cell.', 'Ізольовані камери з подвійним шлюзом; ніколи не відповідайте на голос із камери.', 'Изолированные камеры с двойным шлюзом; никогда не отвечайте на голос из камеры.'] },
        79: { arch: 'computer', cls: 1, n3: ['Old AI', 'Старий ШІ', 'Старый ИИ'],
            d: ['An ancient personal computer with a self-aware program that is bored and very clever.', 'Старезний персональний комп\u2019ютер із самосвідомою програмою, якій нудно й яка дуже розумна.', 'Древний персональный компьютер с самосознающей программой, которой скучно и которая очень умна.'],
            c: ['Keep it disconnected from every network and powered by a single cable.', 'Тримайте відключеним від усіх мереж і живленим одним кабелем.', 'Держите отключённым от всех сетей и питаемым одним кабелем.'] },
        35: { arch: 'mask', cls: 2, n3: ['The Possessive Mask', 'Маска-власниця', 'Маска-обладательница'],
            d: ['A white porcelain mask that whispers to anyone nearby and tries to be worn.', 'Біла порцелянова маска, що шепоче всім поблизу й намагається, щоб її одягли.', 'Белая фарфоровая маска, шепчущая всем поблизу и пытающаяся, чтобы её надели.'],
            c: ['Stored in a sealed glass case; staff rotate every thirty minutes.', 'Зберігається в запаяній скляній вітрині; персонал змінюється кожні тридцять хвилин.', 'Хранится в запаянной стеклянной витрине; персонал меняется каждые тридцать минут.'] },
        914: { arch: 'machine', cls: 1, n3: ['The Clockworks', 'Годинниковий механізм', 'Часовой механизм'],
            d: ['A large mechanism with a dial that rebuilds anything placed in its hopper depending on the setting.', 'Великий механізм із шкалою, що перебудовує все, покладене в приймач, залежно від налаштування.', 'Большой механизм со шкалой, перестраивающий всё, положенное в приёмник, в зависимости от настройки.'],
            c: ['Operate only with a written request; never put living things inside.', 'Працюйте лише за письмовою заявкою; ніколи не кладіть усередину живе.', 'Работайте только по письменной заявке; никогда не кладите внутрь живое.'] },
        1: { arch: 'redacted', cls: 3, n3: ['[REDACTED]', '[ДАНІ ВИДАЛЕНО]', '[ДАННЫЕ УДАЛЕНЫ]'],
            d: ['Access denied. Level 5 clearance required.', 'Доступ заборонено. Потрібен допуск п\u2019ятого рівня.', 'Доступ запрещён. Требуется допуск пятого уровня.'],
            c: ['[DATA EXPUNGED]', '[ДАНІ ВИДАЛЕНО]', '[ДАННЫЕ УДАЛЕНЫ]'] },
        2: { arch: 'flesh', cls: 2, n3: ['The Fleshy Chamber', 'М\u2019ясна камера', 'Мясная камера'],
            d: ['A chamber whose walls look like living tissue and slowly grow outward.', 'Камера, стіни якої схожі на живу тканину й повільно ростуть назовні.', 'Камера, стены которой похожи на живую ткань и медленно растут наружу.'],
            c: ['The cell is sealed behind a steel door; the walls are cut back once a month.', 'Камеру замкнено сталевими дверима; стіни підрізають раз на місяць.', 'Камера заперта стальной дверью; стены подрезают раз в месяц.'] }
    };
    var CURATED_COLORS = { statue: [0.62, 0.6, 0.56], tall: [0.84, 0.8, 0.77], plague: [0.1, 0.1, 0.12], jelly: [1.0, 0.55, 0.12], lizard: [0.2, 0.34, 0.2], blackman: [0.03, 0.03, 0.04], beast: [0.74, 0.36, 0.34], computer: [0.78, 0.74, 0.66], mask: [0.95, 0.94, 0.9], machine: [0.46, 0.42, 0.4], redacted: [0.05, 0.05, 0.05], flesh: [0.72, 0.3, 0.32] };

    // Назви: «<іменник> <іменник у родовому>» (en / uk / ru), узгодження в роді не потрібне
    var NOUN = [
        ['Mirror', 'Дзеркало', 'Зеркало', 'Mirror'], ['Clock', 'Годинник', 'Часы', 'Clock'], ['Garden', 'Сад', 'Сад', 'Garden'], ['Door', 'Двері', 'Дверь', 'Door'],
        ['Statue', 'Статуя', 'Статуя', 'Statue'], ['Music Box', 'Музична скринька', 'Музыкальная шкатулка', 'Box'], ['Lantern', 'Ліхтар', 'Фонарь', 'Lantern'], ['Tree', 'Дерево', 'Дерево', 'Tree'],
        ['Doll', 'Лялька', 'Кукла', 'Doll'], ['Well', 'Колодязь', 'Колодец', 'Well'], ['Key', 'Ключ', 'Ключ', 'Key'], ['Book', 'Книга', 'Книга', 'Book'],
        ['Throne', 'Трон', 'Трон', 'Throne'], ['Bell', 'Дзвін', 'Колокол', 'Bell'], ['Painting', 'Картина', 'Картина', 'Painting'], ['Cube', 'Куб', 'Куб', 'Cube'],
        ['Mask', 'Маска', 'Маска', 'Mask'], ['Fountain', 'Фонтан', 'Фонтан', 'Fountain'], ['Radio', 'Радіо', 'Радио', 'Radio'], ['Skull', 'Череп', 'Череп', 'Skull'],
        ['Chair', 'Крісло', 'Кресло', 'Chair'], ['Lamp', 'Лампа', 'Лампа', 'Lamp'], ['Crystal', 'Кристал', 'Кристалл', 'Crystal'], ['Shadow', 'Тінь', 'Тень', 'Shadow']
    ];
    var ABSTRACT = [
        ['Whispers', 'шепоту', 'шёпота'], ['Silence', 'тиші', 'тишины'], ['Forgotten Days', 'забутих днів', 'забытых дней'], ['Hunger', 'голоду', 'голода'],
        ['Echoes', 'відлуння', 'эха'], ['Dreams', 'снів', 'снов'], ['Winter', 'зими', 'зимы'], ['Tides', 'припливів', 'приливов'],
        ['Mercy', 'милосердя', 'милосердия'], ['Thunder', 'грому', 'грома'], ['Memory', 'пам\u2019яті', 'памяти'], ['Rust', 'іржі', 'ржавчины'],
        ['Ashes', 'попелу', 'пепла'], ['Strangers', 'незнайомців', 'незнакомцев'], ['Noon', 'опівдня', 'полудня'], ['Midnight', 'півночі', 'полуночи'],
        ['Lost Time', 'втраченого часу', 'потерянного времени'], ['Glass', 'скла', 'стекла'], ['Salt', 'солі', 'соли'], ['Rain', 'дощу', 'дождя'],
        ['Hollow Light', 'порожнього світла', 'пустого света'], ['Seven Doors', 'семи дверей', 'семи дверей'], ['Birds', 'птахів', 'птиц'], ['Fog', 'туману', 'тумана']
    ];
    var FORM = [
        ['a humanoid figure', 'людиноподібна фігура', 'человекоподобная фигура'], ['an object of unknown origin', 'предмет невідомого походження', 'предмет неизвестного происхождения'],
        ['a mass of living material', 'маса живої матерії', 'масса живой материи'], ['a mechanism of brass and glass', 'механізм із латуні й скла', 'механизм из латуни и стекла'],
        ['a floating formation of light', 'плаваюче світлове утворення', 'плавающее световое образование'], ['a crystalline growth', 'кристалічний наріст', 'кристаллический нарост'],
        ['an animal-like creature', 'істота, схожа на тварину', 'существо, похожее на животное'], ['a statue of an unknown material', 'статуя з невідомого матеріалу', 'статуя из неизвестного материала']
    ];
    var BEHAVIOR = [
        ['changes its colour when someone looks at it for too long', 'змінює колір, коли на нього надто довго дивляться', 'меняет цвет, когда на него слишком долго смотрят'],
        ['hums a quiet tune that stops exactly when the lights flicker', 'тихо наспівує мелодію, яка уривається саме коли блимає світло', 'тихо напевает мелодию, обрывающуюся ровно когда мигает свет'],
        ['moves a few centimetres closer every night', 'щоночі наближається на кілька сантиметрів', 'каждую ночь приближается на несколько сантиметров'],
        ['repeats the last sentence spoken near it', 'повторює останню фразу, сказану поруч', 'повторяет последнюю фразу, сказанную рядом'],
        ['grows warm whenever a storm approaches the facility', 'нагрівається, коли до комплексу наближається гроза', 'нагревается, когда к комплексу приближается гроза'],
        ['casts a shadow that points the wrong way', 'відкидає тінь у неправильний бік', 'отбрасывает тень в неправильную сторону'],
        ['makes all electronics nearby show the same number', 'змушує всю електроніку поблизу показувати те саме число', 'заставляет всю электронику рядом показывать одно и то же число'],
        ['smells of rain and old paper', 'пахне дощем і старим папером', 'пахнет дождём и старой бумагой']
    ];
    var RULE = [
        ['Staff must log every visit and leave within ten minutes.', 'Персонал має записувати кожне відвідування й виходити за десять хвилин.', 'Персонал обязан записывать каждое посещение и выходить за десять минут.'],
        ['The cell is lit around the clock and checked twice per shift.', 'Камера освітлена цілодобово й перевіряється двічі за зміну.', 'Камера освещена круглосуточно и проверяется дважды за смену.'],
        ['Direct contact is forbidden without written approval.', 'Прямий контакт заборонено без письмового дозволу.', 'Прямой контакт запрещён без письменного разрешения.'],
        ['Cameras must stay on; recordings are reviewed weekly.', 'Камери мають бути ввімкнені; записи переглядають щотижня.', 'Камеры должны быть включены; записи просматривают еженедельно.'],
        ['Only personnel with the matching clearance may open the door.', 'Двері можуть відчиняти лише співробітники з відповідним допуском.', 'Дверь могут открывать только сотрудники с соответствующим допуском.'],
        ['The object is fed and cleaned by a rotating team of three.', 'Об\u2019єкт годують і прибирають за ним змінні групи по троє.', 'Объект кормят и убирают за ним сменные группы по трое.']
    ];
    var HAZARD = [
        ['No hazards have been confirmed so far.', 'Небезпек досі не підтверджено.', 'Опасностей пока не подтверждено.'],
        ['Prolonged exposure causes headaches and vivid dreams.', 'Тривалий вплив спричиняє головний біль і яскраві сни.', 'Длительное воздействие вызывает головную боль и яркие сны.'],
        ['Exposure can cause temporary loss of orientation.', 'Контакт може спричинити тимчасову втрату орієнтації.', 'Контакт может вызвать временную потерю ориентации.'],
        ['Has injured three staff members during unsupervised visits.', 'Поранив трьох співробітників під час візитів без нагляду.', 'Ранил троих сотрудников во время визитов без надзора.'],
        ['Potentially lethal; do not enter alone.', 'Потенційно смертельний; не заходьте самі.', 'Потенциально смертелен; не входите в одиночку.']
    ];
    var CLASS_NAME = {
        en: ['Safe', 'Euclid', 'Keter', 'Thaumiel', 'Apollyon'],
        uk: ['Безпечний', 'Евклід', 'Кетер', 'Таумієль', 'Аполіон'],
        ru: ['Безопасный', 'Евклид', 'Кетер', 'Таумиэль', 'Аполлион']
    };
    var CLASS_COLOR = [[0.25, 0.78, 0.4], [0.98, 0.78, 0.2], [0.9, 0.25, 0.22], [0.35, 0.55, 0.98], [0.62, 0.2, 0.75]];
    var LABELS = {
        en: { containment: 'Containment', description: 'Description', hazard: 'Hazard', cls: 'Object class', cell: 'Cell', level: 'Level', sector: 'Sector', row: 'Row' },
        uk: { containment: 'Утримання', description: 'Опис', hazard: 'Небезпека', cls: 'Клас об\u2019єкта', cell: 'Камера', level: 'Рівень', sector: 'Сектор', row: 'Ряд' },
        ru: { containment: 'Содержание', description: 'Описание', hazard: 'Опасность', cls: 'Класс объекта', cell: 'Камера', level: 'Уровень', sector: 'Сектор', row: 'Ряд' }
    };
    var LANG_IDX = { en: 0, uk: 1, ru: 2 };

    function pick(arr, r) { return arr[Math.floor(r() * arr.length) % arr.length]; }

    // Профіль об'єкта (однаковий на кожному пристрої й на сервері)
    function scpProfile(n) {
        n = Math.floor(Number(n));
        if (!(n >= 1 && n <= C.TOTAL)) return null;
        var cur = CURATED[n];
        var seed = hash32(n, 0x5C9);
        var r = rng(seed);
        var cls;
        if (cur) cls = cur.cls;
        else {
            var q = r();
            cls = q < 0.55 ? 0 : q < 0.85 ? 1 : q < 0.97 ? 2 : q < 0.99 ? 3 : 4;
        }
        var arch = cur ? cur.arch : ARCHETYPES[Math.floor(r() * ARCHETYPES.length) % ARCHETYPES.length];
        // колір: з відтінку, насиченості й яскравості; Кетер темніший, Безпечний світліший
        var hue = r(), sat = 0.35 + 0.5 * r(), val = 0.45 + 0.45 * r() - cls * 0.05;
        var col = cur && CURATED_COLORS[cur.arch] ? CURATED_COLORS[cur.arch] : hsv(hue, sat, Math.max(0.2, val));
        var col2 = hsv((hue + 0.12 + 0.3 * r()) % 1, Math.min(1, sat + 0.1), Math.min(1, val + 0.25));
        var nounIdx = Math.floor(r() * NOUN.length), absIdx = Math.floor(r() * ABSTRACT.length);
        return {
            n: n, id: 'SCP-' + pad(n), cls: cls, arch: arch, curated: !!cur, seed: seed,
            scale: 0.8 + r() * 0.5, parts: 3 + Math.floor(r() * 6), col: col, col2: col2, speed: 0.4 + r() * 1.2, nounIdx: nounIdx, absIdx: absIdx,
            emissive: r() < 0.25, formIdx: Math.floor(r() * FORM.length), behIdx: Math.floor(r() * BEHAVIOR.length),
            ruleIdx: Math.floor(r() * RULE.length), hazIdx: Math.floor(r() * HAZARD.length), classColor: CLASS_COLOR[cls]
        };
    }
    function hsv(h, s, v) {
        var i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
        switch (i % 6) { case 0: return [v, t, p]; case 1: return [q, v, p]; case 2: return [p, v, t]; case 3: return [p, q, v]; case 4: return [t, p, v]; default: return [v, p, q]; }
    }

    // Досьє (текст) на потрібній мові: { id, cls, clsName, name, description, containment, hazard, labels }
    function dossier(n, lang) {
        var p = scpProfile(n); if (!p) return null;
        var li = LANG_IDX[lang] !== undefined ? LANG_IDX[lang] : 0;
        var lg = LANG_IDX[lang] !== undefined ? lang : 'en';
        var cur = CURATED[n];
        var name, desc, cont, haz;
        if (cur) {
            name = cur.n3[li]; desc = cur.d[li]; cont = cur.c[li]; haz = HAZARD[Math.min(4, p.cls + 1)][li];
            if (cur.arch === 'jelly') haz = HAZARD[0][li];
            if (cur.arch === 'redacted') haz = '[' + (li === 0 ? 'DATA EXPUNGED' : 'ДАНІ ВИДАЛЕНО') + ']';
        } else {
            var nn = NOUN[p.nounIdx], ab = ABSTRACT[p.absIdx];
            name = li === 0 ? nn[0] + ' of ' + ab[0] : (li === 1 ? nn[1] + ' ' + ab[1] : nn[2] + ' ' + ab[2]);
            var f = FORM[p.formIdx][li], b = BEHAVIOR[p.behIdx][li];
            var upper = f.charAt(0).toUpperCase() + f.slice(1);
            desc = li === 0 ? p.id + ' is ' + f + ' that ' + b + '.' : (li === 1 ? p.id + ' — це ' + f + ', що ' + b + '.' : p.id + ' — это ' + f + ', которое ' + b + '.');
            void upper;
            cont = RULE[p.ruleIdx][li];
            haz = HAZARD[Math.min(HAZARD.length - 1, p.cls === 0 ? (p.seed % 3 === 0 ? 1 : 0) : p.cls + 1)][li];
        }
        return { n: n, id: p.id, cls: p.cls, clsName: CLASS_NAME[lg][p.cls], classColor: p.classColor, name: name, description: desc, containment: cont, hazard: haz, labels: LABELS[lg] };
    }

    // ---------------------------------------------------------------- будівництво чанка: чисті дані (коробки, двері, кнопки)
    // Чанк = (рівень L, колонка cx 0..20, ряд r). Парна колонка — вузол (хаб) cx/2, непарна — сектор (cx-1)/2.
    var COL = {
        wall: [0.8, 0.82, 0.86], wall2: [0.7, 0.73, 0.78], floorCell: [0.86, 0.87, 0.9], floorCorr: [0.46, 0.48, 0.53], floorHub: [0.34, 0.36, 0.42],
        ceil: [0.9, 0.9, 0.93], frame: [0.2, 0.22, 0.27], door: [0.52, 0.56, 0.62], glass: [0.55, 0.78, 0.95], light: [1.0, 0.98, 0.9],
        button: [0.1, 0.95, 0.3], pillar: [0.6, 0.62, 0.68], desk: [0.28, 0.3, 0.36], yellow: [0.95, 0.8, 0.1]
    };
    var SECTOR_COLORS = [[0.9, 0.3, 0.3], [0.95, 0.6, 0.2], [0.95, 0.85, 0.25], [0.5, 0.85, 0.3], [0.2, 0.8, 0.55], [0.25, 0.75, 0.9], [0.3, 0.5, 0.95], [0.55, 0.4, 0.95], [0.85, 0.4, 0.9], [0.95, 0.45, 0.65]];

    function bx(list, x0, x1, y0, y1, z0, z1, color, o) {
        var b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), color: color };
        if (o) for (var k in o) b[k] = o[k];
        list.push(b);
        return b;
    }

    // Стіна вздовж осі X із прорізами. openings: [{x0,x1,y0,y1}] — прямокутні отвори (перекривати один одного не можуть).
    function wallX(list, xa, xb, ya, yb, z0, z1, openings, color, o) {
        var cuts = [xa, xb];
        openings.forEach(function (op) { cuts.push(op.x0, op.x1); });
        cuts.sort(function (a, b) { return a - b; });
        for (var i = 0; i + 1 < cuts.length; i++) {
            var a = cuts[i], b = cuts[i + 1];
            if (b - a < 1e-6 || a < xa - 1e-6 || b > xb + 1e-6) continue;
            var mid = (a + b) / 2, inside = null;
            for (var k = 0; k < openings.length; k++) if (mid > openings[k].x0 && mid < openings[k].x1) { inside = openings[k]; break; }
            if (!inside) bx(list, a, b, ya, yb, z0, z1, color, o);
            else {
                if (inside.y0 > ya + 1e-6) bx(list, a, b, ya, inside.y0, z0, z1, color, o);       // під отвором
                if (inside.y1 < yb - 1e-6) bx(list, a, b, inside.y1, yb, z0, z1, color, o);       // над отвором
            }
        }
    }

    function buildChunk(L, cx, r) {
        L = L | 0; cx = cx | 0; r = r | 0;
        if (L < 0 || L >= C.LEVELS || cx < 0 || cx > 2 * C.SECTORS || r < 0 || r >= C.ROWS) return null;
        var y0 = levelY(L), H = C.H, zs = rowStart(r);
        var isHub = cx % 2 === 0;
        var ch = { L: L, cx: cx, r: r, kind: isHub ? 'hub' : 'sector', y0: y0, solids: [], glass: [], lights: [], doors: [], buttons: [], plates: [], kiosks: [], cells: [], decor: [] };
        var S = ch.solids;
        if (isHub) {
            var h = cx / 2, hx0 = hubStart(h), hx1 = hx0 + C.HUB_W;
            ch.x0 = hx0; ch.x1 = hx1; ch.z0 = zs; ch.z1 = zs + C.ROW_PITCH; ch.h = h;
            bx(S, hx0, hx1, y0 - 1, y0, zs, zs + C.ROW_PITCH, COL.floorHub, { kind: 'floor' });
            bx(S, hx0, hx1, y0 + H, y0 + H + 1, zs, zs + C.ROW_PITCH, COL.ceil, { kind: 'ceil' });
            // розмітка підлоги: жовті смуги вздовж проспекту
            bx(ch.decor, hx0 + 6, hx0 + 6.5, y0, y0 + 0.04, zs, zs + C.ROW_PITCH, COL.yellow, { kind: 'decal' });
            bx(ch.decor, hx1 - 6.5, hx1 - 6, y0, y0 + 0.04, zs, zs + C.ROW_PITCH, COL.yellow, { kind: 'decal' });
            // світильники
            for (var lz = zs + 9.5; lz < zs + C.ROW_PITCH; lz += 19) {
                bx(ch.lights, hx0 + 8, hx0 + 22, y0 + H - 0.05, y0 + H, lz - 1.5, lz + 1.5, COL.light, { kind: 'light' });
            }
            // колони біля стін
            for (var pz = zs + 19; pz < zs + C.ROW_PITCH; pz += 38) {
                [hx0 + 2, hx1 - 2].forEach(function (px) { bx(S, px - 1, px + 1, y0, y0 + H, pz - 1, pz + 1, COL.pillar, { kind: 'wall', solid: true }); });
            }
            // межа світу
            if (h === 0) bx(S, hx0 - 1.5, hx0, y0, y0 + H, zs, zs + C.ROW_PITCH, COL.wall2, { kind: 'wall', solid: true });
            if (h === C.SECTORS) bx(S, hx1, hx1 + 1.5, y0, y0 + H, zs, zs + C.ROW_PITCH, COL.wall2, { kind: 'wall', solid: true });
            // термінали: на рядах, кратних 5 — «Індекс SCP» і ліфт у центрі вузла
            if (r % 5 === 0) {
                var kcx = hx0 + C.HUB_W / 2, kz = corridorZ(r);
                addKiosk(ch, 'index', kcx - 4, y0, kz - 14);        // далеко від кола появи (радіус 6) у вестибюлі
                addKiosk(ch, 'lift', kcx + 4, y0, kz - 14);
                bx(ch.decor, kcx - 7, kcx + 7, y0, y0 + 0.05, kz - 18, kz - 10, [0.2, 0.55, 0.9], { kind: 'decal' });
            }
            // вестибюль: початок координат
            if (L === 0 && h === 0 && r === C.REF_ROW) buildReception(ch, hx0, y0);
        } else {
            var s = (cx - 1) / 2, xs = sectorStart(s), xe = xs + C.SECTOR_W;
            var sc = SECTOR_COLORS[s % SECTOR_COLORS.length];
            ch.x0 = xs; ch.x1 = xe; ch.z0 = zs; ch.z1 = zs + C.ROW_PITCH; ch.s = s;
            var cz0 = zs + C.CORR_Z0, cz1 = zs + C.CORR_Z0 + C.CORR_W, sz0 = zs + C.SOUTH_Z0;
            // підлога: коридор і камери окремими плитками; стеля — єдина плита
            bx(S, xs, xe, y0 - 1, y0, cz0, cz1, COL.floorCorr, { kind: 'floor' });
            bx(S, xs, xe, y0 + H, y0 + H + 1, zs, zs + C.ROW_PITCH, COL.ceil, { kind: 'ceil' });
            bx(ch.decor, xs + 2, xe - 2, y0, y0 + 0.04, cz0 + 6.5, cz0 + 7.5, sc, { kind: 'decal' });          // кольорова смуга сектора на підлозі коридору
            // задні стіни
            bx(S, xs, xe, y0, y0 + H, zs, zs + C.T, COL.wall2, { kind: 'wall', solid: true });
            bx(S, xs, xe, y0, y0 + H, zs + C.SOUTH_Z0 + C.CELL_D - C.T, zs + C.ROW_PITCH, COL.wall2, { kind: 'wall', solid: true });
            // бічні стіни між камерами
            for (var i = 0; i <= C.MODULES; i++) {
                var wx0 = xs + i * C.MODULE_W, wx1 = wx0 + C.W;
                if (i === C.MODULES) { wx0 = xe - C.W; wx1 = xe; }
                bx(S, wx0, wx1, y0, y0 + H, zs, cz0, COL.wall2, { kind: 'wall', solid: true });
                bx(S, wx0, wx1, y0, y0 + H, sz0, zs + C.ROW_PITCH, COL.wall2, { kind: 'wall', solid: true });
            }
            // кінцеві стіни коридору: над воротами — перемичка
            [0, 1].forEach(function (end) {
                var ex0 = end === 0 ? xs : xe - C.W, ex1 = end === 0 ? xs + C.W : xe;
                bx(S, ex0, ex1, y0 + C.GATE_H, y0 + H, cz0, cz1, COL.frame, { kind: 'wall', solid: true });
                var g = gateDoor(L, r, s, end);
                ch.doors.push(g);
                g.buttons.forEach(function (b) { ch.buttons.push({ doorId: g.id, x: b.x, y: b.y, z: b.z, nx: b.nx, nz: b.nz }); });
            });
            // камери
            for (var m = 0; m < C.MODULES; m++) {
                for (var side = 0; side < 2; side++) {
                    var n = numberAt(L, r, s, m, side);
                    var c = cellOf(n), d = cellDoor(n);
                    ch.cells.push({ n: n, x: c.cx, y: y0, z: c.cz, ry: side === 0 ? 0 : Math.PI, x0: c.ix0, x1: c.ix1, z0: c.iz0, z1: c.iz1 });
                    bx(S, c.ix0, c.ix1, y0 - 1, y0, c.iz0 - C.T, c.iz1 + C.T, COL.floorCell, { kind: 'floor' });
                    // фронтальна стіна з отворами для дверей і вікна
                    var fz0 = side === 0 ? c.wallZ - C.T : c.wallZ, fz1 = side === 0 ? c.wallZ : c.wallZ + C.T;
                    var ops = [
                        { x0: c.doorX - C.DOOR_W / 2, x1: c.doorX + C.DOOR_W / 2, y0: y0, y1: y0 + C.DOOR_H },
                        { x0: c.winX - C.WIN_W / 2, x1: c.winX + C.WIN_W / 2, y0: y0 + C.WIN_Y0, y1: y0 + C.WIN_Y1 }
                    ];
                    wallX(S, c.ix0, c.ix1, y0, y0 + H, fz0, fz1, ops, COL.wall, { kind: 'wall', solid: true });
                    // скло у вікні (товщина 0.2 посередині стіни)
                    var gm = (fz0 + fz1) / 2;
                    bx(ch.glass, c.winX - C.WIN_W / 2, c.winX + C.WIN_W / 2, y0 + C.WIN_Y0, y0 + C.WIN_Y1, gm - 0.1, gm + 0.1, COL.glass, { kind: 'glass', solid: true });
                    // кольорова смужка сектора над дверима (на коридорній грані)
                    var sz = side === 0 ? c.wallZ : c.wallZ - 0.15;
                    bx(ch.decor, c.ix0, c.ix1, y0 + 10.2, y0 + 10.9, sz, sz + 0.15, sc, { kind: 'decal' });
                    // двері й кнопки
                    ch.doors.push(d);
                    d.buttons.forEach(function (b) { ch.buttons.push({ doorId: d.id, x: b.x, y: b.y, z: b.z, nx: b.nx, nz: b.nz }); });
                    // табличка під вікном: тут відкривається досьє
                    ch.plates.push({ n: n, x: c.winX, y: y0 + 1.5, z: side === 0 ? c.wallZ + 0.25 : c.wallZ - 0.25, nz: side === 0 ? 1 : -1 });
                    // світильник у камері
                    bx(ch.lights, c.cx - 5, c.cx + 5, y0 + H - 0.05, y0 + H, c.cz - 1.2, c.cz + 1.2, COL.light, { kind: 'light' });
                }
            }
            // світильники коридору
            for (var lx = xs + 10; lx < xe - 6; lx += 17) {
                bx(ch.lights, lx - 2.5, lx + 2.5, y0 + H - 0.05, y0 + H, cz0 + C.CORR_W / 2 - 1.2, cz0 + C.CORR_W / 2 + 1.2, COL.light, { kind: 'light' });
            }
            // межа світу (північ / південь)
            if (r === 0) bx(S, xs, xe, y0, y0 + H, zs - 1.5, zs, COL.wall2, { kind: 'wall', solid: true });
            if (r === C.ROWS - 1) bx(S, xs, xe, y0, y0 + H, zs + C.ROW_PITCH, zs + C.ROW_PITCH + 1.5, COL.wall2, { kind: 'wall', solid: true });
        }
        if (isHub) {
            if (r === 0) bx(S, ch.x0, ch.x1, y0, y0 + H, zs - 1.5, zs, COL.wall2, { kind: 'wall', solid: true });
            if (r === C.ROWS - 1) bx(S, ch.x0, ch.x1, y0, y0 + H, zs + C.ROW_PITCH, zs + C.ROW_PITCH + 1.5, COL.wall2, { kind: 'wall', solid: true });
        }
        return ch;
    }

    function addKiosk(ch, kind, x, y, z) {
        bx(ch.solids, x - 1.6, x + 1.6, y, y + 4.2, z - 1.0, z + 1.0, COL.desk, { kind: 'wall', solid: true });
        bx(ch.lights, x - 1.3, x + 1.3, y + 2.6, y + 3.9, z + 1.0, z + 1.08, kind === 'index' ? [0.25, 0.7, 1.0] : [0.3, 1.0, 0.5], { kind: 'screen' });
        ch.kiosks.push({ kind: kind, x: x, y: y, z: z + 1.6 });
    }

    function buildReception(ch, hx0, y0) {
        var cx = hx0 + C.HUB_W / 2, S = ch.solids;
        bx(S, cx - 7, cx + 7, y0, y0 + 3.2, 8, 10.5, COL.desk, { kind: 'wall', solid: true });             // стійка адміністратора
        bx(ch.lights, cx - 5, cx + 5, y0 + 3.2, y0 + 3.4, 8.1, 10.4, [0.35, 0.65, 1.0], { kind: 'screen' });
        // великий логотип на стіні — три світні панелі «SCP»
        for (var i = -1; i <= 1; i++) bx(ch.lights, cx + i * 6 - 2, cx + i * 6 + 2, y0 + 6, y0 + 11, -35.4, -35.2, [1.0, 0.45 + 0.1 * i, 0.1], { kind: 'screen' });
        bx(S, cx - 14, cx + 14, y0, y0 + C.H, -36.5, -35.2, COL.wall2, { kind: 'wall', solid: true });
        bx(ch.decor, cx - 12, cx + 12, y0, y0 + 0.05, -32, 30, [0.22, 0.24, 0.3], { kind: 'decal' });
    }

    // Усі коробки чанка, що блокують рух (для колізій на клієнті; двері додаються окремо)
    function collisionBoxes(ch) {
        var out = [];
        ch.solids.forEach(function (b) { if (b.solid) out.push(b); });
        ch.glass.forEach(function (b) { out.push(b); });
        return out;
    }

    // Чанки навколо точки (x, z) на рівні L: список [cx, r] у радіусі reach
    function chunksNear(x, z, reach) {
        var out = [];
        for (var cx = 0; cx <= 2 * C.SECTORS; cx++) {
            var x0, x1;
            if (cx % 2 === 0) { x0 = hubStart(cx / 2); x1 = x0 + C.HUB_W; } else { x0 = sectorStart((cx - 1) / 2); x1 = x0 + C.SECTOR_W; }
            var dx = x < x0 ? x0 - x : (x > x1 ? x - x1 : 0);
            if (dx > reach) continue;
            for (var r = 0; r < C.ROWS; r++) {
                var z0 = rowStart(r), z1 = z0 + C.ROW_PITCH;
                var dz = z < z0 ? z0 - z : (z > z1 ? z - z1 : 0);
                if (dz > reach) continue;
                out.push([cx, r, Math.sqrt(dx * dx + dz * dz)]);
            }
        }
        return out;
    }

    return {
        C: C, CLASSES: CLASSES, CLASS_COLOR: CLASS_COLOR, CURATED: CURATED, ARCHETYPES: ARCHETYPES,
        pad: pad, levelY: levelY, hubStart: hubStart, sectorStart: sectorStart, rowStart: rowStart, corridorZ: corridorZ,
        X_MIN: X_MIN, X_MAX: X_MAX, Z_MIN: Z_MIN, Z_MAX: Z_MAX,
        cellOf: cellOf, numberAt: numberAt, cellDoor: cellDoor, gateDoor: gateDoor, doorInfo: doorInfo, cellFront: cellFront, spawnPoint: spawnPoint, liftTarget: liftTarget,
        hubIndexAt: hubIndexAt, sectorIndexAt: sectorIndexAt, rowIndexAt: rowIndexAt, levelAt: levelAt, locate: locate,
        hash32: hash32, rng: rng, scpProfile: scpProfile, dossier: dossier,
        buildChunk: buildChunk, collisionBoxes: collisionBoxes, chunksNear: chunksNear
    };
});
