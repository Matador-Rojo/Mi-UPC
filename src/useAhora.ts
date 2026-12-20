import { useEffect, useState } from 'react';

/** La hora actual, al día cada medio minuto. */
export function useAhora() {
	const [ahora, setAhora] = useState(() => new Date());
	useEffect(() => {
		const reloj = setInterval(() => setAhora(new Date()), 30_000);
		return () => clearInterval(reloj);
	}, []);
	return ahora;
}
