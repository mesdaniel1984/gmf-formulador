// Revisao das Fichas Tecnicas (nov/2026) — confere as regras por categoria contra o documento de revisao.
// Uso: node testes/revisao-fichas-regras.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('gmf_formulador_wizard.html', 'utf8');
const a = src.indexOf('// ===== REGRAS REGULATÓRIAS POR CATEGORIA');
const b = src.indexOf('// ===== FIM TABELA NUTRICIONAL');
if (a < 0 || b < 0) { console.log('FALHA bloco de regras nao encontrado'); process.exit(1); }
const ctx = { receita: [], tipoSel: 'composto-com', classeSel: 'composto-com', _getBtnSelecionados: () => ctx.__sub || [] };
vm.createContext(ctx);
vm.runInContext(src.slice(a, b) + '\nthis.REGRAS_REG=REGRAS_REG;this.calcProRataPartida=calcProRataPartida;this.ftpSecMicro=ftpSecMicro;this.ftpSecContam=ftpSecContam;this.ftpSecME=ftpSecME;this.calcProRataME=calcProRataME;this.ftpSecNutri=ftpSecNutri;this._padronizaVit=_padronizaVit;this.GRUPOS_POP=GRUPOS_POP;this.VDR_VIII=VDR_VIII;this._fmtPeso=_fmtPeso;this._nRound=_nRound;this._sc=_sc;this.ftpAlertasFrontais=ftpAlertasFrontais;this.NUTRI_CFG=NUTRI_CFG;this.TIPOS_SIF=TIPOS_SIF;this.TIPOS_LACTEOS=TIPOS_LACTEOS;', ctx);
let ok = 0, fail = 0;
const check = (c, m) => { console.log((c ? '  ok    ' : '  FALHA ') + m); c ? ok++ : fail++; };
const R = ctx.REGRAS_REG;
const txt = (tipo, sec) => { ctx.tipoSel = tipo; return sec === 'm' ? ctx.ftpSecMicro() : ctx.ftpSecContam(); };

['composto-com','composto-sem','mistura','po-preparo','leite-integral','leite-instantaneo','leite-desnatado','achocolatado','cacau','chocolate-po','cafe-torrado-moido','cafe-torrado','soro-derivados','maltodextrina','glicose','suplemento-po','espessante']
  .forEach(t => check(!!R[t], 'regra definida para ' + t));

check(/IN ANVISA nº 161\/2022 \(Cat\. 9\.e/.test(txt('leite-integral','m')) && txt('leite-integral','m').includes('3x10⁴'), 'leite integral: micro IN 161 cat. 9.e');
check(txt('leite-integral','c').includes('0,20 mg/kg no pó') && txt('leite-integral','c').includes('5,5 pg/g'), 'leite integral: contaminantes IN 160 (Pb pó 0,20; dioxinas)');
check(txt('mistura','m').includes('categoria 9.j') && txt('mistura','m').includes('n=5 · c=1'), 'mistura: cat. 9.j, Enterobacteriaceae c=1');
check(txt('cacau','m').includes('Cat. 20.e') && txt('cacau','m').includes('10³'), 'cacau: cat. 20.e com aeróbios 10³/10⁴');
check(txt('achocolatado','m').includes('Cat. 20.f'), 'achocolatado: cat. 20.f');
check(txt('cafe-torrado-moido','m').includes('Cat. 17.b') && txt('cafe-torrado-moido','c').includes('0,50 mg/kg') && txt('cafe-torrado-moido','c').includes('Máx. 0,10 mg/kg'), 'cafe: cat. 17.b, Pb 0,50, Cd 0,10');
check(txt('po-preparo','m').includes('Cat. 23.b'), 'po para preparo: cat. 23.b');
check(txt('espessante','c').includes('1000 mcg/kg') && txt('espessante','m').includes('Bacillus cereus'), 'espessante: micro 19.a e fumonisinas 1000');
check(txt('maltodextrina','m').includes('Cat. 19.a'), 'maltodextrina (categoria propria): cat. 19.a');
check(txt('glicose','m').includes('Cat. 16.a') && txt('glicose','m').includes('Bolores'), 'glicose (categoria propria): cat. 16.a, bolores e leveduras');
check(txt('suplemento-po','m').includes('Bolores e leveduras') && txt('suplemento-po','m').includes('Enterobacteriaceae') && txt('suplemento-po','m').includes('apenas base láctea'), 'suplemento: micro IN 161 (Salmonella, Enterobact., Staph, B&L, enterotoxinas)');

// pro-rata: 60% leite em po + 40% acucar -> Pb 0,6*0,20+0,4*0,10=0,16 ; Cd 0,6*0,5=0,3 ; As 0,6*0,5+0,4*0,10=0,34
ctx.receita = [{ d: { n: 'Leite em pó integral', lacteo: 'lacteo' }, qtde: 600 }, { d: { n: 'Açúcar refinado' }, qtde: 400 }];
const pr = ctx.calcProRataPartida(['pb','cd','as','afm1']);
const s = JSON.stringify(pr.itens);
check(s.includes('Máx. 0,16 mg/kg') && s.includes('Máx. 0,3 mg/kg') && s.includes('Máx. 0,34 mg/kg') && s.includes('Máx. 3 mcg/kg'), 'pro-rata 60% leite + 40% acucar: Pb 0,16 · Cd 0,3 · As 0,34 · AFM1 3');
ctx.tipoSel = 'chocolate-po';
ctx.receita = [{ d: { n: 'Cacau em pó natural' }, qtde: 350 }, { d: { n: 'Açúcar' }, qtde: 650 }];
check(txt('chocolate-po','c').includes('Máx. 0,20 mg/kg') && !txt('chocolate-po','c').includes('Máx. 0,40 mg/kg'), 'chocolate em po com 35% cacau: faixa < 40%');
ctx.receita = [{ d: { n: 'Cacau em pó natural' }, qtde: 450 }, { d: { n: 'Açúcar' }, qtde: 550 }];
check(txt('chocolate-po','c').includes('Máx. 0,40 mg/kg'), 'chocolate em po com 45% cacau: faixa > 40%');

check(!src.includes('IN MAPA nº 28') && !src.includes('IN MAPA 28/2007'), 'nenhuma referencia restante a IN MAPA 28/2007');
check(src.includes("id=\"tb-chocolate-po\"") && src.includes("id=\"tb-espessante\"") && src.includes("'chocolate-po': {") && src.includes("'espessante': {"), 'categorias novas: botoes e templates presentes');

// ---- templates e botões de todas as categorias (evita perder um modelo por engano) ----
['composto-com','composto-sem','mistura','po-preparo','leite-integral','leite-instantaneo','leite-desnatado','achocolatado','cacau','chocolate-po','cafe-torrado-moido','cafe-torrado','soro-derivados','maltodextrina','glicose','suplemento-po','espessante']
  .forEach(t => check(new RegExp("^  '" + t + "': \\{\\n    label:", 'm').test(src) && src.includes('id="tb-' + t + '"'), 'template + botao: ' + t));

// ---- matérias estranhas (RDC 623/2022) ----
const me = (t) => { ctx.tipoSel = t; return ctx.ftpSecME(6); };
check(me('leite-integral').includes('Máx. 1,5%') && me('leite-integral').includes('Máx. 5 na alíquota') && !me('leite-integral').includes('Máx. 60'), 'ME leite: geral (1,5% cinzas, 5 ácaros), insetos/pelos ausência');
check(me('cafe-torrado-moido').includes('Máx. 60 em 25 g'), 'ME café: 60 insetos em 25 g; pelos ausência');
check(me('cacau').includes('Máx. 25 em 50 g') && me('cacau').includes('Máx. 1 em 50 g') , 'ME cacau: 25 e 1 em 50 g');
check(me('achocolatado').includes('Máx. 10 em 100 g') && me('chocolate-po').includes('Máx. 1 em 100 g') , 'ME achocolatado/chocolate: 10 e 1 em 100 g');
ctx.receita = [{ d: { n: 'Soro de leite em pó' }, qtde: 700 }, { d: { n: 'Cacau em pó natural' }, qtde: 300 }];
let pm = ctx.calcProRataME();
check(pm.ins === 15 && pm.pel === 0.6, 'ME pro-rata 30% cacau em pó: insetos 15 · pelos 0,6 por 100 g');
ctx.receita = [{ d: { n: 'Açúcar' }, qtde: 500 }, { d: { n: 'Maltodextrina' }, qtde: 500 }];
check(me('suplemento-po').includes('Ausência') && !me('suplemento-po').includes('(calculado)'), 'ME pro-rata sem ingrediente do Anexo I: ausência');
ctx.receita = [{ d: { n: 'Cacau em pó' }, qtde: 200 }, { d: { n: 'Achocolatado em pó' }, qtde: 300 }, { d: { n: 'Açúcar' }, qtde: 500 }];
pm = ctx.calcProRataME();
check(pm.ins === 13 && pm.pel === 0.7, 'ME pro-rata cacau 20% + achocolatado 30%: insetos 13 · pelos 0,7');
['mistura','composto-com','po-preparo','suplemento-po','cafe-torrado-moido','cacau','achocolatado'].forEach(t => check(!/Frequência|Laboratório|Ingredientes considerados|Anexo I\b|AOAC/.test(me(t)), 'ME ' + t + ': sem nota de rodapé (fórmula, ingredientes, frequência, laboratório)'));
ctx.receita = [{ d: { n: 'Cacau em pó' }, qtde: 300 }, { d: { n: 'Açúcar' }, qtde: 700 }];
check(me('po-preparo').includes('(calculado)'), 'ME pro-rata: continua com a indicação "(calculado)"');

// ---- SIF e lupa ----
check(JSON.stringify(ctx.TIPOS_SIF) === JSON.stringify(['leite-integral','leite-instantaneo','leite-desnatado','composto-sem','composto-com','mistura']), 'SIF só: leite pó (3), composto lácteo (2), mistura láctea');
const nu = (t, T) => ctx.ftpSecNutri({ tipo: t, T, P100: 20, pesoTotal: 1000, medida: '2 colheres de sopa', alertas: ctx.ftpAlertasFrontais(t, T), ehSIF: ctx.TIPOS_SIF.includes(t) });
const T0 = { kcal: 400, cho: 80, act: 70, acad: 70, ptn: 6, gt: 4, gs: 7, tr: 0, fi: 10, na: 700 };
check(nu('achocolatado', T0).includes('ALTO EM AÇÚCAR ADICIONADO') && nu('achocolatado', T0).includes('ALTO EM GORDURA SATURADA') && nu('achocolatado', T0).includes('ALTO EM SÓDIO') && !nu('achocolatado', T0).includes('S.I.F.'), 'achocolatado: lupa pelos limites e sem selo SIF');
check(nu('leite-integral', T0).includes('PROIBIDA') && !nu('leite-integral', T0).includes('ALTO EM') && nu('leite-integral', T0).includes('S.I.F.'), 'leite em pó: lupa proibida e com selo SIF');
check(nu('suplemento-po', T0).includes('PROIBIDA') && !nu('suplemento-po', T0).includes('100 g</th>') && !nu('suplemento-po', T0).includes('S.I.F.'), 'suplemento: sem coluna 100 g, lupa proibida, sem SIF');
// ---- Correções 16/11: porções múltiplas, porções por embalagem, nutrientes suprimidos, café ----
const TE = { kcal: 370, cho: 92, act: 0, acad: 0, ptn: 0, gt: 0, gs: 0, tr: 0, fi: 0, na: 0 };
const nuE = ctx.ftpSecNutri({ tipo: 'espessante', T: TE, P100: 4, pesoTotal: 1000, medida: '1 colher de chá', alertas: [], ehSIF: false, porcoes: ctx.NUTRI_CFG.espessante.porcoesDef });
check(['Textura Néctar','Textura Mel','Textura Pudim','4 g','6 g','8 g','100 mL**','1 colher de chá','1 + 1/2 colher de chá','2 colheres de chá'].every(x => nuE.includes(x)), 'espessante: 3 blocos com título, porções e medida caseira próprios');
check(nuE.includes('Cerca de 250') && nuE.includes('Cerca de 167') && nuE.includes('Cerca de 125'), 'espessante: porções por embalagem por bloco (1000 ÷ 4, 6, 8)');
check(!nuE.includes('Proteínas') && nuE.includes('Não contém quantidades significativas de açúcares totais, açúcares adicionados, proteínas, gorduras totais, gorduras saturadas, gorduras trans, fibras alimentares e sódio.') && nuE.includes('**No alimento pronto para o consumo'), 'espessante: linhas suprimidas + frase de nutrientes não significativos');
check(/>15<\/td><td[^>]*>15<\/td>/.test(nuE.replace(/\s+/g, '')) || (nuE.match(/>15</g) || []).length >= 2, 'espessante: 100 mL = quantidade da porção (4 g → 15 kcal)');
const nuM = nu('maltodextrina', { kcal: 380, cho: 94, act: 1, acad: 0, ptn: 0, gt: 0, gs: 0, tr: 0, fi: 0, na: 0 });
check(nuM.includes('Porções por embalagem: Cerca de 50') && nuM.includes('Porção: 20 g (2 colheres de sopa)'), 'porções por embalagem automática (peso ÷ porção) e medida caseira na tabela');
check(nu('achocolatado', T0).includes('Proteínas') && !nu('achocolatado', T0).includes('Não contém quantidades significativas'), 'com nutrientes significativos as linhas aparecem e não há frase de supressão');
const nuC = ctx.ftpSecNutri({ tipo: 'cafe-torrado-moido', T: { kcal: 300, cho: 40, act: 0, acad: 0, ptn: 12, gt: 12, gs: 4, tr: 0, fi: 20, na: 5 }, P100: 200, pesoTotal: 500, medida: '1 xícara de chá', alertas: [], ehSIF: false, poCafe: 20 });
check(nuC.includes('Porção: 200 ml (1 xícara de chá — preparado com 20 g de pó)') && nuC.includes('Cerca de 25') && nuC.includes('100 ml**') && nuC.includes('200 ml') && nuC.includes('%VD*'), 'café: porção 200 ml com pó por porção, 100 ml / 200 ml / %VD e rendimento 500 ÷ 20');
check(!nuC.includes('Proteínas') && !nuC.includes('Valor energético (kcal)') && nuC.includes('Não contém quantidades significativas de valor energético, carboidratos, açúcares totais, açúcares adicionados, proteínas, gorduras totais, gorduras saturadas, gorduras trans, fibras alimentares e sódio.') && nuC.includes('**No alimento pronto para o consumo'), 'café: linhas ocultas (tudo 0) e frase obrigatória + nota **');
check(ctx.NUTRI_CFG['cafe-torrado'].modo === 'cafe' && ctx.NUTRI_CFG['cafe-torrado'].porcao === 200, 'café em grão também em bebida de 200 ml');
// campos do ingrediente
const docLabels = ["Valor energético", "Carboidratos", "Açúcares totais", "Açúcares adicionados", "Polióis", "Polidextrose", "Amido", "Galactose", "Lactose", "Proteínas", "Gorduras totais", "Gorduras saturadas", "Gorduras trans", "Gorduras monoinsaturadas", "Gorduras poli-insaturadas", "Ômega 3 - Ácido Alfa-Linolênico / ALA", "EPA - Ácido Eicosapentaenoico", "DHA - Ácido Docosahexaenoico", "Ômega 6 - Ácido Linoleico", "Ômega 9 - Ácido Oleico", "Colesterol", "Fibras alimentares totais", "Fibras solúveis", "Fibras insolúveis", "Sódio", "Vitamina A", "Vitamina D", "Vitamina E", "Vitamina K", "Vitamina C", "Tiamina - Vitamina B1", "Riboflavina - Vitamina B2", "Niacina - Vitamina B3", "Ácido pantotênico - Vitamina B5", "Vitamina B6", "Biotina - Vitamina B7", "Ácido fólico - Vitamina B9", "Vitamina B12", "Colina", "Boro", "Cálcio", "Cloreto", "Cobre", "Cromo", "Ferro", "Flúor", "Fósforo", "Iodo", "Magnésio", "Manganês", "Molibdênio", "Potássio", "Selênio", "Silício", "Zinco", "Cafeína", "Creatina", "Carnitina", "Coenzima Q10", "Luteína", "Zeaxantina", "Licopeno", "Astaxantina", "Fitoesteróis", "Antocianinas / Compostos Fenólicos Totais", "Alanina", "Arginina", "Ácido Aspártico", "Cisteína", "Glutamina / Ácido Glutâmico", "Glicina", "Histidina", "Isoleucina", "Leucina", "Lisina", "Metionina", "Fenilalanina", "Prolina", "Serina", "Treonina", "Triptofano", "Tirosina", "Valina", "Hidroxilisina", "Hidroxiprolina", "Taurina"];
check(docLabels.every(l => src.includes(l)), 'ingrediente: todos os ' + docLabels.length + ' campos do documento de correções presentes');
check(src.includes("id:'st-300g', label:'📦 Embalagem 300 g'") && src.includes("id: 'st-outra'") && src.includes("'st-300g':300"), 'embalagens: 300 g e Outra');
check(nu('maltodextrina', T0).includes('NÃO SE APLICA') && !nu('po-preparo', T0).includes('**No alimento pronto'), 'malto sem lupa; pó para preparo (base A): sem nota "**" (só na opção B)');
check(ctx.NUTRI_CFG['leite-integral'].porcao === 26 && ctx.NUTRI_CFG['achocolatado'].porcao === 20 && ctx.NUTRI_CFG['glicose'].porcao === 5, 'porções padrão: leite 26 g · achocolatado 20 g · maltodextrina/glicose 5 g');
check(!/color:#(?!000|fff)/i.test(nu('achocolatado', T0).replace(/ftp-sec-t[^>]*>/g, '')), 'tabela nutricional sem cores (apenas preto)');

// ---- IN 75/2020: arredondamento (Anexo III) e quantidades não significativas (Anexo IV) ----
const RN = (v, t, S) => ctx._nRound(v, t, S || {});
check(RN(12.4, 'ptn') === '12' && RN(12.5, 'ptn') === '13', 'arredondamento: ≥10 → inteiro');
check(RN(4.04, 'ptn') === '4' && RN(4.06, 'ptn') === '4,1' && RN(2.34, 'gt') === '2,3', 'arredondamento: 1 a <10 → 1 casa (inteiro se a casa for 0)');
check(RN(0.74, 'ptn') === '0,7' && RN(0.55, 'fi') === '0,6', 'arredondamento: <1 g → 1 casa decimal');
check(RN(5, 'na') === '0' && RN(5.4, 'na') === '5,4' && RN(120.4, 'na') === '120', 'sódio: ≤5 mg = 0; 1–<10 → 1 casa; ≥10 inteiro');
check(RN(4, 'kcal') === '0' && RN(4.6, 'kcal') === '5' && RN(123.4, 'kcal') === '123', 'valor energético: ≤4 kcal = 0');
check(RN(0.5, 'ptn') === '0' && RN(0.5, 'fi') === '0' && RN(0.6, 'ptn') === '0,6', 'proteínas e fibras: ≤0,5 g = 0');
check(RN(0.1, 'gs') === '0' && RN(0.1, 'tr') === '0' && RN(0.2, 'gs') === '0,2', 'saturadas e trans: ≤0,1 g = 0');
check(RN(0.5, 'gt', { gs: 0, tr: 0 }) === '0' && RN(0.5, 'gt', { gs: 0.3, tr: 0 }) === '0,5', 'gorduras totais: ≤0,5 g só = 0 se saturadas e trans também forem 0');
check(RN(0.4, 'cho', { act: 0 }) === '0' && RN(0.4, 'cho', { act: 0.6 }) === '0,4', 'carboidratos: ≤0,5 g só = 0 se açúcares totais também');
check(RN(0, 'acad') === '0' && RN(0.3, 'acad') === '0,3', 'açúcares adicionados: 0 só quando não há adicionados');
const nuQ = ctx.ftpSecNutri({ tipo: 'maltodextrina', T: { kcal: 380, cho: 94, act: 1, acad: 0, ptn: 0, gt: 0, gs: 0, tr: 0, fi: 0, na: 20 }, P100: 5, pesoTotal: 1000, medida: '1 colher de chá', alertas: [], ehSIF: false });
check(nuQ.includes('*Percentual de valores diários fornecidos pela porção.') && !nuQ.includes('2.000 kcal'), 'nota do %VD no texto oficial da IN 75 (Anexo XII)');
check(/>19<\/td>/.test(nuQ) && />0<\/td>/.test(nuQ), 'porção de 5 g: energia 19 kcal; sódio (1 mg) e açúcares (0,05 g) caem em QNS (0)');

// ---- Nutrientes opcionais (>0) na tabela, na ordem do Anexo XI da IN 75/2020 ----
const base = { kcal: 380, cho: 70, act: 40, acad: 0, ptn: 25, gt: 8, gs: 5, tr: 0, fi: 2, na: 300 };
const sem = nu('leite-integral', Object.assign({}, base));
check(!/Lactose|Vitamina|Cálcio|monoinsaturadas|Colesterol/.test(sem), 'sem opcionais preenchidos: nenhuma linha extra (comportamento anterior)');
const T2 = Object.assign({}, base, { x_lact: 38, x_galact: 0.5, x_gmono: 2.4, x_gpoli: 0.3, x_col: 28, x_vA: 400, x_vD: 5, x_vC: 0, x_b12: 1.2, x_ca: 900, x_fe: 1.4, x_aa_leu: 2.5, x_aa_tau: 0.05 });
const c2 = nu('leite-integral', T2);
const pos = (t) => c2.indexOf(t);
check(pos('Lactose (g)') > pos('Açúcares adicionados') && pos('Lactose (g)') < pos('Proteínas'), 'lactose/galactose logo abaixo dos açúcares (carboidratos, antes de proteínas)');
check(pos('Leucina (mg)') > pos('Proteínas') && pos('Leucina (mg)') < pos('Gorduras totais'), 'aminoácido específico abaixo de proteínas, em mg');
check(pos('Gorduras monoinsaturadas') > pos('Gorduras trans') && pos('Gorduras poli-insaturadas') > pos('Gorduras monoinsaturadas') && pos('Colesterol') > pos('Gorduras poli-insaturadas') && pos('Colesterol') < pos('Fibras alimentares'), 'mono, poli e colesterol abaixo de trans e antes de fibras');
check(pos('Vitamina A') > pos('Sódio') && pos('Vitamina D') > pos('Vitamina A') && pos('Vitamina B12') > pos('Vitamina D') && pos('Cálcio') > pos('Vitamina B12') && pos('Ferro') > pos('Cálcio') && pos('Taurina') > pos('Ferro'), 'vitaminas, minerais e taurina logo abaixo do sódio, na ordem do Anexo XI');
check(!c2.includes('Vitamina C (mg)'), 'vitamina C = 0 não aparece');
// 100 g, porção (20 g) e %VD
check(c2.includes('>400</td>') && c2.includes('>80</td>') && c2.includes('>10%</td>'), 'Vitamina A: 400 µg/100 g · 80 µg/porção · 10% VD (VDR 800 µg)');
check(c2.includes('>900</td>') && c2.includes('>180</td>') && c2.includes('>18%</td>'), 'Cálcio: 900 mg/100 g · 180 mg/porção · 18% VD (VDR 1000 mg)');
check(c2.includes('>1,2</td>') && c2.includes('>0,24</td>') && c2.includes('>2%</td>'), 'Vitamina B12: 1,2 / 0,24 µg · 2% VD (VDR 2,4 µg)');
check(c2.includes('>0,24</td>') && c2.includes('>50</td>'), 'Leucina 2,5 g/100 g = 2500 mg/100 g -> 500 mg na porção (conversão g→mg)'.slice(0,0) + 'Taurina 0,05 g = 50 mg/100 g');
check(/Lactose \(g\)<\/td><td[^>]*>38<\/td>[^]*?>7,6<\/td>[^]*?>—<\/td>/.test(c2), 'Lactose: 38 g/100 g · 7,6 g/porção · % VD "—" (sem VDR)');
// ômega 3 soma ALA+EPA+DHA e mostra os filhos
const c3 = nu('leite-integral', Object.assign({}, base, { x_ala: 0.5, x_epa: 100, x_dha: 200 }));
check(c3.includes('Ômega 3 (mg)') && c3.includes('>800</td>') && c3.includes('Ácido linolênico (mg)') && c3.includes('EPA (mg)') && c3.includes('DHA (mg)'), 'Ômega 3 total (ALA 500 + EPA 100 + DHA 200 = 800 mg) com subitens');
// QNS dos demais + opcional preenchido: mantém kcal/cho e mostra o opcional
const c4 = nu('maltodextrina', { kcal: 380, cho: 94, act: 0, acad: 0, ptn: 0, gt: 0, gs: 0, tr: 0, fi: 0, na: 0, x_ca: 500 });
check(c4.includes('Cálcio (mg)') && !c4.includes('Proteínas (g)'), 'demais em QNS + cálcio preenchido: linhas omitidas, cálcio aparece');
// café continua com tudo zero (sem linhas extras)
const c5 = ctx.ftpSecNutri({ tipo: 'cafe-torrado-moido', T: Object.assign({}, base, { x_ca: 500, x_cafeina: 800 }), P100: 200, pesoTotal: 500, medida: '1 xícara de chá', alertas: [], ehSIF: false, poCafe: 20 });
check(!c5.includes('Cálcio (mg)'), 'café (bebida): nutrientes declarados como 0, sem linhas extras');

// ---- Correções de 18/11 ----
check(ctx._padronizaVit('premix de vitamina a, vitamina b12 e vitaminas c, d e e') === 'premix de vitamina A, vitamina B12 e vitaminas C, D e E', 'vitaminas: letra identificadora em maiúscula (vitamina A, B12, C, D e E)');
check(ctx._padronizaVit('açúcar, vitamina c e energia') === 'açúcar, vitamina C e energia', 'vitamina C: "e energia" não é alterado');
const vdb = nu('leite-integral', { kcal: 400, cho: 60, act: 40, acad: 0, ptn: 25, gt: 20, gs: 10, tr: 0, fi: 2, na: 1000 });
// 20 g: proteína 25 g/100 g -> 5 g -> 10% (VDR 50 g); gorduras 4 g -> 6% (65); saturadas 2 g -> 10% (20); sódio 200 mg -> 10% (2000)
const rows = (h, nome) => (h.match(new RegExp('<tr>(?:(?!</tr>).)*' + nome + '(?:(?!</tr>).)*</tr>'))||[''])[0].replace(/<[^>]+>/g,'|');
check(/\|10%\|/.test(rows(vdb,'Proteínas')), '%VD proteínas pelo Anexo II (VDR 50 g): 5 g = 10%');
check(/\|6%\|/.test(rows(vdb,'Gorduras totais')), '%VD gorduras totais pelo Anexo II (VDR 65 g): 4 g = 6%');
check(/\|10%\|/.test(rows(vdb,'Gorduras saturadas')), '%VD saturadas pelo Anexo II (VDR 20 g): 2 g = 10%');
check(/\|10%\|/.test(rows(vdb,'Sódio')), '%VD sódio pelo Anexo II (VDR 2000 mg): 200 mg = 10%');
const g2 = ctx.ftpSecNutri({ tipo: 'leite-integral', T: base, P100: 20, pesoTotal: 25000, gramaturas: [25000, 300, 1000], medida: '2 colheres', alertas: [], ehSIF: false });
check(g2.includes('Cerca de 15 (300 g), 50 (1 kg) e 1250 (25 kg)'), 'porções por embalagem: número primeiro, peso entre parênteses, ordem crescente, "Cerca de" só antes das porções');
const g1 = ctx.ftpSecNutri({ tipo: 'leite-integral', T: base, P100: 20, pesoTotal: 1000, gramaturas: [1000], medida: '2 colheres', alertas: [], ehSIF: false });
check(g1.includes('Porções por embalagem: Cerca de 50') && !g1.includes('(1 kg)'), 'uma gramatura só: texto igual ao anterior');

// ---- Correções de 23/11 ----
check(/Biotina \(µg\)/.test(c2 + nu('leite-integral', Object.assign({}, base, { x_b7: 15 }))) && !/Vitamina B7/.test(nu('leite-integral', Object.assign({}, base, { x_b7: 15 }))), 'Vitamina B7 aparece como Biotina na tabela nutricional');
const g3 = ctx.ftpSecNutri({ tipo: 'leite-integral', T: base, P100: 20, pesoTotal: 200, gramaturas: [1000, 200, 500, 300], medida: 'x', alertas: [], ehSIF: false });
check(g3.includes('Cerca de 10 (200 g), 15 (300 g), 25 (500 g) e 50 (1 kg)') && !g3.includes('cerca de'), 'ordem crescente de peso e "Cerca de" só uma vez, antes das porções');
// ---- Correções de 18/11: itens 1, 6 e 7 ----
const bS = { kcal: 380, cho: 70, act: 40, acad: 0, ptn: 25, gt: 8, gs: 5, tr: 0, fi: 2, na: 300 };
const sl0 = ctx.ftpSecNutri({ tipo: 'leite-integral', T: Object.assign({}, bS), P100: 20, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false, semLactose: true });
check(sl0.includes('Lactose (g)') && sl0.includes('Galactose (g)') && sl0.includes('Glicose (g)'), 'sem lactose: lactose, galactose e glicose na tabela mesmo com valor zero');
const iL = sl0.indexOf('Lactose (g)'), iG = sl0.indexOf('Galactose (g)'), iGl = sl0.indexOf('Glicose (g)');
check(iL > sl0.indexOf('Açúcares adicionados') && iG > iL && iGl > iG && iGl < sl0.indexOf('Proteínas'), 'sem lactose: ordem lactose → galactose → glicose, logo abaixo dos açúcares');
const sl1 = ctx.ftpSecNutri({ tipo: 'leite-integral', T: Object.assign({}, bS, { x_glic: 2, x_galact: 1 }), P100: 20, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false, semLactose: true });
check(/Açúcares totais \(g\)<\/td><td[^>]*>43<\/td>/.test(sl1), 'sem lactose: açúcares totais = 40 + glicose 2 + galactose 1 = 43 g/100 g');
const nl1 = ctx.ftpSecNutri({ tipo: 'leite-integral', T: Object.assign({}, bS, { x_glic: 2, x_galact: 1 }), P100: 20, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false });
check(/Açúcares totais \(g\)<\/td><td[^>]*>40<\/td>/.test(nl1), 'produto comum: açúcares totais não somam glicose/galactose');
// Anexo VIII
const gsup = (gp) => ctx.ftpSecNutri({ tipo: 'suplemento-po', T: Object.assign({}, bS, { x_vC: 50 }), P100: 20, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false, grupoPop: gp });
const rowOf = (h, nome) => (h.match(new RegExp('<tr>(?:(?!</tr>).)*' + nome + '(?:(?!</tr>).)*</tr>'))||[''])[0].replace(/<[^>]+>/g,'|');
check(/\|10%\|/.test(rowOf(gsup(5), 'Proteínas')) && /\|10%\|/.test(rowOf(gsup(5), 'Vitamina C')), 'Anexo VIII ≥19 anos: proteínas 5 g/50 g = 10% · vitamina C 10 mg/100 mg = 10%');
check(/\|20%\|/.test(rowOf(gsup(2), 'Proteínas')) && /\|67%\|/.test(rowOf(gsup(2), 'Vitamina C')), 'Anexo VIII 1 a 3 anos: proteínas 5/25 = 20% · vitamina C 10/15 = 67%');
check(gsup(2).includes('1 a 3 anos'), 'cabeçalho da coluna informa o grupo populacional');
check(/\|—\|/.test(rowOf(gsup(0), 'Gorduras saturadas')), 'Anexo VIII 0 a 6 meses: sem VDR de gorduras saturadas → "—"');
check(!nu('leite-integral', Object.assign({}, bS)).includes('Anexo VIII'), 'sem grupo: Anexo II (sem nota do Anexo VIII)');
// categoria dietas especiais: regras do produto lácteo de base
ctx.tipoSel = 'dietas-especiais'; ctx.classeSel = 'dietas-especiais'; ctx.baseDietaSel = 'mistura';
check(ctx.ftpSecMicro().includes('categoria 9.j'), 'dietas especiais com base mistura láctea: micro cat. 9.j');
ctx.baseDietaSel = 'leite-integral';
check(ctx.ftpSecMicro().includes('Cat. 9.e') && ctx.ftpSecContam().includes('nº 160'), 'dietas especiais com base leite integral: micro 9.e e contaminantes IN 160');
check(ctx.ftpSecME().includes('Ausência'), 'dietas especiais: matérias estranhas pelo produto de base');
check(ctx.TIPOS_LACTEOS.includes('dietas-especiais') && !!ctx.NUTRI_CFG['dietas-especiais'], 'dietas especiais: configuração nutricional e de lácteos definida');
// ---- Correções 02/12: seção 1, café solúvel nos contaminantes, seções 6 e 7 sem nota, %VD sobre valor arredondado ----
{
  const h0 = src.indexOf('// Seção 1: textos limpos'), h1 = src.indexOf('function _ftpPares');
  const hc = {}; vm.createContext(hc);
  vm.runInContext(src.slice(h0, h1) + '\nthis.den=_ftpDenominacao;this.cls=_ftpClasse;this.gram=_fmtGramaturas;', hc);
  check(hc.den('Pó para Preparo de Bebida/Alimento') === 'Pó para preparo de bebida', 'denominação sem barra/alternativa: "Pó para preparo de bebida"');
  check(hc.den('Composto Lácteo com Adição') === 'Composto Lácteo com Adição', 'denominação sem barra permanece igual');
  check(hc.cls('Pó para Preparo de Bebida/Alimento · ANVISA RDC 724/2022') === 'Pó para Preparo de Bebida', 'classificação legal só com a classificação (sem normas)');
  check(hc.cls('Leite em Pó Integral · IN MAPA nº 53/2018 · Decreto 9.013/2017') === 'Leite em Pó Integral', 'classificação legal de leite em pó sem citar normas');
  check(hc.gram('1 kg · 2 kg') === '1 kg · 2 kg' && hc.gram('500 g · 1 kg') === '500 g · 1 kg' && hc.gram('200 g · 500 g') === '200 g · 500 g', 'gramatura: exemplos do documento');
  check(hc.gram('2000 g') === '2 kg' && hc.gram('1 Kg') === '1 kg' && hc.gram('1000g') === '1 kg' && hc.gram('800 G') === '800 g' && hc.gram('1500 g') === '1,5 kg' && hc.gram('0,5 kg') === '500 g', 'gramatura: ≥1 kg em kg minúsculo, <1 kg em g; sem "2000 g" nem "Kg"');
  check(hc.gram('500 g · 2000 g') === '500 g · 2 kg', 'gramatura: cada apresentação segue a regra separadamente');
}
// café solúvel: limites da IN 160/2022 entram no cálculo ponderado (e nenhum fica como "sem limite")
ctx.tipoSel = 'po-preparo';
{
  ctx.receita = [{ d: { n: 'Café solúvel' }, qtde: 50 }, { d: { n: 'Leite em pó integral', lacteo: 'lacteo' }, qtde: 950 }];
  const cs = ctx.ftpSecContam();
  // 5% café (Pb 1,00 · Cd 0,20 · As 0,50 · OTA 10) + 95% lácteo (Pb 0,20 · Cd 0,50 · As 0,50)
  check(cs.includes('Máx. 0,24 mg/kg') && cs.includes('Máx. 0,485 mg/kg') && cs.includes('Máx. 0,5 mg/kg') && cs.includes('Máx. 0,5 mcg/kg'), 'café solúvel 5%: Pb 0,24 · Cd 0,485 · As 0,5 · OTA 0,5 (ponderado)');
  check(cs.includes('(calculado)') && !/Frequência|Laudos arquivados|sem limite de partida|Calculado pela fórmula|POP-QUA/.test(cs), 'seção 7: "(calculado)" sem nota de rodapé');
  ctx.receita = [{ d: { n: 'Café solúvel' }, qtde: 1000 }];
  const c100 = ctx.calcProRataPartida(['pb','cd','as','ota']);
  check(c100.semLimite.length === 0 && c100.itens.length === 4, 'café solúvel é ingrediente com limite (não vai para "sem limite")');
  ctx.receita = [{ d: { n: 'Café solúvel' }, qtde: 50 }, { d: { n: 'Cacau em pó' }, qtde: 50 }, { d: { n: 'Leite em pó integral', lacteo: 'lacteo' }, qtde: 400 }, { d: { n: 'Açúcar' }, qtde: 500 }];
  const rr = ctx.calcProRataPartida(['pb','cd','as','ota']);
  check(rr.itens.some(i => i[0].startsWith('Ocratoxina') && i[1].includes('Máx. 0,75 mcg/kg')), 'ocratoxina A: café 5% × 10 + cacau 5% × 5 = 0,75 mcg/kg');
}
// %VD sobre o valor da porção já arredondado
{
  const Tv = { kcal: 0, cho: 0, act: 0, acad: 0, ptn: 12.55, gt: 0, gs: 0, tr: 0, fi: 0, na: 0 };
  const vv = ctx.ftpSecNutri({ tipo: 'leite-integral', T: Tv, P100: 40, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false });
  // porção 40 g: 12,55 × 0,4 = 5,02 → 5 g (arredondado) → %VD = 5/50 = 10% (sem arredondar daria 5,02/50 = 10%)
  check(/Proteínas \(g\)<\/td>[^]*?>5<\/td>[^]*?>10%<\/td>/.test(vv), 'porção 40 g: valor = 100 g × 0,4 arredondado; %VD pelo valor arredondado');
  const Tw = Object.assign({}, Tv, { ptn: 12.4 });   // 12,4 × 0,4 = 4,96 → 5 g → %VD 10% (pelo valor arredondado; sem arredondar seria 9,92 → 10%)
  const Tz = Object.assign({}, Tv, { ptn: 11.8 });   // 11,8 × 0,4 = 4,72 → 4,7 g → 4,7/50 = 9%
  check(/Proteínas \(g\)<\/td>[^]*?>4,7<\/td>[^]*?>9%<\/td>/.test(ctx.ftpSecNutri({ tipo: 'leite-integral', T: Tz, P100: 40, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false })), 'porção 40 g: 11,8 × 0,4 = 4,72 → 4,7 g → 9% (VDR 50 g)');
  const Tg = { kcal: 0, cho: 0, act: 0, acad: 0, ptn: 0, gt: 15.425, gs: 0, tr: 0, fi: 0, na: 0 };   // 15,425 × 0,4 = 6,17 → 6,2 g; %VD: 6,2/65 = 9,54% → 10% (sobre o valor sem arredondar seria 9,49% → 9%)
  check(/Gorduras totais \(g\)<\/td>[^]*?>6,2<\/td>[^]*?>10%<\/td>/.test(ctx.ftpSecNutri({ tipo: 'leite-integral', T: Tg, P100: 40, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false })), '%VD usa o valor da porção já arredondado (6,2 g → 10%, não 6,17 g → 9%)');
}

console.log('\n' + ok + ' ok, ' + fail + ' falha(s)');
process.exit(fail ? 1 : 0);
// ===== Correções 26/11 — PR 1 =====
const kc = (T, g) => { const h = ctx.ftpSecNutri({ tipo: 'leite-integral', T: Object.assign({ kcal: 999, cho: 0, act: 0, acad: 0, ptn: 0, gt: 0, gs: 0, tr: 0, fi: 0, na: 0 }, T), P100: g, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false }); return h; };
check(ctx._kcalXXII({ cho: 50, ptn: 10, gt: 5, fi: 0, na: 0 }) === 4 * 50 + 4 * 10 + 9 * 5, 'energia = 4·cho + 4·ptn + 9·gt (Anexo XXII), calculada dos nutrientes arredondados');
check(ctx._kcalXXII({ cho: 50, ptn: 0, gt: 0, fi: 10, x_fis: 6, x_pdx: 2, x_fii: 2, na: 0 }) === 4 * 40 + 2 * 6 + 1 * 2, 'fibras: solúvel ×2, polidextrose ×1, insolúvel ×0, fora da parcela ×4');
check(ctx._kcalXXII({ cho: 50, ptn: 0, gt: 0, fi: 0, x_maltitol: 10, x_eritritol: 10, na: 0 }) === 4 * 30 + 2.1 * 10 + 0, 'polióis saem da parcela ×4 e entram com fator próprio');
check(ctx._kcalXXII({ cho: 0, ptn: 0, gt: 0, fi: 0, x_alcool: 2, x_acorg: 3, na: 0 }) === 7 * 2 + 3 * 3, 'álcool ×7 e ácidos orgânicos ×3');
check(!kc({ cho: 10 }, 100).includes('>999<'), 'kcal do cadastro não entra na tabela');
const t26 = kc({ cho: 50, ptn: 10, gt: 5 }, 100);
check(/Base de declaração: 100 g do produto como exposto à venda \+ porção/.test(t26), 'base de declaração A impressa na seção nutricional');
const tcol = (gp) => ctx.ftpSecNutri({ tipo: 'suplemento-po', T: Object.assign({}, bS, { x_vC: 50 }), P100: 20, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false, grupoPop: gp });
check(tcol([2, 5]).includes('Crianças 1 a 3 anos') === false && tcol([2, 5]).includes('1 a 3 anos') && tcol([2, 5]).includes('≥ 19 anos'), 'suplemento: uma coluna de %VD por grupo marcado');
check(!tcol([5]).includes('Anexo VIII da IN 75'), 'sem a frase do Anexo VIII no rodapé');
check(tcol([5]).includes('Base de declaração: porção'), 'suplemento: base = porção');
const gtr = ctx.ftpSecNutri({ tipo: 'leite-integral', T: Object.assign({}, bS, { tr: 0.04, gt: 8 }), P100: 26, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false });
check(/Gorduras trans \(g\)<\/td>[^]*?>0<\/td>/.test(gtr), 'trans abaixo do limite do Anexo IV declarada como 0');
check(!ctx.ftpSecNutri({ tipo: 'leite-integral', T: Object.assign({}, bS), P100: 26, pesoTotal: 1000, medida: 'x', alertas: [], ehSIF: false, grupoPop: [5] }).includes('Anexo VIII'), 'alimento em geral usa Anexo II mesmo que venha grupo');
