# Dibuja los planos de las sedes con los datos abiertos de OpenStreetMap (ODbL).
# Uso: python scripts/planos.py [datos.json]   (necesita Pillow e internet)
# Deja los contornos en src/pantallas/servicios/planos.json: la app los dibuja con sus colores, nítidos en cualquier pantalla.
import json, math, os, re, sys, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFilter

SEDES = {'Monterrico': 293085744, 'Villa': 437330219, 'San Miguel': 418674556, 'San Isidro': 421696055}
CONSULTA = '''[out:json][timeout:90];way(id:%s)->.c;.c out geom tags;
foreach.c->.x(.x map_to_area->.a;(way(area.a)["building"];way(area.a)["highway"];way(area.a)["leisure"="pitch"];);out geom tags;);'''
ANCHO, MARGEN = 330, 12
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


def trazo(q, cerrado):
    # Las esquinas quedan firmes y lo que en la vida real es curvo se une con curvas.
    if q[0] == q[-1]: q, cerrado = q[:-1], True
    v, i, o = [], [], []
    for n, p in enumerate(q):
        t = (0, 0)
        if cerrado or 0 < n < len(q) - 1:
            a, b = q[n - 1], q[(n + 1) % len(q)]
            ida, vuelta = (p[0] - a[0], p[1] - a[1]), (b[0] - p[0], b[1] - p[1])
            la, lb = math.hypot(*ida), math.hypot(*vuelta)
            if la and lb and (ida[0] * vuelta[0] + ida[1] * vuelta[1]) / la / lb > math.cos(math.radians(50)):
                x, y = ida[0] / la + vuelta[0] / lb, ida[1] / la + vuelta[1] / lb
                f = 0.36 * min(la, lb) / math.hypot(x, y)
                t = (x * f, y * f)
        v.append([round(p[0], 2), round(p[1], 2)])
        i.append([round(-t[0], 2), round(-t[1], 2)])
        o.append([round(t[0], 2), round(t[1], 2)])
    return {'c': cerrado, 'v': v, 'i': i, 'o': o}


def main():
    vias = {e['id']: e for e in leer() if e['type'] == 'way'}
    salida = {}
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
        px = lambda q: [((x - min(xs)) * k + dx, (y - min(ys)) * k + MARGEN) for x, y in q]

        def centro(qs):
            # El punto más adentro del edificio: en uno en forma de L, el medio cae afuera.
            z = 4
            m = Image.new('L', (ANCHO * z, alto * z))
            for q in qs: ImageDraw.Draw(m).polygon([(x * z, y * z) for x, y in px(q)], fill=255)
            while (menor := m.filter(ImageFilter.MinFilter(3))).getbbox(): m = menor
            # Puede quedar más de un sitio igual de adentro: se toma uno solo, el del medio.
            quedan = [(n % m.width, n // m.width) for n, v in enumerate(m.tobytes()) if v]
            x, y = quedan[len(quedan) // 2]
            return round(x / z, 1), round(y / z, 1)

        edificios, letras = [], {}
        for e, q in cosas:
            if e['tags'].get('building', 'roof') == 'roof': continue
            n = re.match(r'Pabel+[oó]n ([A-Z])\b', e['tags'].get('name', ''))
            if n: letras.setdefault(n[1], []).append(q)
            edificios.append({'letra': n[1] if n else None, 'trazo': trazo(px(q), True)})
        salida[sede] = {
            'alto': alto,
            # Grados que gira la flecha del norte.
            'norte': round(math.degrees(giro)),
            'zona': trazo(px(contorno), True),
            'caminos': [trazo(px(q), False) for e, q in cosas if 'highway' in e['tags']],
            'edificios': edificios,
            'pabellones': [dict(zip(('letra', 'x', 'y'), (n, *centro(qs)))) for n, qs in sorted(letras.items())],
        }
    destino = os.path.join(RAIZ, 'src', 'pantallas', 'servicios', 'planos.json')
    with open(destino, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(salida, f, ensure_ascii=False, indent='\t')


main()
