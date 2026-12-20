/** Android entrega el origen y iOS puede entregar la URL completa del documento. */
export function coincideOrigenWeb(url: unknown, esperado: string) {
	if (typeof url !== 'string' || /[\s\\]/.test(url)) return false;
	const origen = /^https:\/\/[^/?#]+/.exec(url)?.[0];
	return origen === esperado || origen === `${esperado}:443`;
}
