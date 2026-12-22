# Dibuja los planos de las sedes con los datos abiertos de OpenStreetMap (ODbL).
# Uso: python scripts/planos.py   (necesita Pillow e internet)
# Deja siluetas en assets/planos/, que la app pinta con sus colores, y las letras en src/pantallas/servicios/planos.ts.
import json, math, os, re, sys, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFilter

SEDES = {'Monterrico': 293085744, 'Villa': 437330219, 'San Miguel': 418674556, 'San Isidro': 421696055}
CONSULTA = '''[out:json][timeout:90];way(id:%s)->.c;.c out geom tags;
foreach.c->.x(.x map_to_area->.a;(way(area.a)["building"];way(area.a)["highway"];way(area.a)["leisure"="pitch"];);out geom tags;);'''
ANCHO, MARGEN, ESCALA, SOBRE = 330, 12, 3, 2
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def leer():
    if len(sys.argv) > 1:
        return json.load(open(sys.argv[1], encoding='utf-8'))['elements']
    datos = urllib.parse.urlencode({'data': CONSULTA % ','.join(map(str, SEDES.values()))}).encode()
    pedido = urllib.request.Request('https://overpass-api.de/api/interpreter', datos, {'User-Agent': 'planos.py'})
    return json.load(urllib.request.urlopen(pedido, timeout=120))['elements']


def dentro(p, poligono):
    x, y, r = p[0], p[1], False
    for (a, b), (c, d) in zip(poligono, poligono[1:] + poligono[:1]):
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a:
            r = not r
    return r


def metros(e, lat0, lon0, giro=0):
    k, c, s = 111320, math.cos(giro), math.sin(giro)
    puntos = [((g['lon'] - lon0) * k * math.cos(math.radians(lat0)), (lat0 - g['lat']) * k) for g in e['geometry']]
    return [(x * c - y * s, x * s + y * c) for x, y in puntos]


def mejor_giro(via, lat0, lon0):
    # Echa la sede a lo ancho, con el rectángulo más chico que la encierra.
    def medida(grados):
        q = metros(via, lat0, lon0, math.radians(grados))
        ancho, alto = [max(p[i] for p in q) - min(p[i] for p in q) for i in (0, 1)]
        return ancho < alto, ancho * alto
    return math.radians(min(range(-89, 91), key=medida))


def main():
    vias = {e['id']: e for e in leer() if e['type'] == 'way'}
    os.makedirs(os.path.join(RAIZ, 'assets', 'planos'), exist_ok=True)
    salida = []
    for sede, id_sede in SEDES.items():
        g = vias[id_sede]['geometry']
        lat0, lon0 = g[0]['lat'], g[0]['lon']
        giro = mejor_giro(vias[id_sede], lat0, lon0)
        contorno = metros(vias[id_sede], lat0, lon0, giro)
        medio = lambda q: (sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q))
        cosas = [(e, metros(e, lat0, lon0, giro)) for e in vias.values() if e['id'] != id_sede and 'geometry' in e]
        cosas = [(e, q) for e, q in cosas if dentro(medio(q), contorno)]
        xs, ys = [p[0] for p in contorno], [p[1] for p in contorno]
        k = min((ANCHO - 2 * MARGEN) / (max(xs) - min(xs)), 230 / (max(ys) - min(ys)))
        alto = round((max(ys) - min(ys)) * k + 2 * MARGEN)
        dx = (ANCHO - (max(xs) - min(xs)) * k) / 2
        z = ESCALA * SOBRE
        px = lambda q: [(((x - min(xs)) * k + dx) * z, ((y - min(ys)) * k + MARGEN) * z) for x, y in q]
        base = re.sub(' ', '-', sede.lower())

        def guardar(nombre, dibujar):
            m = Image.new('L', (ANCHO * z, alto * z))
            dibujar(ImageDraw.Draw(m))
            m = m.resize((ANCHO * ESCALA, alto * ESCALA), Image.LANCZOS)
            Image.merge('LA', (Image.new('L', m.size, 255), m)).save(
                os.path.join(RAIZ, 'assets', 'planos', f'{nombre}.png'), optimize=True)
            return f"require('../../../assets/planos/{nombre}.png')"

        def linea(d, q, grosor):
            d.line(px(q), fill=255, width=round(grosor * z), joint='curve')

        def zona(d):
            # El trazo redondea las esquinas.
            d.polygon(px(contorno), fill=255)
            linea(d, contorno + contorno[:2], 2)

        def edificio(d, q):
            # El borde vacío separa los pabellones que se tocan.
            d.polygon(px(q), fill=255)
            d.line(px(q + q[:2]), fill=0, width=round(1.4 * z), joint='curve')

        def centro(qs):
            # El punto más adentro del edificio: en uno en forma de L, el medio cae afuera.
            m = Image.new('L', (ANCHO, alto))
            for q in qs: ImageDraw.Draw(m).polygon([(x / z, y / z) for x, y in px(q)], fill=255)
            while (menor := m.filter(ImageFilter.MinFilter(3))).getbbox(): m = menor
            a, b, c, e = m.getbbox()
            return (a + c) / 2, (b + e) / 2

        caminos = [q for e, q in cosas if 'highway' in e['tags']]
        edificios = [(e, q) for e, q in cosas if e['tags'].get('building', 'roof') != 'roof']
        letras = {}
        for e, q in edificios:
            n = re.match(r'Pabel+[oó]n ([A-Z])\b', e['tags'].get('name', ''))
            if n: letras.setdefault(n[1], []).append(q)
        capas = [
            ('zona', guardar(f'{base}-zona', zona)),
            ('caminos', guardar(f'{base}-caminos', lambda d: [linea(d, q, 3) for q in caminos])),
            ('edificios', guardar(f'{base}-edificios', lambda d: [edificio(d, q) for _, q in edificios])),
        ]
        filas = []
        for letra, qs in sorted(letras.items()):
            x, y = centro(qs)
            silueta = guardar(f'{base}-{letra.lower()}', lambda d: [edificio(d, q) for q in qs])
            filas.append(f"\t\t\t{{ letra: '{letra}', x: {x:.1f}, y: {y:.1f}, silueta: {silueta} }},")
        salida.append('\n'.join([f"\t'{sede}': {{", f'\t\talto: {alto},', f'\t\tnorte: {round(math.degrees(giro))},', *[f'\t\t{n}: {r},' for n, r in capas],
                                 '\t\tpabellones: [', *filas, '\t\t],', '\t},']))
    with open(os.path.join(RAIZ, 'src', 'pantallas', 'servicios', 'planos.ts'), 'w', encoding='utf-8', newline='\n') as f:
        f.write("// Lo genera scripts/planos.py con datos de OpenStreetMap: no lo edites a mano.\n"
                "import { type ImageSourcePropType } from 'react-native';\n\n"
                "export type Plano = {\n\talto: number;\n\t/** Grados que gira la flecha del norte. */\n\tnorte: number;\n\tzona: ImageSourcePropType;\n\tcaminos: ImageSourcePropType;\n\tedificios: ImageSourcePropType;\n"
                "\tpabellones: { letra: string; x: number; y: number; silueta: ImageSourcePropType }[];\n};\n"
                f"export const ANCHO_PLANO = {ANCHO};\nexport const PLANOS: Record<string, Plano> = {{\n" + '\n'.join(salida) + '\n};\n')


main()
