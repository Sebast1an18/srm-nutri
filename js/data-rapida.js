// Comida rápida y platos para llevar. Valores POR UNIDAD (se convierten a 100 g al cargar).
// Salvo las marcadas como oficiales, son ESTIMACIONES según tamaño e ingredientes típicos; la app lo avisa.
// Fila: nombre | emoji | gramos | kcal | proteína | carbos | grasa
(() => {
  const D = {
    "McDonald's": `
Big Mac|🍔|213|562|27|49|30|oficial
Cuarto de Libra con queso|🍔|200|520|30|42|26
Doble Cuarto de Libra con queso|🍔|280|740|48|43|42
McNífica|🍔|230|540|28|43|29
Hamburguesa|🍔|105|255|13|31|9
Cheeseburger|🍔|120|305|16|32|13
Doble Cheeseburger|🍔|170|450|26|34|24
McPollo|🍔|175|420|18|42|20
McNuggets 4 unidades|🍗|65|175|10|11|10
McNuggets 6 unidades|🍗|97|260|15|16|15
McNuggets 10 unidades|🍗|162|440|25|27|25
Papas fritas chicas|🍟|80|230|3|30|11
Papas fritas medianas|🍟|115|330|4|43|16
Papas fritas grandes|🍟|150|435|6|56|21
McMuffin con huevo|🥪|135|300|17|30|12
McFlurry Oreo|🍨|180|340|8|53|11
Sundae de chocolate|🍨|180|330|7|54|10
Cono de vainilla|🍦|100|150|4|25|4`,
    'Burger King': `
Whopper|🍔|270|660|28|49|40
Whopper con queso|🍔|295|750|33|50|46
Doble Whopper|🍔|370|900|48|49|56
Whopper Jr.|🍔|140|340|14|28|19
Cheeseburger|🍔|120|290|15|28|13
Doble Cheeseburger|🍔|165|420|24|29|23
King de pollo|🍔|220|630|23|55|35
Nuggets 6 unidades|🍗|95|260|13|16|16
Aros de cebolla medianos|🧅|115|410|5|49|21
Papas fritas medianas|🍟|115|340|4|44|16`,
    'Doggis': `
Completo italiano|🌭|250|520|14|42|33
Completo tradicional|🌭|230|480|14|44|27
Completo dinámico|🌭|270|560|15|46|35
Vienesa italiana XL|🌭|320|680|19|56|42
As italiano|🥪|250|550|28|40|31
Papas fritas medianas|🍟|120|340|4|42|17`,
    'Juan Maestro': `
Churrasco italiano|🥪|300|650|34|48|36
Churrasco luco|🥪|230|600|38|43|30
Lomito italiano|🥪|300|700|32|48|42
Lomito completo|🥪|320|740|33|52|44
Ave italiano|🥪|290|600|34|47|30
Barros Jarpa|🥪|190|520|28|42|26
Chacarero|🥪|310|600|36|50|28`,
    'Pizza Hut': `
Pizza pepperoni 1 trozo mediana|🍕|105|290|12|28|14
Pizza queso 1 trozo mediana|🍕|100|250|11|29|10
Pizza suprema 1 trozo mediana|🍕|120|285|12|29|13
Pizza hawaiana 1 trozo mediana|🍕|115|250|11|31|9
Palitos de ajo 2 unidades|🥖|70|230|6|28|10`,
    "Domino's": `
Pizza pepperoni 1 trozo mediana|🍕|85|220|9|25|9
Pizza queso 1 trozo mediana|🍕|80|195|8|25|7
Pizza carnes 1 trozo mediana|🍕|105|280|13|25|14
Pizza vegetariana 1 trozo mediana|🍕|100|200|8|26|7
Alitas de pollo 6 unidades|🍗|180|430|34|4|31`,
    "Papa John's": `
Pizza pepperoni 1 trozo mediana|🍕|100|270|11|28|12
Pizza queso 1 trozo mediana|🍕|95|235|10|29|9
Pizza all the meats 1 trozo mediana|🍕|120|330|15|29|17`,
    'Telepizza': `
Pizza barbacoa 1 trozo mediana|🍕|105|260|12|30|10
Pizza 4 quesos 1 trozo mediana|🍕|95|260|12|27|12
Pizza pepperoni 1 trozo mediana|🍕|95|250|11|27|11`,
    'Subway': `
Sub 15 cm pechuga de pavo|🥖|220|280|18|46|4
Sub 15 cm pollo teriyaki|🥖|265|370|25|57|5
Sub 15 cm pechuga de pollo|🥖|240|320|23|46|5
Sub 15 cm atún|🥖|240|470|20|44|25
Sub 15 cm italiano BMT|🥖|230|390|20|46|15
Sub 15 cm carne y queso|🥖|240|350|24|46|9
Sub 15 cm vegetariano|🥖|170|230|9|43|3
Ensalada de pechuga de pollo|🥗|320|140|19|11|3
Galleta con chips de chocolate|🍪|45|220|2|30|10`,
    'Starbucks': `
Café americano grande|☕|470|15|1|2|0
Caffè latte grande leche entera|☕|470|220|12|18|11
Capuccino grande leche entera|☕|470|140|8|12|7
Mocha grande|☕|470|370|13|44|15
Caramel macchiato grande|☕|470|250|10|35|7
Frappuccino caramelo grande|🥤|470|380|4|55|16
Frappuccino mocha grande|🥤|470|370|5|54|15
Muffin de arándanos|🧁|120|420|6|57|19
Croissant|🥐|70|290|6|31|16
Cheesecake|🍰|120|420|7|36|28`,
    'Sushi': `
California roll 10 piezas|🍣|250|380|11|60|10
Roll envuelto en palta 10 piezas|🍣|270|450|13|55|20
Roll envuelto en salmón 10 piezas|🍣|270|430|21|52|15
Roll envuelto en queso crema 10 piezas|🍣|270|500|13|55|25
Roll tempura frito 10 piezas|🍤|280|620|18|68|30
Sashimi de salmón 6 cortes|🐟|120|240|24|0|16
Nigiri de salmón 2 piezas|🍣|70|120|7|16|3
Gohan de pollo|🍚|420|680|32|88|22
Gyozas 5 unidades|🥟|150|290|11|32|13`,
    'Comida callejera': `
Sopaipilla frita|🫓|60|200|3|24|10
Empanada de pino al horno|🥟|230|560|22|60|26
Empanada de queso frita|🥟|130|450|13|34|29
Empanada de mariscos frita|🥟|160|430|15|40|23
Anticucho de carne|🍢|150|300|30|3|18
Choripán|🌭|180|560|22|38|35
Mote con huesillo 1 vaso|🍑|400|320|4|76|1
Chorrillana para 1|🍟|400|1000|40|70|62
Salchipapas|🍟|350|850|22|70|53
Shawarma de pollo|🌯|350|650|38|60|28
Kebab de carne|🌯|350|700|34|60|35
Taco de carne|🌮|100|220|11|17|12
Burrito de pollo|🌯|350|640|34|75|22
Arepa rellena de pollo|🫓|250|520|28|50|22
Handroll de pollo frito|🍙|200|480|18|52|22
Pollo asado 1/4 con piel|🍗|220|450|48|0|28
Pollo broaster 1 presa|🍗|150|390|28|13|25
Pichanga para 1|🧆|300|800|35|40|55`,
    'Al Yugo Valdivia': `
Pichanga para 1|🧆|350|900|40|40|64
Crudo de vacuno con tostadas|🥩|250|480|36|34|22
Parrillada para 1|🍖|450|1050|70|30|72
Congrio con salsa y papas|🐟|500|850|45|55|50
Churrasco italiano|🥪|320|700|36|50|39
Lomito completo|🥪|340|760|35|54|45
Pizza 1 trozo|🍕|120|310|13|32|14
Jugo natural|🧃|350|150|1|36|0`,
    'La Fuente Valdiviana': `
Completo italiano XL|🌭|350|720|19|58|45
Completo tradicional XL|🌭|330|680|19|60|40
As italiano XL|🥪|380|820|40|58|47`,
    'Valdivia': `
Crudo valdiviano 1 porción|🥩|220|420|32|28|20
Kuchen de frambuesa 1 trozo|🍰|130|390|6|52|18
Kuchen de nuez 1 trozo|🍰|120|500|8|48|31
Strudel de manzana 1 trozo|🥧|140|360|5|48|17
Cerveza artesanal 500 ml|🍺|500|240|2|20|0
Ceviche de salmón|🥗|250|330|28|10|19
Paila marina|🍲|500|350|40|15|14
Curanto en olla 1 porción|🍲|600|900|60|40|55
Chocolate artesanal 4 cuadritos|🍫|40|220|3|22|14`,
    'Platos con proteína': `
Bowl pollo, arroz y verduras|🍱|400|520|40|60|12
Bowl atún, quinoa y palta|🥗|350|500|32|40|22
Ensalada César con pollo|🥗|300|420|32|14|26
Wrap de pollo y vegetales|🌯|250|400|28|42|13
Omelette de 3 huevos con queso|🍳|200|390|27|3|30
Claras revueltas 5 unidades|🍳|165|85|18|1|0
Pechuga a la plancha 150 g|🍗|150|240|46|0|5
Hamburguesa casera sin pan 150 g|🥩|150|330|32|0|22
Salmón a la plancha 150 g|🐟|150|310|33|0|19
Panqueques de avena y claras|🥞|220|360|28|42|8
Yogur proteico con fruta y avena|🥣|250|280|22|38|4
Batido de whey con leche descremada|🥤|330|230|33|17|3
Batido de whey con agua|🥤|300|120|24|3|2`,
  };
  const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const add = (id, b, n, e, gr, k, p, c, g, extra) => {
    const f = 100 / gr, r = (v) => Math.round(v * f * 10) / 10;
    window.FOODS.push({ id, cat: 'marcas', b, n: `${n} (${b})`, alt: `${b} comida rapida`, e, k: Math.round(k * f), p: r(p), c: r(c), g: r(g), por: gr, pn: '1 porción', ...extra });
  };
  for (const [b, block] of Object.entries(D)) {
    for (const line of block.trim().split('\n')) {
      const [n, e, gr, k, p, c, g, off] = line.split('|');
      // Big Mac: tabla publicada en mcdonalds.cl (azúcar no informada, aproximada)
      add('r_' + slug(b + n), b, n, e, +gr, +k, +p, +c, +g, off ? { mi: [1.9, 5.6, 474, 4.2] } : { est: 1 });
    }
  }
  // KFC Chile: valores por 100 g publicados en kfc.cl/informacion-nutricional
  // [nombre, emoji, kcal, prot, carbos, grasa, porción g]
  const KFC = [
    ['Pechuga original', '🍗', 235, 22.1, 11.2, 11.2, 160], ['Pechuga crispy', '🍗', 301, 22.4, 13.5, 17.5, 170],
    ['Pierna original', '🍗', 199, 22.2, 5.9, 9.6, 65], ['Pierna crispy', '🍗', 237, 20.1, 9.1, 13.4, 75],
    ['Pospierna original', '🍗', 248, 22.1, 11.1, 12.8, 100], ['Pospierna crispy', '🍗', 263, 17.3, 12.3, 16, 110],
    ['Costilla original', '🍗', 236, 30.6, 5.2, 10.3, 100], ['Costilla crispy', '🍗', 298, 21.2, 13.1, 17.8, 110],
    ['Nuggets', '🍗', 246, 20.1, 12.4, 12.9, 100], ['Alitas', '🍗', 312, 19.9, 16.1, 18.7, 90],
    ['Filetes', '🍗', 294, 20.1, 15.9, 16.6, 100], ['Pop corn de pollo', '🍗', 307, 19.3, 15.5, 18.6, 100],
    ['Strips', '🍗', 258, 19.8, 10.6, 15.2, 120], ['Papas fritas', '🍟', 264, 3.9, 38.6, 10.4, 100],
    ['Ensalada de col', '🥗', 152, 0.8, 11.9, 11.3, 100],
  ];
  for (const [n, e, k, p, c, g, por] of KFC) window.FOODS.push({ id: 'r_kfc' + slug(n), cat: 'marcas', b: 'KFC', n: `${n} (KFC)`, alt: 'KFC comida rapida', e, k, p, c, g, por, pn: '1 porción' });
})();
